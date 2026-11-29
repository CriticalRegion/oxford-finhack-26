// Case transitions that must hold whatever the model asks for. Pure functions on a Case.
import type { Case, Fact } from "@contracts/types";
import { addEvent, AgentError } from "./state";

export const LABELS = {
  referralReceived: "Referral received",
  reviewed: "Referral received · reviewed by caseworker",
  handedOff: "Handed to a caseworker",
} as const;

const queueId = (draftId: string) => `q-${draftId.replace(/[^a-zA-Z0-9]+/g, "-")}`;

// The resident agrees to share these drafts. Confirms the facts they were shown.
export function applyConsent(c: Case, draftIds: string[], at: string): void {
  if (c.queue.length > 0) throw new AgentError(409, "This case has already been sent for review.");
  if (c.drafts.length === 0) throw new AgentError(409, "There is nothing to consent to yet.");
  const known = new Set(c.drafts.map((d) => d.id));
  if (draftIds.length === 0 || draftIds.some((id) => !known.has(id))) {
    throw new AgentError(400, "draftIds must name drafts that are on this case.");
  }
  const confirmed: Fact[] = [];
  for (const f of Object.values(c.facts)) {
    if (f && f.status === "proposed") { f.status = "confirmed"; confirmed.push(f); }
  }
  if (confirmed.length) addEvent(c, "facts_confirmed", "resident", { facts: confirmed }, at);
  c.consent = { at, draftIds: [...draftIds] };
  addEvent(c, "consent_given", "resident", { draftIds: [...draftIds] }, at);
}

export function applyDecline(c: Case, at: string): void {
  if (c.queue.length > 0) throw new AgentError(409, "This case has already been sent for review.");
  c.consent = null;
  c.awaiting = "nothing";
  addEvent(c, "consent_declined", "resident", { draftIds: c.drafts.map((d) => d.id) }, at);
}

// Writes the consented drafts to the caseworker queue. Refuses without consent; repeating it is safe.
export function applySubmit(c: Case, at: string): string[] {
  if (!c.consent) throw new AgentError(409, "No consent is recorded for this case, so nothing can be sent.");
  const consented = c.drafts.filter((d) => c.consent!.draftIds.includes(d.id));
  if (consented.length === 0) throw new AgentError(409, "The consent on this case doesn't cover any current draft.");
  const added: string[] = [];
  for (const draft of consented) {
    const id = queueId(draft.id);
    if (c.queue.some((q) => q.id === id)) continue;
    c.queue.push({ id, caseId: c.id, draft, state: "awaiting_review" });
    added.push(id);
  }
  if (added.length) {
    c.status = "Needs review";
    c.outcomeLabel = LABELS.referralReceived;
    c.awaiting = "caseworker";
    addEvent(c, "submitted_for_review", "agent", { queueIds: added }, at);
  }
  return c.queue.map((q) => q.id);
}

export function applyApprove(c: Case, id: string, at: string): void {
  const item = c.queue.find((q) => q.id === id);
  if (!item) throw new AgentError(404, `No queue item ${id}.`);
  if (item.state === "approved") return;
  item.state = "approved";
  item.decidedAt = at;
  addEvent(c, "item_approved", "caseworker", { queueId: id }, at);
  if (c.queue.every((q) => q.state === "approved")) {
    c.status = "Action recorded";
    c.outcomeLabel = LABELS.reviewed;
    c.awaiting = "nothing";
  }
}
