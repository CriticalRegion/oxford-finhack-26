// Every simulation household must reach an ending through the real agent and the real skills.
import { beforeEach, describe, expect, it } from "vitest";
import { SIMULATION_CASE_IDS, seedCases } from "@contracts/fixtures";
import { declineConsent, recordConsent, runTurn, submitToQueue } from "@/lib/agent";
import { getStore } from "@/lib/store";
import { SIMULATION_PERSONAS } from "./personas";
import { playCase, type SimApi } from "./play";

const api: SimApi = {
  getCase: async (id) => (await getStore().getCase(id))!,
  turn: (caseId, message, lang) => runTurn({ caseId, message, lang, scripted: true }),
  consent: (id, body) => ("decline" in body ? declineConsent(id) : recordConsent(id, body.draftIds)),
  queue: (id) => submitToQueue(id),
  pause: async () => undefined,
};

beforeEach(async () => {
  process.env.AGENT_MODE = "scripted";
  await getStore().reset();
});

describe("simulation households", () => {
  it("are seeded after the demo cases, all New, each on its own footprint", () => {
    const cases = seedCases();
    const sims = cases.slice(-SIMULATION_CASE_IDS.length);
    expect(sims.map((c) => c.id)).toEqual(SIMULATION_CASE_IDS);
    expect(cases[0].id).toBe("case-ctr-001");
    expect(cases.slice(0, -sims.length).some((c) => c.id.startsWith("case-sim-"))).toBe(false);
    expect(sims.every((c) => c.status === "New" && c.site?.tag === "Household case")).toBe(true);
    expect(new Set(sims.map((c) => `${c.site!.lng},${c.site!.lat}`)).size).toBe(sims.length);
  });

  it.each(SIMULATION_CASE_IDS)("%s reaches an ending", async (id) => {
    const outcome = await playCase(id, SIMULATION_PERSONAS[id], api);
    const c = (await getStore().getCase(id))!;
    expect(["sent", "declined", "with_caseworker", "own_plan"]).toContain(outcome);
    if (outcome === "sent") {
      expect(c.status).toBe("Needs review");
      expect(c.queue.length).toBeGreaterThan(0);
    }
    // FAKE lines only ever go through scripted mode in tests.
    expect(c.agentMode).toBe("scripted");
  });

  it("gives every household a next instalment date, some within three days of the demo day", () => {
    const households = seedCases().filter((c) => c.subject === "household");
    expect(households.every((c) => /^2026-12-\d\d$/.test(c.nextInstalmentDue ?? ""))).toBe(true);
    expect(households.filter((c) => c.nextInstalmentDue === "2026-12-02").length).toBeGreaterThanOrEqual(4);
    expect(seedCases().find((c) => c.subject === "business")?.nextInstalmentDue).toBeUndefined();
  });

  it("gives every household its own reason for being flagged", () => {
    const sims = seedCases().slice(-SIMULATION_CASE_IDS.length);
    expect(new Set(sims.map((c) => c.signal.note)).size).toBe(sims.length);
  });

  it.each([[6, "ar"], [8, "es"], [10, "es"], [11, "ar"]] as const)("household %i speaks %s and is read into English", async (index, lang) => {
    const id = SIMULATION_CASE_IDS[index];
    expect(SIMULATION_PERSONAS[id].lang).toBe(lang);
    await playCase(id, SIMULATION_PERSONAS[id], api);
    const c = (await getStore().getCase(id))!;
    const said = c.messages.filter((m) => m.from === "resident");
    expect(said.every((m) => m.lang === lang && m.text !== m.textEn && /^[\x20-\x7e]+$/.test(m.textEn))).toBe(true);
    // The agent's facts quote the resident in their own language, with the English beside it.
    expect(Object.values(c.facts).some((f) => f?.quote && f.quoteEn && f.quote !== f.quoteEn)).toBe(true);
  });

  it.each([3, 9, 10])("household %i mentions other debts in passing, and the agent records it with their words", async (index) => {
    const id = SIMULATION_CASE_IDS[index];
    await playCase(id, SIMULATION_PERSONAS[id], api);
    const c = (await getStore().getCase(id))!;
    expect(c.facts.other_debts).toMatchObject({ value: true });
    expect(c.facts.other_debts?.quote).toBeTruthy();
  });

  it("stops when the demo is reset under it, and posts nothing onto the fresh case", async () => {
    const id = SIMULATION_CASE_IDS[0];
    let turns = 0;
    const resetAfterFirstTurn: SimApi = {
      ...api,
      turn: async (caseId, message, lang) => {
        const reply = await api.turn(caseId, message, lang);
        if (++turns === 1) await getStore().reset();
        return reply;
      },
    };
    expect(await playCase(id, SIMULATION_PERSONAS[id], resetAfterFirstTurn)).toBe("skipped");
    const c = (await getStore().getCase(id))!;
    expect(turns).toBe(1);
    expect(c.status).toBe("New");
    expect(c.messages).toHaveLength(0);
  });

  it("leaves a case alone once anyone has spoken on it", async () => {
    const id = SIMULATION_CASE_IDS[0];
    await runTurn({ caseId: id, message: "Hello.", lang: "en" });
    expect(await playCase(id, SIMULATION_PERSONAS[id], api)).toBe("skipped");
  });
});
