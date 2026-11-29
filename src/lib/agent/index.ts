// Owner: t2-agent. One agent turn (MASTER_PROMPT.md s8).
import type { Case, TurnRequest, TurnResponse } from "@contracts/types";
import { addEvent, addMessage, AgentError, defaultDeps, pendingFact, type AgentDeps } from "./state";
import { liveAvailable, liveTurn, LiveTurnError } from "./live";
import { noteCouncilGap, scriptedTurn, settle, speak, type TurnOutput } from "./scripted";
import { createToolbox } from "./toolbox";

export { AgentError, defaultDeps, type AgentDeps } from "./state";
export { approveQueueItem, declineConsent, reassessOpenCases, recordConsent, submitToQueue } from "./actions";

// One turn at a time per case in this process. The store adds its own guard for multi-instance hosting.
const running = new Set<string>();

export async function runTurn(req: TurnRequest, deps: AgentDeps = defaultDeps()): Promise<TurnResponse> {
  let c = await deps.store.getCase(req.caseId);
  if (!c) throw new AgentError(404, `No case ${req.caseId}.`);
  if (running.has(c.id)) throw new AgentError(409, "The agent is still working on the last message for this case.");
  running.add(c.id);
  const original: Case = structuredClone(c);
  try {
    const skillState = await deps.store.getSkillState();
    const at = deps.now();
    const pending = pendingFact(c);

    c.lang = req.lang;
    if (c.status === "New") addEvent(c, "agent_engaged", "agent", {}, at);
    if (c.queue.length === 0) {
      // A new message reopens a case that was waiting on a person, e.g. after a new skill is enabled.
      c.status = "Assessing";
      if (c.awaiting === "caseworker") { c.awaiting = "nothing"; c.outcomeLabel = null; }
    }
    const english = req.lang === "en" ? req.message : "";
    addMessage(c, "resident", req.lang, req.message, english, at);
    addEvent(c, "resident_said", "resident", { text: req.message, textEn: english || null, lang: req.lang }, at);
    // Saved now so the console shows the message while the agent works.
    await deps.store.saveCase(c);

    const snapshot: Case = structuredClone(c);
    let mode: "live" | "scripted" = "scripted";
    let out: TurnOutput;
    let tb = createToolbox(c, deps, skillState);
    let councilGap = noteCouncilGap(c, tb);
    if (!req.scripted && liveAvailable()) {
      try {
        out = await liveTurn(c, tb, req.lang, councilGap);
        mode = "live";
        settle(c, tb);
      } catch (e) {
        // The live call failed or timed out: redo the turn deterministically, and say so on screen.
        console.error("[agent] live turn failed, falling back to scripted mode:", e instanceof Error ? e.message : e);
        c = snapshot;
        tb = createToolbox(c, deps, skillState);
        councilGap = noteCouncilGap(c, tb);
        out = scriptedTurn(c, tb, req.message, req.lang, pending, councilGap);
        out.trace = e instanceof LiveTurnError ? e.trace : [{ step: "live", ms: 0, note: `failed: ${e instanceof Error ? e.message : e}` }];
      }
    } else {
      out = scriptedTurn(c, tb, req.message, req.lang, pending, councilGap);
    }

    const done = deps.now();
    if (out.residentEn) {
      const said = c.messages.at(-1)!;
      said.textEn = out.residentEn;
      const ev = c.events.findLast((e) => e.type === "resident_said");
      if (ev) ev.data.textEn = out.residentEn;
    }
    speak(c, out, req.lang, done);
    c.agentMode = mode;
    await deps.store.saveCase(c);

    return {
      reply: out.reply,
      facts: Object.values(c.facts).flatMap((f) => (f ? [f] : [])),
      skillResults: Object.entries(c.skillResults).map(([skillId, result]) => ({ skillId, result })),
      drafts: c.drafts,
      awaiting: c.awaiting,
      mode,
      ...(out.trace ? { trace: out.trace } : {}),
    };
  } catch (e) {
    // The turn failed after the resident's message was stored: put the case back, so a retry
    // doesn't record the same words twice.
    if (!(e instanceof AgentError)) await deps.store.saveCase(original).catch(() => undefined);
    throw e;
  } finally {
    running.delete(req.caseId);
  }
}
