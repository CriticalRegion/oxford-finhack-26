// Local, derived-from-events view state for the console. Built by replaying CaseEvent[]
// one at a time (paced by the client-side queue), never by trusting the server's final
// Case shape directly — that's what gives the demo its "evidence trail" feel.
import type { ActionDraft, Awaiting, CaseEvent, Facts, Message, SkillResult } from "@contracts/types";

export type Step = "Understand" | "Find" | "Ask" | "Act" | "Consent" | "Hand over";
export const STEPS: Step[] = ["Understand", "Find", "Ask", "Act", "Consent", "Hand over"];

export interface RevealedState {
  events: CaseEvent[];
  messages: Message[];
  facts: Facts;
  landedFactKeys: string[]; // facts that have played their land animation
  skillResults: Record<string, SkillResult>;
  drafts: ActionDraft[];
  awaiting: Awaiting;
  consentDraftIds: string[] | null;
  submittedQueueIds: string[];
  approvedQueueIds: string[];
  handoffReason: string | null;
  skillGap: string | null;
}

export const EMPTY_REVEALED: RevealedState = {
  events: [],
  messages: [],
  facts: {},
  landedFactKeys: [],
  skillResults: {},
  drafts: [],
  awaiting: "nothing",
  consentDraftIds: null,
  submittedQueueIds: [],
  approvedQueueIds: [],
  handoffReason: null,
  skillGap: null,
};
