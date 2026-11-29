import type { CaseEvent, Fact, Message } from "@contracts/types";
import { EMPTY_REVEALED, type RevealedState, type Step } from "./types";

export function applyEvent(prev: RevealedState, event: CaseEvent): RevealedState {
  const state = { ...prev, events: [...prev.events, event] };
  const d = event.data as Record<string, unknown>;
  switch (event.type) {
    case "resident_said":
    case "agent_said": {
      const msg: Message = {
        seq: event.seq,
        at: event.at,
        from: event.type === "resident_said" ? "resident" : "agent",
        lang: (d.lang as Message["lang"]) ?? "en",
        text: (d.text as string) ?? "",
        textEn: (d.textEn as string) ?? (d.text as string) ?? "",
      };
      return { ...state, messages: [...state.messages, msg] };
    }
    case "facts_proposed":
    case "facts_confirmed": {
      const facts = (d.facts as Fact[]) ?? [];
      const nextFacts = { ...state.facts };
      for (const f of facts) nextFacts[f.key] = f;
      return {
        ...state,
        facts: nextFacts,
        landedFactKeys: [...new Set([...state.landedFactKeys, ...facts.map((f) => f.key)])],
      };
    }
    case "skill_checked": {
      const skillId = d.skillId as string;
      const status = d.status as string;
      const result =
        status === "applies"
          ? { status: "applies" as const, action: d.action as never, why: (d.why as string) ?? "" }
          : status === "needs_fact"
            ? { status: "needs_fact" as const, fact: d.fact as never, hint: (d.hint as string) ?? "" }
            : status === "needs_review"
              ? { status: "needs_review" as const, why: (d.why as string) ?? "" }
              : { status: "does_not_apply" as const, why: (d.why as string) ?? "" };
      return { ...state, skillResults: { ...state.skillResults, [skillId]: result } };
    }
    case "actions_drafted": {
      const drafts = (d.drafts as RevealedState["drafts"]) ?? [];
      const existingIds = new Set(state.drafts.map((x) => x.id));
      const merged = [...state.drafts, ...drafts.filter((x) => !existingIds.has(x.id))];
      return { ...state, drafts: merged };
    }
    case "consent_requested":
      return { ...state, awaiting: "resident_consent" };
    case "consent_given":
      return { ...state, consentDraftIds: (d.draftIds as string[]) ?? [], awaiting: "nothing" };
    case "consent_declined":
      return { ...state, awaiting: "nothing" };
    case "submitted_for_review":
      return { ...state, submittedQueueIds: (d.queueIds as string[]) ?? [] };
    case "item_approved":
      return {
        ...state,
        approvedQueueIds: [...new Set([...state.approvedQueueIds, d.queueId as string])],
      };
    case "skill_gap_logged":
      return { ...state, skillGap: (d.need as string) ?? "No skill for this council" };
    case "skill_enabled":
      return { ...state, skillGap: null };
    case "handed_to_human":
      return { ...state, handoffReason: (d.reason as string) ?? null };
    case "question_asked": {
      const msg: Message = {
        seq: event.seq,
        at: event.at,
        from: "agent",
        lang: state.messages.findLast((m) => m.from === "resident")?.lang ?? "en",
        text: (d.text as string) ?? "",
        textEn: (d.textEn as string) ?? (d.text as string) ?? "",
      };
      return { ...state, awaiting: "resident_answer", messages: [...state.messages, msg] };
    }
    default:
      return state;
  }
}

export function replay(events: CaseEvent[]): RevealedState {
  return events.reduce(applyEvent, EMPTY_REVEALED);
}

export function currentStep(state: RevealedState, hasEvents: boolean): Step {
  if (state.handoffReason || state.submittedQueueIds.length > 0) return "Hand over";
  if (state.awaiting === "resident_consent" || state.consentDraftIds) return "Consent";
  if (state.drafts.length > 0) return "Act";
  if (state.awaiting === "resident_answer") return "Ask";
  if (Object.keys(state.skillResults).length > 0) return "Find";
  if (hasEvents) return "Understand";
  return "Understand";
}
