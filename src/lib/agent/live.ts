// Live mode: the tool-calling loop. The model chooses what to record, what to ask and how to say it;
// toolbox.ts decides what is allowed. Gemini is the live agent (GEMINI_API_KEY); OpenAI is a fallback
// provider (OPENAI_API_KEY). With neither key, index.ts runs the turn in scripted mode.
import { GoogleGenAI } from "@google/genai";
import OpenAI from "openai";
import type { Case, FactKey, Lang, Scenario } from "@contracts/types";
import { ASKABLE_FACTS, pendingFact } from "./state";
import { decide, type TurnOutput } from "./scripted";
import { summarise, type ProposedFact, type ToolOutcome, type Toolbox } from "./toolbox";

const GEMINI_MODEL = "gemini-3.8-flash";
const OPENAI_MODEL = "gpt-5.4-mini";
const MAX_STEPS = 6;
const CALL_TIMEOUT_MS = 15_000;
const TURN_BUDGET_MS = 28_000;

const LANG_NAME: Record<Lang, string> = { en: "English", es: "Spanish", ar: "Arabic" };

const SYSTEM = `You are Frontline, a support assistant working for Demo Council's revenues and benefits team. A resident has missed a payment. You are talking with them to find out which kinds of help may apply, so that a council caseworker can act on it. You are not there to collect the payment.

How you work
- Read the resident's message and record every relevant fact they state with propose_facts. Each fact needs "quote": the resident's own words copied exactly from their message, in their language, and "quote_en": those words in English. Record facts they mention in passing too, such as a partner moving out or hours being cut: a side remark is often what unlocks help that a form would miss. Record only what they actually said. Never guess, and never infer a fact from silence.
- propose_facts returns the result of every skill check. Skills are the council's published rules, written as code and reviewed by people. They decide what may apply. You never decide that yourself, and you never state or estimate an amount of money.
- If a skill result is needs_fact, ask the resident for that fact. Ask one question per turn: the fact the most skills are waiting on. Don't ask for anything no skill needs.
- When no skill is waiting on a fact and at least one applies, call request_consent. Then tell the resident, in a sentence or two, that you found things that may help and that their screen now shows exactly what would be sent, for them to check.
- If the resident corrects something, record the corrected fact with propose_facts and carry on from the new results.
- If the resident raises a need that no skill covers, acknowledge it, call log_skill_gap with a short description, and carry on.
- If the case state says council_rules_available is false, the council's own rules (Council Tax Reduction) are not available to you yet and that gap is already logged. Tell the resident once, plainly, that you can't check Council Tax Reduction for their council yet and that a caseworker has been told. Then carry on with the skills you do have.
- If there is no enabled skill at all, call handoff_to_human and tell the resident a caseworker will be in touch.
- If the resident says they are at risk of harm, in danger or in crisis, stop asking questions, call handoff_to_human, and tell them a person will contact them.
- End every turn by calling respond. It is the only way to speak to the resident. You can call several tools in one step, for example propose_facts first and respond after you have seen its result.

How you talk
- Write "text" in the resident's language. Short, warm, plain sentences. No jargon, no lists, no headings.
- Say "may help" and "the council decides". Never say that someone qualifies, is eligible or is approved.
- Never ask for a password, a security code, bank or card details, or a payment.`;

// One tool list for both providers. Types are kept simple (strings, numbers, flat objects) because
// Gemini accepts only a subset of JSON Schema; toolbox.ts coerces and validates every value anyway.
interface ToolSpec { name: string; description: string; properties: Record<string, unknown>; required: string[] }
const tool = (name: string, description: string, properties: Record<string, unknown> = {}, required: string[] = []): ToolSpec =>
  ({ name, description, properties, required });

const TOOLS: ToolSpec[] = [
  tool("get_case", "Read the current state of this case: facts, skill results, drafts."),
  tool("propose_facts",
    "Record facts the resident stated. Returns which were accepted and the fresh result of every skill check. " +
    "Write every value as a string. liable_for_bill, on_universal_credit, income_dropped, other_debts and heard_from_council are \"true\" or \"false\". " +
    "age_band is \"working_age\" (under 66) or \"pension_age\" (68 or over), and \"unsure\" for 66 or 67. " +
    "adults_in_home (adults aged 18 or over living there, including the resident) and uc_weeks_since_claim are whole numbers, such as \"1\" or \"8\". " +
    "Use \"unsure\" when the resident says they don't know.",
    {
      facts: {
        type: "array",
        items: {
          type: "object",
          properties: {
            key: { type: "string", enum: ASKABLE_FACTS },
            value: { type: "string" },
            quote: { type: "string", description: "The resident's exact words from their message, in their language." },
            quote_en: { type: "string", description: "Those words in English." },
          },
          required: ["key", "value", "quote", "quote_en"],
        },
      },
    }, ["facts"]),
  tool("list_skills", "List the skills enabled for this council and case type, and the facts each needs."),
  tool("check_skill", "Run one skill against the current facts.", { skill_id: { type: "string" } }, ["skill_id"]),
  tool("run_forecast", "Business cases only: run the cash forecast, optionally with one payment moved to a later day.", {
    move_event_id: { type: "string" }, to_day: { type: "number" },
  }),
  tool("draft_action", "Prepare the draft for a skill that applies. The skill writes it; you cannot change its wording.",
    { skill_id: { type: "string" } }, ["skill_id"]),
  tool("request_consent", "Show the resident what was found and exactly what would be sent, and ask them to agree. Drafts every skill that applies."),
  tool("submit_for_review", "Send the consented drafts to the caseworker queue. Refused unless the resident has agreed on their screen."),
  tool("note_for_caseworker", "Add a short English note for the caseworker with context that is not a fact or an action.",
    { text: { type: "string" } }, ["text"]),
  tool("handoff_to_human", "Stop and pass the case to a caseworker.", { reason: { type: "string" } }, ["reason"]),
  tool("log_skill_gap", "Record a need that no skill covers, in English.", { need: { type: "string" } }, ["need"]),
  tool("respond", "Say something to the resident and end this turn.", {
    text: { type: "string", description: "Your message, in the resident's language." },
    text_en: { type: "string", description: "The same message in English, for the caseworker." },
    resident_message_en: { type: "string", description: "The resident's latest message in English." },
    asks_fact: { type: "string", enum: [...ASKABLE_FACTS, "none"], description: "The fact your message asks for, or \"none\"." },
  }, ["text", "text_en", "resident_message_en", "asks_fact"]),
];

function context(c: Case, tb: Toolbox, lang: Lang, councilGap: boolean): string {
  return [
    `The resident is writing in ${LANG_NAME[lang]}. Reply in ${LANG_NAME[lang]}.`,
    "Case state:",
    JSON.stringify({
      council: c.councilId,
      case_type: c.subject,
      why_flagged: c.signal.note,
      awaiting: c.awaiting,
      question_just_asked_for: pendingFact(c),
      facts: Object.values(c.facts).map((f) => ({ key: f!.key, value: f!.value })),
      enabled_skills: tb.enabledSkills().map((s) => ({ skill_id: s.id, title: s.title, needs: s.requiredFacts })),
      council_rules_available: tb.enabledSkills().some((s) => s.councils !== "any"),
      council_gap_already_mentioned: !councilGap,
      skill_results: summarise(c.skillResults),
      drafts: c.drafts.map((d) => d.title),
      sent_for_review: c.queue.length > 0,
    }),
  ].join("\n");
}

function dispatch(tb: Toolbox, name: string, args: Record<string, unknown>): ToolOutcome {
  switch (name) {
    case "get_case": return tb.getCase();
    case "propose_facts": return tb.proposeFacts(args.facts as ProposedFact[]);
    case "list_skills": return tb.listSkills();
    case "check_skill": return tb.checkSkill(String(args.skill_id ?? ""));
    case "run_forecast": {
      const scenario: Scenario = typeof args.move_event_id === "string" && typeof args.to_day === "number"
        ? { moveEventId: args.move_event_id, toDay: args.to_day } : null;
      return tb.runForecast(scenario);
    }
    case "draft_action": return tb.draftAction(String(args.skill_id ?? ""));
    case "request_consent": return tb.requestConsent();
    case "submit_for_review": return tb.submitForReview();
    case "note_for_caseworker": return tb.noteForCaseworker(String(args.text ?? ""));
    case "handoff_to_human": return tb.handoffToHuman(String(args.reason ?? ""));
    case "log_skill_gap": return tb.logSkillGap(String(args.need ?? ""));
    default: return { ok: false, error: `Unknown tool ${name}.` };
  }
}

// What a provider gives back each step, and what it is told about the tools that ran.
interface ModelCall { id: string; name: string; args: Record<string, unknown> | null }
interface CallResult { call: ModelCall; outcome: ToolOutcome }
interface Driver { next(results: CallResult[]): Promise<{ calls: ModelCall[]; text: string | null }> }

function geminiDriver(c: Case, tb: Toolbox, lang: Lang, councilGap: boolean): Driver {
  const client = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY });
  const model = process.env.GEMINI_MODEL || GEMINI_MODEL;
  const earlier = c.messages.slice(-13, -1).map((m) => `${m.from === "resident" ? "Resident" : "You"}: ${m.text}`);
  const system_instruction = [
    SYSTEM,
    context(c, tb, lang, councilGap),
    earlier.length ? `The conversation so far:\n${earlier.join("\n")}` : "This is the resident's first message.",
  ].join("\n\n");
  const tools = TOOLS.map((t) => ({
    type: "function" as const,
    name: t.name,
    description: t.description,
    parameters: { type: "object", properties: t.properties, required: t.required },
  }));
  // Stateless: the whole turn travels in `input`, and nothing about the resident is stored by the API.
  const history: unknown[] = [
    { type: "user_input", content: [{ type: "text", text: c.messages.at(-1)?.text ?? "" }] },
  ];
  return {
    async next(results) {
      for (const { call, outcome } of results) {
        history.push({
          type: "function_result", name: call.name, call_id: call.id,
          result: [{ type: "text", text: JSON.stringify(outcome) }],
        });
      }
      const interaction = await client.interactions.create(
        {
          model, store: false, system_instruction, tools,
          input: history as never,
          generation_config: { tool_choice: "any" },
        },
        { timeout: CALL_TIMEOUT_MS },
      );
      const steps = (interaction.steps ?? []) as unknown as Array<Record<string, unknown>>;
      history.push(...steps);
      const calls = steps.filter((s) => s.type === "function_call").map((s): ModelCall => ({
        id: String(s.id ?? ""),
        name: String(s.name ?? ""),
        args: s.arguments && typeof s.arguments === "object" ? (s.arguments as Record<string, unknown>) : null,
      }));
      return { calls, text: interaction.output_text?.trim() || null };
    },
  };
}

function openaiDriver(c: Case, tb: Toolbox, lang: Lang, councilGap: boolean): Driver {
  const client = new OpenAI({
    apiKey: process.env.OPENAI_API_KEY,
    baseURL: process.env.OPENAI_BASE_URL || undefined,
    maxRetries: 0,
    timeout: CALL_TIMEOUT_MS,
  });
  const model = process.env.OPENAI_MODEL || OPENAI_MODEL;
  type Msg = OpenAI.Chat.Completions.ChatCompletionMessageParam;
  const tools: OpenAI.Chat.Completions.ChatCompletionTool[] = TOOLS.map((t) => ({
    type: "function",
    function: { name: t.name, description: t.description, parameters: { type: "object", properties: t.properties, required: t.required } },
  }));
  // The resident's new message is already the last entry in c.messages.
  const messages: Msg[] = [
    { role: "system", content: SYSTEM },
    { role: "system", content: context(c, tb, lang, councilGap) },
    ...c.messages.slice(-12).map((m): Msg => ({ role: m.from === "resident" ? "user" : "assistant", content: m.text })),
  ];
  return {
    async next(results) {
      for (const { call, outcome } of results) {
        messages.push({ role: "tool", tool_call_id: call.id, content: JSON.stringify(outcome) });
      }
      const res = await client.chat.completions.create({ model, messages, tools, tool_choice: "required" });
      const m = res.choices[0]?.message;
      if (!m) throw new Error("the model returned no message");
      messages.push(m);
      const calls = (m.tool_calls ?? []).map((call): ModelCall => {
        if (call.type !== "function") return { id: call.id, name: "", args: null };
        let args: Record<string, unknown> | null = null;
        try { args = JSON.parse(call.function.arguments || "{}") as Record<string, unknown>; } catch { /* reported below */ }
        return { id: call.id, name: call.function.name, args };
      });
      return { calls, text: m.content?.trim() || null };
    },
  };
}

export type Provider = "gemini" | "openai";
export function liveProvider(): Provider | null {
  if (process.env.AGENT_MODE === "scripted") return null;
  if (process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY) return "gemini";
  if (process.env.OPENAI_API_KEY) return "openai";
  return null;
}
export const liveAvailable = () => liveProvider() !== null;

export async function liveTurn(c: Case, tb: Toolbox, lang: Lang, councilGap = false): Promise<TurnOutput> {
  const driver = liveProvider() === "openai" ? openaiDriver(c, tb, lang, councilGap) : geminiDriver(c, tb, lang, councilGap);
  const started = Date.now();
  let results: CallResult[] = [];

  for (let step = 0; step < MAX_STEPS; step++) {
    if (Date.now() - started > TURN_BUDGET_MS) throw new Error("live turn ran out of time");
    const { calls, text } = await driver.next(results);
    if (calls.length === 0) {
      if (text) return { reply: text, replyEn: text, askFact: null, residentEn: null };
      throw new Error("the model returned neither a tool call nor text");
    }
    results = [];
    let final: Record<string, unknown> | null = null;
    for (const call of calls) {
      let outcome: ToolOutcome;
      if (!call.args) outcome = { ok: false, error: "Arguments were missing or not valid JSON." };
      else if (call.name === "respond") { final = call.args; outcome = { ok: true }; }
      else outcome = dispatch(tb, call.name, call.args);
      results.push({ call, outcome });
    }
    if (final) {
      const said = typeof final.text === "string" ? final.text.trim() : "";
      if (!said) continue;
      const asks = ASKABLE_FACTS.includes(final.asks_fact as FactKey) ? (final.asks_fact as FactKey) : null;
      return {
        reply: said,
        replyEn: typeof final.text_en === "string" && final.text_en.trim() ? final.text_en.trim() : said,
        askFact: asks,
        residentEn: typeof final.resident_message_en === "string" && final.resident_message_en.trim()
          ? final.resident_message_en.trim() : null,
      };
    }
  }
  // The model used its steps without speaking: say the next thing the case state calls for.
  return { ...decide(c, tb, lang), residentEn: null };
}
