// Live mode: the OpenAI tool-calling loop. The model chooses what to record, what to ask and how to
// say it; toolbox.ts decides what is allowed.
import OpenAI from "openai";
import type { Case, FactKey, Lang, Scenario } from "@contracts/types";
import { ASKABLE_FACTS, pendingFact } from "./state";
import { decide, type TurnOutput } from "./scripted";
import { summarise, type ProposedFact, type ToolOutcome, type Toolbox } from "./toolbox";

type Msg = OpenAI.Chat.Completions.ChatCompletionMessageParam;
type Tool = OpenAI.Chat.Completions.ChatCompletionTool;

const DEFAULT_MODEL = "gpt-5.4-mini";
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
- End every turn by calling respond. It is the only way to speak to the resident.

How you talk
- Write "text" in the resident's language. Short, warm, plain sentences. No jargon, no lists, no headings.
- Say "may help" and "the council decides". Never say that someone qualifies, is eligible or is approved.
- Never ask for a password, a security code, bank or card details, or a payment.`;

const fn = (name: string, description: string, properties: Record<string, unknown> = {}, required: string[] = []): Tool => ({
  type: "function",
  function: { name, description, parameters: { type: "object", properties, required, additionalProperties: false } },
});

const TOOLS: Tool[] = [
  fn("get_case", "Read the current state of this case: facts, skill results, drafts."),
  fn("propose_facts",
    "Record facts the resident stated. Returns which were accepted and the fresh result of every skill check. " +
    "Values: liable_for_bill, on_universal_credit, income_dropped, other_debts, heard_from_council are true or false; " +
    "age_band is \"working_age\" (under 66) or \"pension_age\" (68 or over), and \"unsure\" for 66 or 67; " +
    "adults_in_home (adults aged 18 or over living there, including the resident) and uc_weeks_since_claim are whole numbers. " +
    "Use \"unsure\" as the value when the resident says they don't know.",
    {
      facts: {
        type: "array",
        items: {
          type: "object",
          properties: {
            key: { type: "string", enum: ASKABLE_FACTS },
            value: { type: ["boolean", "number", "string"] },
            quote: { type: "string", description: "The resident's exact words from their message, in their language." },
            quote_en: { type: "string", description: "Those words in English." },
          },
          required: ["key", "value", "quote", "quote_en"],
          additionalProperties: false,
        },
      },
    }, ["facts"]),
  fn("list_skills", "List the skills enabled for this council and case type, and the facts each needs."),
  fn("check_skill", "Run one skill against the current facts.", { skill_id: { type: "string" } }, ["skill_id"]),
  fn("run_forecast", "Business cases only: run the cash forecast, optionally with one payment moved to a later day.", {
    move_event_id: { type: "string" }, to_day: { type: "number" },
  }),
  fn("draft_action", "Prepare the draft for a skill that applies. The skill writes it; you cannot change its wording.",
    { skill_id: { type: "string" } }, ["skill_id"]),
  fn("request_consent", "Show the resident what was found and exactly what would be sent, and ask them to agree. Drafts every skill that applies."),
  fn("submit_for_review", "Send the consented drafts to the caseworker queue. Refused unless the resident has agreed on their screen."),
  fn("note_for_caseworker", "Add a short English note for the caseworker with context that is not a fact or an action.",
    { text: { type: "string" } }, ["text"]),
  fn("handoff_to_human", "Stop and pass the case to a caseworker.", { reason: { type: "string" } }, ["reason"]),
  fn("log_skill_gap", "Record a need that no skill covers, in English.", { need: { type: "string" } }, ["need"]),
  fn("respond", "Say something to the resident and end this turn.", {
    text: { type: "string", description: "Your message, in the resident's language." },
    text_en: { type: "string", description: "The same message in English, for the caseworker." },
    resident_message_en: { type: "string", description: "The resident's latest message in English." },
    asks_fact: { type: ["string", "null"], enum: [...ASKABLE_FACTS, null], description: "The fact your message asks for, or null." },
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

export const liveAvailable = () => Boolean(process.env.OPENAI_API_KEY) && process.env.AGENT_MODE !== "scripted";

export async function liveTurn(c: Case, tb: Toolbox, lang: Lang, councilGap = false): Promise<TurnOutput> {
  const client = new OpenAI({
    apiKey: process.env.OPENAI_API_KEY,
    baseURL: process.env.OPENAI_BASE_URL || undefined,
    maxRetries: 0,
    timeout: CALL_TIMEOUT_MS,
  });
  const model = process.env.OPENAI_MODEL || DEFAULT_MODEL;
  const started = Date.now();

  // The resident's new message is already the last entry in c.messages.
  const messages: Msg[] = [
    { role: "system", content: SYSTEM },
    { role: "system", content: context(c, tb, lang, councilGap) },
    ...c.messages.slice(-12).map((m): Msg => ({ role: m.from === "resident" ? "user" : "assistant", content: m.text })),
  ];

  for (let step = 0; step < MAX_STEPS; step++) {
    if (Date.now() - started > TURN_BUDGET_MS) throw new Error("live turn ran out of time");
    const res = await client.chat.completions.create({ model, messages, tools: TOOLS, tool_choice: "required" });
    const m = res.choices[0]?.message;
    if (!m) throw new Error("the model returned no message");
    messages.push(m);
    const calls = m.tool_calls ?? [];
    if (calls.length === 0) {
      if (m.content?.trim()) return { reply: m.content.trim(), replyEn: m.content.trim(), askFact: null, residentEn: null };
      throw new Error("the model returned neither a tool call nor text");
    }
    let final: Record<string, unknown> | null = null;
    for (const call of calls) {
      let outcome: ToolOutcome;
      if (call.type !== "function") {
        outcome = { ok: false, error: "Unsupported tool type." };
      } else {
        let args: Record<string, unknown> = {};
        try {
          args = JSON.parse(call.function.arguments || "{}") as Record<string, unknown>;
          if (call.function.name === "respond") { final = args; outcome = { ok: true }; }
          else outcome = dispatch(tb, call.function.name, args);
        } catch {
          outcome = { ok: false, error: "Arguments were not valid JSON." };
        }
      }
      messages.push({ role: "tool", tool_call_id: call.id, content: JSON.stringify(outcome) });
    }
    if (final) {
      const text = typeof final.text === "string" ? final.text.trim() : "";
      if (!text) continue;
      const asks = ASKABLE_FACTS.includes(final.asks_fact as FactKey) ? (final.asks_fact as FactKey) : null;
      return {
        reply: text,
        replyEn: typeof final.text_en === "string" && final.text_en.trim() ? final.text_en.trim() : text,
        askFact: asks,
        residentEn: typeof final.resident_message_en === "string" && final.resident_message_en.trim()
          ? final.resident_message_en.trim() : null,
      };
    }
  }
  // The model used its steps without speaking: say the next thing the case state calls for.
  return { ...decide(c, tb, lang), residentEn: null };
}
