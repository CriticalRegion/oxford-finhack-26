// Shared contracts. Frozen after M1: additive changes only, through @abhi (see MASTER_PROMPT.md s5).
// All amounts are integer pence, GBP.

export type CouncilId = "demo-oxford" | "demo-cambridge";
export type Subject = "household" | "business";
export type Lang = "en" | "es" | "ar";
export type CaseStatus =
  | "New" | "Assessing" | "Awaiting response" | "Needs review" | "Action recorded" | "Closed";

export type FactKey =
  | "council" | "liable_for_bill" | "age_band" | "on_universal_credit"
  | "adults_in_home" | "income_dropped" | "other_debts"
  | "uc_weeks_since_claim" | "heard_from_council";

// liable_for_bill, on_universal_credit, income_dropped, other_debts, heard_from_council: boolean
// age_band: "working_age" | "pension_age"; adults_in_home, uc_weeks_since_claim: number
// council: a CouncilId. "unsure" means the person was asked and doesn't know.
export type FactValue = string | number | boolean;
export interface Fact {
  key: FactKey;
  value: FactValue | "unsure";
  quote?: string;        // the person's own words, in their language
  quoteEn?: string;      // English rendering for the caseworker
  status: "proposed" | "confirmed";
  source: "signal" | "resident";
}
export type Facts = Partial<Record<FactKey, Fact>>;

export interface Signal {
  id: string;
  type: "missed_council_tax_instalment" | "payroll_shortfall_forecast";
  occurredAt: string;    // ISO
  amountPence?: number;
  note: string;
}

export type ActionKind =
  | "referral" | "discount_request" | "arrangement_request" | "follow_up" | "deferral_request"
  | "self_help";  // the resident does it themselves today: never needs consent, never queued for the council
export interface ActionDraft {
  id: string;            // `${caseId}:${skillId}`
  skillId: string;
  kind: ActionKind;
  title: string;         // English
  body: string;          // what would be sent, plain English
  amountPence?: number;
  sourceUrl: string | null;  // null only where no published rule exists (payment-arrangement)
  version: string;
}

export type SkillResult =
  | { status: "applies"; action: ActionDraft; why: string }
  | { status: "does_not_apply"; why: string }
  | { status: "needs_fact"; fact: FactKey; hint: string }
  | { status: "needs_review"; why: string };

export interface SkillContext { caseId: string; signal: Signal }
export interface Skill {
  id: string;
  version: string;
  title: string;
  sourceUrl: string | null;
  councils: CouncilId[] | "any";
  subject: Subject;
  requiredFacts: FactKey[];
  origin: "team" | "devin";
  check(facts: Facts, ctx: SkillContext): SkillResult;  // pure, deterministic, unit-tested
}
export interface SkillState { enabled: boolean; reviewedBy: string | null }
export interface SkillInfo {
  id: string; version: string; title: string; sourceUrl: string | null;
  councils: CouncilId[] | "any"; subject: Subject;
  origin: "team" | "devin";
  enabled: boolean; reviewedBy: string | null;
}

export type CaseEventType =
  | "signal_received" | "agent_engaged" | "resident_said" | "agent_said"
  | "facts_proposed" | "facts_confirmed" | "skill_checked" | "question_asked"
  | "actions_drafted" | "consent_requested" | "consent_given" | "consent_declined"
  | "submitted_for_review" | "item_approved" | "skill_gap_logged" | "handed_to_human"
  | "note_added" | "forecast_run" | "creditor_responded" | "skill_enabled"
  | "council_message" | "scam_reported";
export type Actor = "system" | "agent" | "resident" | "caseworker" | "creditor";
export interface CaseEvent {
  seq: number;           // increases per case, starting at 1
  at: string;            // ISO
  type: CaseEventType;
  actor: Actor;
  data: Record<string, unknown>;  // shapes: MASTER_PROMPT.md s9
}

// The message hub. council_message data = CouncilMessage; scam_reported data = { text }.
// POST /api/cases/:id/messages { kind, text, sentBy? } -> one case
// POST /api/messages/broadcast { kind, text } -> every case (a caseworker confirmed a scam)
// POST /api/cases/:id/scam-report { text } -> the resident reports a suspicious message
export interface CouncilMessage {
  kind: "reminder" | "scam_warning" | "note";
  text: string;
  sentBy: "caseworker" | "schedule";   // FAKE: "schedule" is pressed by the operator; there is no real scheduler
}

export interface Message {
  seq: number; at: string; from: "resident" | "agent"; lang: Lang; text: string; textEn: string;
}
export interface QueueItem {
  id: string; caseId: string; draft: ActionDraft;
  state: "awaiting_review" | "approved"; decidedAt?: string;
}
export type Awaiting = "resident_answer" | "resident_consent" | "caseworker" | "nothing";

export interface Case {
  id: string;
  councilId: CouncilId;
  subject: Subject;
  status: CaseStatus;
  outcomeLabel: string | null;   // e.g. "Referral received"
  persona: string;               // FAKE: fictional first name, shown as "Demo resident"
  nextInstalmentDue?: string;    // FAKE: ISO date "YYYY-MM-DD" the household's next instalment falls due; businesses have none
  lang: Lang;
  awaiting: Awaiting;
  agentMode: "live" | "scripted" | null;  // how the last turn ran
  signal: Signal;
  facts: Facts;
  skillResults: Record<string, SkillResult>;
  drafts: ActionDraft[];
  consent: { at: string; draftIds: string[] } | null;
  queue: QueueItem[];
  messages: Message[];
  events: CaseEvent[];
  site: { lng: number; lat: number; tag: string } | null;  // null = off the Oxford map
  ledger?: LedgerEvent[];        // business cases only
}
export type CaseSummary = Omit<Case, "events" | "messages">;

// `scripted: true` skips the model for this turn (the simulator uses it for background households).
export interface TurnRequest { caseId: string; message: string; lang: Lang; scripted?: boolean }
export interface TurnResponse {
  reply: string;
  facts: Fact[];
  skillResults: { skillId: string; result: SkillResult }[];
  drafts: ActionDraft[];
  awaiting: Awaiting;
  mode: "live" | "scripted";
  trace?: TraceStep[];   // how long each model call took, and why a call was abandoned
}
export interface TraceStep { step: string; ms: number; note?: string }
export interface CasesResponse { cases: CaseSummary[]; skills: SkillInfo[] }

export interface LedgerEvent {
  id: string; label: string; day: number; direction: "in" | "out";
  amountPence: number; confirmed: boolean;
}
export type Scenario = { moveEventId: string; toDay: number } | null;
export interface Forecast {
  points: { day: number; label: string; balancePence: number }[];
  payrollBalancePence: number;
  firstShortfall: { day: number; label: string; shortPence: number } | null;
}

// One store behind one interface (src/lib/store.ts): in memory by default, Neon when DATABASE_URL is set.
export interface Store {
  listCases(): Promise<Case[]>;
  getCase(id: string): Promise<Case | null>;
  saveCase(c: Case): Promise<void>;
  getSkillState(): Promise<Record<string, SkillState>>;
  setSkillState(id: string, state: SkillState): Promise<void>;
  reset(): Promise<void>;
}

export const AGENT_TOOLS = [
  "get_case", "propose_facts", "list_skills", "check_skill", "run_forecast", "draft_action",
  "request_consent", "submit_for_review", "note_for_caseworker", "handoff_to_human", "log_skill_gap",
] as const;
export type AgentToolName = (typeof AGENT_TOOLS)[number];
