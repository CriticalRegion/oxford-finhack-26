// Shared helpers for the agent: errors, dependencies, events and text normalising.
import type {
  Actor, Case, CaseEvent, CaseEventType, FactKey, Forecast, Lang, LedgerEvent, Message, Scenario, Skill,
  SkillResult, Store,
} from "@contracts/types";
import { getStore } from "@/lib/store";
import { skills } from "@/lib/skills";
import { forecast } from "@/lib/forecast";

export class AgentError extends Error {
  constructor(public status: number, message: string) { super(message); }
}

export interface AgentDeps {
  store: Store;
  skills: Skill[];
  forecast: (ledger: LedgerEvent[], scenario?: Scenario) => Forecast;
  now: () => string;
}

export function defaultDeps(): AgentDeps {
  return { store: getStore(), skills, forecast, now: () => new Date().toISOString() };
}

export function addEvent(
  c: Case, type: CaseEventType, actor: Actor, data: Record<string, unknown>, at: string,
): CaseEvent {
  const ev: CaseEvent = { seq: (c.events.at(-1)?.seq ?? 0) + 1, at, type, actor, data };
  c.events.push(ev);
  return ev;
}

export function addMessage(
  c: Case, from: Message["from"], lang: Lang, text: string, textEn: string, at: string,
): Message {
  const m: Message = { seq: (c.messages.at(-1)?.seq ?? 0) + 1, at, from, lang, text, textEn };
  c.messages.push(m);
  return m;
}

const ARABIC_DIGITS = "٠١٢٣٤٥٦٧٨٩";

// Lower-case, strip Latin accents and Arabic vowel marks, fold Arabic digits. Keeps punctuation.
export function plain(s: string): string {
  return s
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f\u064b-\u0655\u0670\u0640]/g, "")
    .replace(/[٠-٩]/g, (d) => String(ARABIC_DIGITS.indexOf(d)));
}

// plain() with punctuation collapsed, for "is this quote really in what they said?" checks.
export function norm(s: string): string {
  return plain(s).replace(/[^\p{L}\p{N}]+/gu, " ").trim();
}

export const ASKABLE_FACTS: FactKey[] = [
  "liable_for_bill", "age_band", "on_universal_credit", "adults_in_home",
  "uc_weeks_since_claim", "heard_from_council", "income_dropped", "other_debts",
];

// The fact the most skills are waiting on; ties go to the order above.
export function nextFactToAsk(results: Record<string, SkillResult>): FactKey | null {
  const counts = new Map<FactKey, number>();
  for (const r of Object.values(results)) {
    if (r.status === "needs_fact") counts.set(r.fact, (counts.get(r.fact) ?? 0) + 1);
  }
  let best: FactKey | null = null;
  for (const key of ASKABLE_FACTS) {
    const n = counts.get(key) ?? 0;
    if (n > 0 && (best === null || n > (counts.get(best) ?? 0))) best = key;
  }
  return best;
}

// Requests that would go to the council. A self-help step is something the resident does themselves:
// it is never drafted, never part of consent and never queued.
export function applying(results: Record<string, SkillResult>) {
  return Object.values(results).flatMap((r) => (r.status === "applies" && r.action.kind !== "self_help" ? [r.action] : []));
}
export function selfHelp(results: Record<string, SkillResult>) {
  return Object.values(results).flatMap((r) => (r.status === "applies" && r.action.kind === "self_help" ? [r.action] : []));
}

// The fact the agent's last question asked for, if the resident hasn't answered yet.
export function pendingFact(c: Case): FactKey | null {
  if (c.awaiting !== "resident_answer") return null;
  for (let i = c.events.length - 1; i >= 0; i--) {
    const e = c.events[i];
    if (e.type === "question_asked") return (e.data.fact as FactKey) ?? null;
    if (e.type === "resident_said") continue;
  }
  return null;
}
