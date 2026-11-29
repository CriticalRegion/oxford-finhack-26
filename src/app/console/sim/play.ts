// Plays one simulation household through the same routes a real resident's phone uses.
// The caller supplies the transport, so the browser and the tests share this loop.
import type { Case, FactKey, Lang, TurnResponse } from "@contracts/types";
import { FALLBACK_ANSWERS, UNSURE, type Persona } from "./personas";

export interface SimApi {
  getCase(id: string): Promise<Case>;
  turn(id: string, message: string, lang: Lang): Promise<TurnResponse>;
  consent(id: string, body: { draftIds: string[] } | { decline: true }): Promise<unknown>;
  queue(id: string): Promise<unknown>;
  pause(): Promise<void>;   // rejects when the simulation is stopped
}

const MAX_TURNS = 8;

export type SimOutcome = "skipped" | "sent" | "declined" | "with_caseworker" | "own_plan" | "open";

// True while the case still holds the conversation this run started. A demo reset puts the case back
// to New with nothing said; the run must then stop, not post its next line onto the fresh case.
const ours = (c: Case, persona: Persona) =>
  c.events.find((e) => e.type === "resident_said")?.data.text === persona.opening;

export async function playCase(id: string, persona: Persona, api: SimApi): Promise<SimOutcome> {
  const lang = persona.lang ?? "en";
  let c = await api.getCase(id);
  if (c.status !== "New") return "skipped";   // someone is already talking on this case: leave it alone
  await api.turn(id, persona.opening, lang);
  for (let i = 0; i < MAX_TURNS; i++) {
    await api.pause();
    c = await api.getCase(id);                // read after the pause, so a reset in between is seen
    if (!ours(c, persona)) return "skipped";
    if (c.awaiting === "resident_consent") {
      if (persona.declines) { await api.consent(id, { decline: true }); return "declined"; }
      await api.consent(id, { draftIds: c.drafts.map((d) => d.id) });
      await api.pause();
      if (!ours(await api.getCase(id), persona)) return "skipped";
      await api.queue(id);
      return "sent";
    }
    if (c.awaiting === "caseworker") return "with_caseworker";
    // The agent has nothing more to ask and nothing for the council: the conversation ended on the
    // resident's own plan (steps they take themselves).
    if (c.awaiting !== "resident_answer") return "own_plan";
    const asked = c.events.findLast((e) => e.type === "question_asked")?.data.fact as FactKey | undefined;
    await api.turn(id, (asked && (persona.answers[asked] ?? FALLBACK_ANSWERS[asked])) || UNSURE, lang);
  }
  return "open";
}
