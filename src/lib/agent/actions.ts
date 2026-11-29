// What the routes call when a resident or caseworker acts on a case. Thin wrappers over transitions.ts.
import type { Case } from "@contracts/types";
import { AgentError, defaultDeps, type AgentDeps } from "./state";
import { applyApprove, applyConsent, applyDecline, applySubmit } from "./transitions";
import { createToolbox } from "./toolbox";

async function load(caseId: string, deps: AgentDeps): Promise<Case> {
  const c = await deps.store.getCase(caseId);
  if (!c) throw new AgentError(404, `No case ${caseId}.`);
  return c;
}

export async function recordConsent(caseId: string, draftIds: string[], deps = defaultDeps()): Promise<Case> {
  const c = await load(caseId, deps);
  applyConsent(c, draftIds, deps.now());
  await deps.store.saveCase(c);
  return c;
}

export async function declineConsent(caseId: string, deps = defaultDeps()): Promise<Case> {
  const c = await load(caseId, deps);
  applyDecline(c, deps.now());
  await deps.store.saveCase(c);
  return c;
}

export async function submitToQueue(caseId: string, deps = defaultDeps()): Promise<Case> {
  const c = await load(caseId, deps);
  applySubmit(c, deps.now());
  await deps.store.saveCase(c);
  return c;
}

export async function approveQueueItem(queueId: string, deps = defaultDeps()): Promise<Case> {
  const cases = await deps.store.listCases();
  const c = cases.find((x) => x.queue.some((q) => q.id === queueId));
  if (!c) throw new AgentError(404, `No queue item ${queueId}.`);
  applyApprove(c, queueId, deps.now());
  await deps.store.saveCase(c);
  return c;
}

// Re-runs the skill checks on every case that hasn't been sent for review. Call it after a skill is
// enabled, so open cases pick the new skill up straight away. Returns the ids of the cases that changed.
export async function reassessOpenCases(deps = defaultDeps()): Promise<string[]> {
  const [cases, skillState] = await Promise.all([deps.store.listCases(), deps.store.getSkillState()]);
  const changed: string[] = [];
  for (const c of cases) {
    if (c.queue.length > 0 || c.status === "New" || c.status === "Closed") continue;
    const before = c.events.length;
    createToolbox(c, deps, skillState).checkAll();
    if (c.events.length !== before) { await deps.store.saveCase(c); changed.push(c.id); }
  }
  return changed;
}
