// What the routes call when a resident or caseworker acts on a case. Thin wrappers over transitions.ts.
import type { Case } from "@contracts/types";
import { AgentError, applying, defaultDeps, pendingFact, type AgentDeps } from "./state";
import { decide, speak } from "./scripted";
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

// Re-runs the skill checks on every open case. Call it after a skill is enabled, so cases pick the
// new skill up straight away: the agent asks the next question, or shows the resident an updated
// list to agree to. A case that was already sent gets a note for the caseworker instead, because
// nothing more can be sent without the resident's consent. Returns the ids of the cases that changed.
export async function reassessOpenCases(deps = defaultDeps()): Promise<string[]> {
  const [cases, skillState] = await Promise.all([deps.store.listCases(), deps.store.getSkillState()]);
  const changed: string[] = [];
  for (const c of cases) {
    if (c.status === "New" || c.status === "Closed") continue;
    const before = c.events.length;
    const had = new Set(applying(c.skillResults).map((a) => a.id));
    const tb = createToolbox(c, deps, skillState);
    tb.checkAll();
    if (c.events.length === before) continue;
    if (c.queue.length > 0) {
      const fresh = applying(c.skillResults).filter((a) => !had.has(a.id));
      if (fresh.length) {
        tb.noteForCaseworker(
          `A newly enabled skill also applies to this case, after it was sent: ${fresh.map((a) => a.title).join("; ")}. ` +
          "It has not been sent. Follow up with the resident before acting on it.",
        );
      }
    } else {
      if (c.awaiting === "caseworker") { c.awaiting = "nothing"; c.status = "Assessing"; c.outcomeLabel = null; }
      const asked = pendingFact(c);
      const out = decide(c, tb, c.lang);
      // If the question already on the resident's screen is still the right one, don't ask it twice.
      if (!(asked && out.askFact === asked)) speak(c, out, c.lang, deps.now());
    }
    await deps.store.saveCase(c);
    changed.push(c.id);
  }
  return changed;
}
