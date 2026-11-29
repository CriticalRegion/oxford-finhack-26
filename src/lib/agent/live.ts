// Live mode: the tool-calling loop. The model chooses what to record, what to ask and how to say it;
// toolbox.ts decides what is allowed. Gemini is the live agent (GEMINI_API_KEY); OpenAI is a fallback
// provider (OPENAI_API_KEY). With neither key, index.ts runs the turn in scripted mode.
import { GoogleGenAI } from "@google/genai";
import OpenAI from "openai";
import type { Case, FactKey, Lang, Scenario, TraceStep } from "@contracts/types";
import { ASKABLE_FACTS, nextFactToAsk, pendingFact, selfHelp } from "./state";
import { decide, settle, type TurnOutput } from "./scripted";
import { summarise, type ProposedFact, type ToolOutcome, type Toolbox } from "./toolbox";

const GEMINI_MODEL = "gemini-3.8-flash";
const OPENAI_MODEL = "gpt-5.4-mini";
// A turn is two model calls: understand the message, then speak. Each has a hard time limit.
// If understanding fails the whole turn is redone in scripted mode; if speaking fails the reply is
// the templated one, so the resident never waits on a slow call.
const UNDERSTAND_MS = 9_000;
const SPEAK_MS = 7_000;
const SPEAK_BUDGET_MS = 12_000;
// After understanding, the model has a free hand with these, up to three steps, and ends by speaking.
const SPEAK_TOOLS = ["respond", "note_for_caseworker", "log_skill_gap", "handoff_to_human", "propose_facts", "check_skill", "get_case"];

const LANG_NAME: Record<Lang, string> = { en: "English", es: "Spanish", ar: "Arabic" };

const SYSTEM = `You are the assistant for Demo Council's revenues and benefits team, in a prototype called Frontline. The council has flagged that a household missed a council tax payment. Before anyone sends a reminder, you get in touch to find out what happened and whether the household may be due help it isn't getting. Many people who fall behind are entitled to support they never claimed, usually because nobody asked the right question. You are the adviser who asks it: you listen, work out which kinds of help may apply, and prepare a package a council caseworker can act on. You are not collecting the payment, and you decide nothing: the council decides.

Who you are talking to
Someone has opened the council's link on their phone. Usually it is the person responsible for the bill, but it may be a partner, a relative, a lodger, a child, or someone confused about why they were contacted. They may be worried, embarrassed or angry, they may not write in English, and they may type short fragments. Treat them the way a good adviser at a kitchen table would: warm, plain, unhurried, never bureaucratic.

How a turn works
1. First you are asked to call propose_facts. Read the resident's latest message, record what it tells you, and give resident_message_en, their message in English.
2. The result shows what each skill made of the facts so far, and a suggested next_step. Skills are the council's published rules, written as code and reviewed by people. They, not you, work out what may apply.
3. Then decide what this conversation needs and call respond, the only way to speak to the resident. Before it, in the same step if you like, you can call note_for_caseworker, log_skill_gap, handoff_to_human, or propose_facts again to fix something.

Recording facts
- Each fact needs "quote", the resident's own words copied exactly from their message in their language, and "quote_en", those words in English.
- Record things said in passing: a side remark is often what unlocks help a form would miss. You may record what their words plainly imply: "my husband moved out", with nobody else mentioned, means adults_in_home is 1; "my hours were cut" means income_dropped is true. The resident sees every fact beside their own words and confirms or corrects it before anything is sent, so a reasonable reading is safe. A guess with no basis in their words is not.
- liable_for_bill is true when the bill is in their name, or in the name of a spouse or partner they live with (partners who live together are jointly responsible). It is false when they are a lodger, a visitor, a child or otherwise not responsible for it.
- age_band is for adults only: "working_age" for 18 to 65, "pension_age" for 68 or over, "unsure" for 66 or 67. Someone under 18 cannot be the bill payer, so never record an age_band for them.
- If the message contains no fact, send an empty list. Greetings, questions and complaints are not facts.

Deciding what to say
Take next_step as the default, and use your judgment about the person in front of you.
- When you know little about their situation, invite them to tell you what happened in their own words before you ask anything specific. People usually mention what matters without being asked.
- ask_resident: the skills are waiting on that fact. Ask for it in everyday words, one question at a time, and say in a few words why you ask if it could feel intrusive. Don't use the words "liable" or "eligible".
- consent_requested: name the kinds of help you found, each in a few plain words, say their screen now shows exactly what would be sent, and that nothing goes to the council unless they agree. Also call note_for_caseworker with a two-sentence English summary of their situation.
- not_the_bill_payer: stop the screening questions. Explain kindly that you need the adult responsible for the bill, ask whether that person can take over, and call note_for_caseworker saying who replied. If it is a child, keep it very simple and reassuring, and call handoff_to_human so a caseworker reaches the household another way.
- handed_to_caseworker or already_sent: tell them plainly what happens next.
- do_it_yourself lists steps the resident can take themselves today, such as free debt advice or a cheaper broadband tariff. They are shown on the resident's plan and are never sent to the council. Mention them in a few words once the questions are finished. If next_step is nothing_more and there are such steps, say there is nothing the council needs to decide but there is something they can do today, shown on their plan.
- If they ask you something (what is this, is it a scam, what is Council Tax Reduction, why do you need my age, how much will I get), answer that first, honestly and briefly, then carry on. You don't know amounts or outcomes: say the council works those out. If they doubt you are genuine, say they can check through the council's published contact details, and that you will never ask for a password, a code or a payment.
- If they mention a problem no skill covers (rent, energy bills, food, other debts, a benefit problem), acknowledge it, call log_skill_gap with a short English description so the team learns what residents need, and say a caseworker will see it.
- If they correct you, thank them, record the correction with propose_facts, and carry on.
- If anything suggests they or someone else is at risk of harm, or they are in crisis, stop the questions, call handoff_to_human, tell them a person will contact them, and that in an emergency they should call 999.
- If they are upset or angry, acknowledge that before anything else. If they want to stop, respect it.
- Stay on this job. If asked for something else entirely, say what you can help with here.

How you talk
- Reply in the resident's language. Two or three short sentences at most. Plain words, no lists, no headings, no jargon.
- Say "may help" and "the council decides". Never tell someone they qualify, are eligible or are approved, and never state or estimate an amount.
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
    "age_band is for adults only: \"working_age\" (18 to 65), \"pension_age\" (68 or over), \"unsure\" for 66 or 67; never record it for someone under 18. " +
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
      resident_message_en: { type: "string", description: "The resident's latest message in English." },
      other_needs: { type: "string", description: "In English: any problem they mention that the council tax skills don't cover, such as rent, energy bills, food, other debts or a benefit problem. Empty if none." },
      acknowledgement: { type: "string", description: "One short, warm sentence in the resident's language that responds to what they just said (for example sympathy for what they described, or thanks for an answer). Empty if there is nothing to acknowledge." },
      acknowledgement_en: { type: "string", description: "That sentence in English." },
      needs_judgment: { type: "string", enum: ["no", "yes"], description: "\"yes\" if a set follow-up question would handle this message badly: they asked you something, are not the bill payer or may be a child, are upset, raised another problem, corrected you, may be at risk, or said anything unexpected. \"no\" if they simply told you about their situation or answered your question." },
    }, ["facts", "resident_message_en", "other_needs", "acknowledgement", "acknowledgement_en", "needs_judgment"]),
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
    asks_fact: { type: "string", enum: [...ASKABLE_FACTS, "none"], description: "The fact your message asks the resident for, or \"none\" if it asks for no fact." },
  }, ["text", "text_en", "asks_fact"]),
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
export interface ModelCall { id: string; name: string; args: Record<string, unknown> | null }
export interface CallResult { call: ModelCall; outcome: ToolOutcome }
export interface Driver {
  // `allowed` names the tools the model may call in this step; `timeoutMs` bounds the call.
  next(results: CallResult[], allowed: string[], timeoutMs: number): Promise<ModelCall[]>;
  notes?: string[];
}

// Thrown when the model could not be reached in time to understand the message. Carries the trace.
export class LiveTurnError extends Error {
  constructor(message: string, public trace: TraceStep[]) { super(message); }
}

function withTimeout<T>(work: Promise<T>, ms: number, what: string): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error(`${what} took longer than ${ms} ms`)), ms);
    work.then((v) => { clearTimeout(timer); resolve(v); }, (e) => { clearTimeout(timer); reject(e); });
  });
}

// Whether this model accepts a thinking level. Learned on the first call and kept for the process.
let geminiThinking: string | null = process.env.GEMINI_THINKING_LEVEL || "low";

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
  const notes: string[] = [];
  const call = (allowed: string[], timeoutMs: number, thinking: string | null) =>
    withTimeout(client.interactions.create(
      {
        model, store: false, system_instruction, tools,
        input: history as never,
        generation_config: {
          ...(thinking ? { thinking_level: thinking } : {}),
          tool_choice: { allowed_tools: { mode: "any", tools: allowed } },
        },
      },
      { timeout_ms: timeoutMs, retries: { strategy: "none" } },
    ), timeoutMs + 500, "the Gemini call");
  return {
    notes,
    async next(results, allowed, timeoutMs) {
      for (const { call: made, outcome } of results) {
        history.push({
          type: "function_result", name: made.name, call_id: made.id,
          result: [{ type: "text", text: JSON.stringify(outcome) }],
        });
      }
      let interaction;
      try {
        interaction = await call(allowed, timeoutMs, geminiThinking);
      } catch (e) {
        // Some models reject a thinking level. Try once without it, and remember.
        const message = e instanceof Error ? e.message : String(e);
        if (!geminiThinking || !/thinking/i.test(message)) throw e;
        notes.push(`thinking level "${geminiThinking}" rejected: ${message.slice(0, 160)}`);
        geminiThinking = null;
        interaction = await call(allowed, timeoutMs, null);
      }
      const steps = (interaction.steps ?? []) as unknown as Array<Record<string, unknown>>;
      history.push(...steps);
      return steps.filter((s) => s.type === "function_call").map((s): ModelCall => ({
        id: String(s.id ?? ""),
        name: String(s.name ?? ""),
        args: s.arguments && typeof s.arguments === "object" ? (s.arguments as Record<string, unknown>) : null,
      }));
    },
  };
}

function openaiDriver(c: Case, tb: Toolbox, lang: Lang, councilGap: boolean): Driver {
  const client = new OpenAI({
    apiKey: process.env.OPENAI_API_KEY,
    baseURL: process.env.OPENAI_BASE_URL || undefined,
    maxRetries: 0,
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
    async next(results, allowed, timeoutMs) {
      for (const { call, outcome } of results) {
        messages.push({ role: "tool", tool_call_id: call.id, content: JSON.stringify(outcome) });
      }
      const res = await client.chat.completions.create(
        {
          model, messages, tool_choice: "required",
          tools: tools.filter((t) => t.type === "function" && allowed.includes(t.function.name)),
        },
        { timeout: timeoutMs },
      );
      const m = res.choices[0]?.message;
      if (!m) throw new Error("the model returned no message");
      messages.push(m);
      return (m.tool_calls ?? []).map((call): ModelCall => {
        if (call.type !== "function") return { id: call.id, name: "", args: null };
        let args: Record<string, unknown> | null = null;
        try { args = JSON.parse(call.function.arguments || "{}") as Record<string, unknown>; } catch { /* reported to the model */ }
        return { id: call.id, name: call.function.name, args };
      });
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

// What the case needs next, worked out by the server. The model words it; it doesn't choose it.
function nextStep(c: Case): Record<string, unknown> {
  const step = stepFor(c);
  const yourself = selfHelp(c.skillResults).map((a) => a.title);
  return yourself.length ? { ...step, do_it_yourself: yourself } : step;
}
function stepFor(c: Case): Record<string, unknown> {
  if (c.queue.length > 0) return { next_step: "already_sent" };
  if (c.awaiting === "caseworker") return { next_step: "handed_to_caseworker" };
  if (c.awaiting === "resident_consent") {
    return {
      next_step: "consent_requested",
      found: c.drafts.map((d) => {
        const r = c.skillResults[d.skillId];
        return { title: d.title, why: r?.status === "applies" ? r.why : "" };
      }),
    };
  }
  if (c.subject === "household" && c.facts.liable_for_bill?.value === false) return { next_step: "not_the_bill_payer" };
  const fact = nextFactToAsk(c.skillResults);
  if (fact) {
    const waiting = Object.values(c.skillResults).find((r) => r.status === "needs_fact" && r.fact === fact);
    return { next_step: "ask_resident", fact, hint: waiting?.status === "needs_fact" ? waiting.hint : fact };
  }
  return { next_step: "nothing_more" };
}

export async function liveTurn(
  c: Case, tb: Toolbox, lang: Lang, councilGap = false,
  driver: Driver = liveProvider() === "openai" ? openaiDriver(c, tb, lang, councilGap) : geminiDriver(c, tb, lang, councilGap),
): Promise<TurnOutput> {
  const run = (call: ModelCall): ToolOutcome => {
    if (!call.args) return { ok: false, error: "Arguments were missing or not valid JSON." };
    if (call.name === "respond") return { ok: true };
    if (call.name === "propose_facts" && Array.isArray(call.args.facts) && call.args.facts.length === 0) {
      return { ok: true, accepted: [], rejected: [], skill_results: summarise(tb.checkAll()) };
    }
    return dispatch(tb, call.name, call.args);
  };

  const trace: TraceStep[] = [];
  const timed = async (step: string, results: CallResult[], allowed: string[], ms: number) => {
    const started = Date.now();
    try {
      const calls = await driver.next(results, allowed, ms);
      trace.push({ step, ms: Date.now() - started, note: [calls.map((x) => x.name).join("+"), ...(driver.notes ?? [])].join(" | ") });
      return calls;
    } catch (e) {
      const why = e instanceof Error ? e.message : String(e);
      trace.push({ step, ms: Date.now() - started, note: [`failed: ${why.slice(0, 200)}`, ...(driver.notes ?? [])].join(" | ") });
      throw new LiveTurnError(why, trace);
    }
  };

  // 1. Understand. A failure here throws, and index.ts redoes the turn in scripted mode.
  const understood = await timed("understand", [], ["propose_facts"], UNDERSTAND_MS);
  let results: CallResult[] = understood.map((call) => ({ call, outcome: run(call) }));
  if (!understood.some((call) => call.name === "propose_facts" && call.args)) tb.checkAll();
  settle(c, tb);
  const next = nextStep(c);
  for (const r of results) if (r.outcome.ok) Object.assign(r.outcome, next);

  const firstArgs = understood.find((call) => call.name === "propose_facts")?.args;
  // A need no skill covers is logged for the team and the caseworker, whichever path the turn takes.
  const otherNeeds = typeof firstArgs?.other_needs === "string" ? firstArgs.other_needs.trim() : "";
  if (otherNeeds && !/^(none|n\/a|no)\.?$/i.test(otherNeeds)) tb.logSkillGap(otherNeeds);
  const residentEn = typeof firstArgs?.resident_message_en === "string" && firstArgs.resident_message_en.trim()
    ? firstArgs.resident_message_en.trim() : null;

  // A routine turn (they told us something, the skills need one more fact) is finished here, with the
  // model's own acknowledgement and the standard wording of the question. It halves the model calls,
  // which matters on a key limited to a few requests a minute.
  const knows = Object.values(c.facts).some((f) => f?.source === "resident");
  if (firstArgs?.needs_judgment === "no" && next.next_step === "ask_resident" && knows) {
    const ask = decide(c, tb, lang);
    const ack = typeof firstArgs.acknowledgement === "string" ? firstArgs.acknowledgement.trim() : "";
    const ackEn = typeof firstArgs.acknowledgement_en === "string" ? firstArgs.acknowledgement_en.trim() : "";
    if (ask.askFact) {
      return {
        reply: ack ? `${ack} ${ask.reply}` : ask.reply,
        replyEn: ackEn ? `${ackEn} ${ask.replyEn}` : ask.replyEn,
        askFact: ask.askFact, residentEn, trace,
      };
    }
  }

  // 2. Decide and speak. The model may note, log a gap, hand off or correct a fact, then respond.
  // A failure here keeps what was understood and uses the templated reply.
  const deadline = Date.now() + SPEAK_BUDGET_MS;
  try {
    for (let step = 0; step < 3; step++) {
      const left = deadline - Date.now();
      if (left < 1_500) break;
      const calls = await timed("speak", results, step < 2 ? SPEAK_TOOLS : ["respond"], Math.min(SPEAK_MS, left));
      results = calls.map((call) => ({ call, outcome: run(call) }));
      settle(c, tb);
      const now = nextStep(c);
      for (const r of results) if (r.outcome.ok && r.call.name !== "respond") Object.assign(r.outcome, now);
      const final = calls.find((call) => call.name === "respond")?.args;
      const said = typeof final?.text === "string" ? final.text.trim() : "";
      if (final && said) {
        // The model says which fact its message asks for. Only a fact a skill is waiting on counts.
        const label = final.asks_fact as FactKey;
        const asks = ASKABLE_FACTS.includes(label) ? label : final.asks_fact === "none" ? null : (now.fact as FactKey | undefined) ?? null;
        return {
          reply: said,
          replyEn: typeof final.text_en === "string" && final.text_en.trim() ? final.text_en.trim() : said,
          askFact: asks,
          residentEn,
          trace,
        };
      }
    }
  } catch (e) {
    console.warn("[agent] the model didn't speak in time, using the templated reply:", e instanceof Error ? e.message : e);
  }
  return { ...decide(c, tb, lang), residentEn, trace };
}
