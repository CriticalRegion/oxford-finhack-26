// Tests for the refusals the server must hold whatever the model asks for, and for scripted mode.
import { beforeEach, describe, expect, it } from "vitest";
import type { Lang } from "@contracts/types";
import { cambridgeCase, CASE_IDS, SCRIPTED_LINES } from "@contracts/fixtures";
import { getStore } from "@/lib/store";
import { skills } from "@/lib/skills";
import { AgentError, defaultDeps, reassessOpenCases, recordConsent, runTurn, submitToQueue, approveQueueItem } from "./index";
import { createToolbox } from "./toolbox";
import { liveTurn, type CallResult, type Driver, type ModelCall } from "./live";
import { addMessage } from "./state";

const OX = CASE_IDS.oxfordHousehold;
const CAM = CASE_IDS.cambridgeHousehold;

async function play(caseId: string, lang: Lang) {
  let last;
  for (const message of SCRIPTED_LINES[caseId][lang]) last = await runTurn({ caseId, message, lang });
  return last!;
}
async function toolbox(caseId: string) {
  const deps = defaultDeps();
  const c = (await deps.store.getCase(caseId))!;
  return { c, tb: createToolbox(c, deps, await deps.store.getSkillState()) };
}

beforeEach(async () => {
  process.env.AGENT_MODE = "scripted";
  await getStore().reset();
  await getStore().saveCase(cambridgeCase());   // not seeded: Cambridge is out of the demo
});

describe("scripted turn, Oxford household", () => {
  it.each(["en", "es", "ar"] as Lang[])("finds three routes of help from Amina's lines in %s", async (lang) => {
    const first = await runTurn({ caseId: OX, message: SCRIPTED_LINES[OX][lang][0], lang });
    expect(first.mode).toBe("scripted");
    expect(first.awaiting).toBe("resident_answer");
    const facts = Object.fromEntries(first.facts.map((f) => [f.key, f.value]));
    expect(facts).toMatchObject({ on_universal_credit: true, income_dropped: true, adults_in_home: 1 });

    const last = await play(OX, lang);
    expect(last.awaiting).toBe("resident_consent");
    expect(last.drafts.map((d) => d.skillId).sort()).toEqual(["ctr-oxford", "payment-arrangement", "single-person-discount"]);

    const c = (await getStore().getCase(OX))!;
    expect(c.status).toBe("Awaiting response");
    expect(c.agentMode).toBe("scripted");
    expect(c.messages.filter((m) => m.from === "resident").every((m) => m.textEn.length > 0)).toBe(true);
    expect(c.events.map((e) => e.type)).toContain("consent_requested");
    // Every resident fact carries the person's own words.
    for (const f of Object.values(c.facts)) if (f!.source === "resident") expect(f!.quote).toBeTruthy();
  });

  it("asks only for facts a skill is waiting on, one at a time", async () => {
    await runTurn({ caseId: OX, message: SCRIPTED_LINES[OX].en[0], lang: "en" });
    const c = (await getStore().getCase(OX))!;
    const asked = c.events.filter((e) => e.type === "question_asked");
    expect(asked).toHaveLength(1);
    expect(asked[0].data.fact).toBe("liable_for_bill");
  });
});

describe("consent and the queue", () => {
  it("refuses to send anything without consent", async () => {
    await play(OX, "en");
    await expect(submitToQueue(OX)).rejects.toMatchObject({ status: 409 });
    const { c, tb } = await toolbox(OX);
    expect(tb.submitForReview().ok).toBe(false);
    expect(c.queue).toHaveLength(0);
  });

  it("writes the consented drafts once, and repeating it is safe", async () => {
    const turn = await play(OX, "en");
    const ids = turn.drafts.map((d) => d.id);
    await expect(recordConsent(OX, ["not-a-draft"])).rejects.toBeInstanceOf(AgentError);
    await recordConsent(OX, ids);
    const first = await submitToQueue(OX);
    const again = await submitToQueue(OX);
    expect(first.queue).toHaveLength(3);
    expect(again.queue).toHaveLength(3);
    expect(again.status).toBe("Needs review");
    expect(again.outcomeLabel).toBe("Referral received");
    expect(again.events.filter((e) => e.type === "submitted_for_review")).toHaveLength(1);
    expect(Object.values(again.facts).every((f) => f!.status === "confirmed")).toBe(true);
  });

  it("records the caseworker's review only when every item is approved", async () => {
    const turn = await play(OX, "en");
    await recordConsent(OX, turn.drafts.map((d) => d.id));
    const queued = await submitToQueue(OX);
    const [a, b, c3] = queued.queue.map((q) => q.id);
    expect((await approveQueueItem(a)).status).toBe("Needs review");
    await approveQueueItem(b);
    const done = await approveQueueItem(c3);
    expect(done.status).toBe("Action recorded");
    expect(done.outcomeLabel).toBe("Referral received · reviewed by caseworker");
  });

  it("drops drafts and consent when the resident corrects a fact", async () => {
    const turn = await play(OX, "en");
    await recordConsent(OX, turn.drafts.map((d) => d.id));
    const after = await runTurn({ caseId: OX, message: "Actually the bill is not in my name.", lang: "en" });
    const c = (await getStore().getCase(OX))!;
    expect(c.consent).toBeNull();
    expect(after.drafts.some((d) => d.skillId === "ctr-oxford")).toBe(false);
    await expect(submitToQueue(OX)).rejects.toMatchObject({ status: 409 });
  });
});

describe("tool refusals", () => {
  it("rejects facts with an unknown key, a wrong type, or words the resident never said", async () => {
    await runTurn({ caseId: OX, message: "I started Universal Credit last month.", lang: "en" });
    const { c, tb } = await toolbox(OX);
    const out = tb.proposeFacts([
      { key: "council", value: "demo-cambridge", quote: "I started Universal Credit last month." },
      { key: "favourite_colour", value: "red", quote: "I started Universal Credit last month." },
      { key: "adults_in_home", value: "lots", quote: "I started Universal Credit last month." },
      { key: "liable_for_bill", value: true, quote: "The bill is definitely in my name." },
    ]);
    expect(out.ok).toBe(true);
    expect((out as unknown as { accepted: string[] }).accepted).toEqual([]);
    expect((out as unknown as { rejected: unknown[] }).rejected).toHaveLength(4);
    expect(c.facts.council?.value).toBe("demo-oxford");
    expect(c.facts.liable_for_bill).toBeUndefined();
  });

  it("only drafts a skill that applies, and only the skill's own wording", async () => {
    await runTurn({ caseId: OX, message: "I started Universal Credit last month.", lang: "en" });
    const { c, tb } = await toolbox(OX);
    expect(tb.draftAction("ctr-oxford").ok).toBe(false);          // still waiting on facts
    expect(tb.draftAction("ctr-cambridge").ok).toBe(false);       // not enabled, wrong council
    expect(tb.draftAction("payment-arrangement").ok).toBe(true);
    const skill = skills.find((s) => s.id === "payment-arrangement")!;
    const expected = skill.check(c.facts, { caseId: c.id, signal: c.signal });
    expect(expected.status).toBe("applies");
    expect(c.drafts).toEqual([expected.status === "applies" ? expected.action : null]);
  });
});

describe("a council whose own rules are not a skill yet", () => {
  it.each(["en", "es", "ar"] as Lang[])("logs the gap once, keeps helping with general skills (%s)", async (lang) => {
    const first = await runTurn({ caseId: CAM, message: SCRIPTED_LINES[CAM][lang][0], lang });
    expect(first.awaiting).toBe("resident_answer");
    let c = (await getStore().getCase(CAM))!;
    expect(c.events.filter((e) => e.type === "skill_gap_logged")).toHaveLength(1);
    // The facts are captured, ready for when the council's skill is enabled.
    expect(c.facts.uc_weeks_since_claim?.value).toBe(8);
    expect(c.facts.heard_from_council?.value).toBe(false);
    expect(Object.keys(c.skillResults).sort()).toEqual(["broadband-social-tariff", "debt-advice", "payment-arrangement", "pension-credit-check", "single-person-discount"]);

    const last = await play(CAM, lang);
    c = (await getStore().getCase(CAM))!;
    expect(c.events.filter((e) => e.type === "skill_gap_logged")).toHaveLength(1);
    expect(c.facts.adults_in_home?.value).toBe(2);
    expect(c.facts.age_band?.value).toBe("working_age");
    expect(last.awaiting).toBe("resident_consent");
    expect(last.drafts.map((d) => d.skillId)).toEqual(["payment-arrangement"]);
  });
});

describe("a case no skill covers at all", () => {
  it("logs a skill gap and hands the case to a person", async () => {
    const turn = await runTurn({ caseId: CASE_IDS.cafe, message: "We can't make payroll next week.", lang: "en" });
    expect(turn.awaiting).toBe("caseworker");
    expect(turn.drafts).toHaveLength(0);
    const c = (await getStore().getCase(CASE_IDS.cafe))!;
    expect(c.status).toBe("Needs review");
    expect(c.events.map((e) => e.type)).toEqual(expect.arrayContaining(["skill_gap_logged", "handed_to_human"]));
  });
});

describe("enabling a council's skill part-way through a case", () => {
  const enable = () => getStore().setSkillState("ctr-cambridge", { enabled: true, reviewedBy: "test reviewer" });

  it("adds the new item to what the resident is asked to agree to", async () => {
    const before = await play(CAM, "en");
    expect(before.drafts.map((d) => d.skillId)).toEqual(["payment-arrangement"]);
    await recordConsent(CAM, before.drafts.map((d) => d.id));
    const asked = (await getStore().getCase(CAM))!.events.filter((e) => e.type === "consent_requested").length;

    await enable();
    expect(await reassessOpenCases()).toEqual([CAM]);
    const c = (await getStore().getCase(CAM))!;
    expect(c.awaiting).toBe("resident_consent");
    expect(c.drafts.map((d) => d.skillId).sort()).toEqual(["ctr-cambridge", "payment-arrangement"]);
    // The earlier consent covered a shorter list, so it no longer stands.
    expect(c.consent).toBeNull();
    expect(c.events.filter((e) => e.type === "consent_requested")).toHaveLength(asked + 1);
    expect(c.messages.at(-1)).toMatchObject({ from: "agent" });
    await expect(submitToQueue(CAM)).rejects.toMatchObject({ status: 409 });
  });

  it("asks for the fact the new skill needs, without repeating a question already on screen", async () => {
    await runTurn({ caseId: CAM, message: SCRIPTED_LINES[CAM].en[0], lang: "en" });   // asks about the bill
    await enable();
    await reassessOpenCases();
    let c = (await getStore().getCase(CAM))!;
    expect(c.skillResults["ctr-cambridge"]).toMatchObject({ status: "needs_fact", fact: "age_band" });
    // With more than one skill now waiting on age, the agent may move on to that question, but it never asks the same one twice.
    const asked = c.events.filter((e) => e.type === "question_asked").map((e) => e.data.fact);
    expect(new Set(asked).size).toBe(asked.length);

    for (const message of SCRIPTED_LINES[CAM].en.slice(1)) await runTurn({ caseId: CAM, message, lang: "en" });
    c = (await getStore().getCase(CAM))!;
    expect(c.awaiting).toBe("resident_consent");
    expect(c.drafts.map((d) => d.skillId).sort()).toEqual(["ctr-cambridge", "payment-arrangement"]);
  });

  it("leaves a case that was already sent alone, with a note for the caseworker", async () => {
    const turn = await play(CAM, "en");
    await recordConsent(CAM, turn.drafts.map((d) => d.id));
    await submitToQueue(CAM);
    await enable();
    await reassessOpenCases();
    const c = (await getStore().getCase(CAM))!;
    expect(c.queue.map((q) => q.draft.skillId)).toEqual(["payment-arrangement"]);
    expect(c.events.at(-1)).toMatchObject({ type: "note_added" });
  });
});

describe("live turn (the model is replaced by a scripted driver)", () => {
  // Plays back fixed tool calls, and records what the loop asked for and told the model.
  function fakeDriver(steps: ModelCall[][]) {
    const seen: { allowed: string[]; results: CallResult[] }[] = [];
    const driver: Driver = {
      async next(results, allowed) {
        seen.push({ allowed, results });
        const calls = steps.shift();
        if (!calls) throw new Error("the model call timed out");
        return calls;
      },
    };
    return { driver, seen };
  }
  const call = (name: string, args: Record<string, unknown>): ModelCall => ({ id: `call-${name}`, name, args });
  const said = "I missed it because my hours were cut and I started Universal Credit last month. My husband moved out in September.";
  async function open(message: string) {
    const { c, tb } = await toolbox(OX);
    addMessage(c, "resident", "en", message, message, new Date().toISOString());
    return { c, tb };
  }

  it("understands first, then speaks, and asks for the fact the server names", async () => {
    const { c, tb } = await open(said);
    const { driver, seen } = fakeDriver([
      [call("propose_facts", { facts: [
        { key: "on_universal_credit", value: "true", quote: "I started Universal Credit last month", quote_en: "I started Universal Credit last month" },
        { key: "adults_in_home", value: "1", quote: "My husband moved out in September", quote_en: "My husband moved out in September" },
      ] })],
      [call("respond", { text: "Thanks. Is the bill in your name?", text_en: "Thanks. Is the bill in your name?", resident_message_en: said, asks_fact: "age_band" })],
    ]);
    const out = await liveTurn(c, tb, "en", false, driver);
    expect(seen[0].allowed).toEqual(["propose_facts"]);
    expect(seen[1].allowed).toContain("respond");
    // The model was told what the case needs next, and its own label for the question is overruled.
    expect(seen[1].results[0].outcome).toMatchObject({ ok: true, next_step: "ask_resident", fact: "liable_for_bill" });
    // The model's label names a fact no skill is waiting on, so nothing is recorded as asked.
    expect(out).toMatchObject({ reply: "Thanks. Is the bill in your name?", askFact: "age_band" });
    expect(c.facts.adults_in_home?.value).toBe(1);
    expect(c.skillResults["single-person-discount"].status).toBe("needs_fact");   // still needs liable_for_bill
  });

  it("accepts an empty list of facts and still checks the skills", async () => {
    const { c, tb } = await open("Hello?");
    const { driver } = fakeDriver([
      [call("propose_facts", { facts: [], resident_message_en: "Hello?" })],
      [call("respond", { text: "Hello. What happened with the payment?", text_en: "Hello. What happened with the payment?", asks_fact: "none" })],
    ]);
    const out = await liveTurn(c, tb, "en", false, driver);
    expect(out.askFact).toBeNull();          // an open question asks for no single fact
    expect(out.residentEn).toBe("Hello?");
    expect(Object.keys(c.skillResults)).toContain("payment-arrangement");
  });

  it("keeps what was understood and uses the templated reply when the model is slow to speak", async () => {
    const { c, tb } = await open(said);
    const { driver } = fakeDriver([
      [call("propose_facts", { facts: [
        { key: "income_dropped", value: "true", quote: "my hours were cut", quote_en: "my hours were cut" },
      ] })],
    ]);
    const out = await liveTurn(c, tb, "en", false, driver);
    expect(c.facts.income_dropped?.value).toBe(true);
    expect(out.reply).toBe("Is the council tax bill in your name, or in the name of a partner you live with?");
    expect(out.askFact).toBe("liable_for_bill");
  });

  it("fails the turn when it cannot understand the message, so index.ts can fall back", async () => {
    const { c, tb } = await open(said);
    await expect(liveTurn(c, tb, "en", false, fakeDriver([]).driver)).rejects.toThrow();
  });

  it("runs scripted when the request asks for it, whatever keys are set", async () => {
    process.env.AGENT_MODE = "";
    process.env.GEMINI_API_KEY = "test-key-never-used";
    try {
      const turn = await runTurn({ caseId: OX, message: said, lang: "en", scripted: true });
      expect(turn.mode).toBe("scripted");
    } finally {
      delete process.env.GEMINI_API_KEY;
      process.env.AGENT_MODE = "scripted";
    }
  });
});

describe("someone who is not the bill payer", () => {
  it("scripted: a child is not screened; the case goes to a caseworker", async () => {
    await runTurn({ caseId: OX, message: "hi", lang: "en" });
    const turn = await runTurn({ caseId: OX, message: "im 5", lang: "en" });
    const c = (await getStore().getCase(OX))!;
    expect(c.facts.age_band).toBeUndefined();
    expect(turn.awaiting).toBe("caseworker");
    expect(turn.drafts).toHaveLength(0);
    expect(c.events.map((e) => e.type)).toEqual(expect.arrayContaining(["note_added", "handed_to_human"]));
  });

  it("never asks a non-payer to agree to anything", async () => {
    await play(OX, "en");
    const after = await runTurn({ caseId: OX, message: "Actually the bill is not in my name.", lang: "en" });
    expect(after.awaiting).toBe("caseworker");
    const { tb } = await toolbox(OX);
    expect(tb.requestConsent().ok).toBe(false);
  });

  it("live: the model can note who replied and hand off, and no question is recorded", async () => {
    const { c, tb } = await toolbox(OX);
    addMessage(c, "resident", "en", "no im a child", "no im a child", new Date().toISOString());
    const steps: ModelCall[][] = [
      [{ id: "1", name: "propose_facts", args: { facts: [{ key: "liable_for_bill", value: "false", quote: "no im a child", quote_en: "no I'm a child" }], resident_message_en: "No, I'm a child." } }],
      [
        { id: "2", name: "note_for_caseworker", args: { text: "A child replied, not the bill payer." } },
        { id: "3", name: "handoff_to_human", args: { reason: "A child replied." } },
        { id: "4", name: "respond", args: { text: "Thanks for telling me. I'll ask someone to contact a grown-up at home.", text_en: "Thanks for telling me. I'll ask someone to contact a grown-up at home.", asks_fact: "none" } },
      ],
    ];
    const seen: string[] = [];
    const driver: Driver = { async next(results) { for (const r of results) seen.push(String((r.outcome as Record<string, unknown>).next_step ?? "")); return steps.shift() ?? []; } };
    const out = await liveTurn(c, tb, "en", false, driver);
    expect(seen).toContain("not_the_bill_payer");
    expect(out.askFact).toBeNull();
    expect(c.awaiting).toBe("caseworker");
    expect(c.drafts).toHaveLength(0);
  });
});

describe("a routine live turn", () => {
  it("is one model call: the model's acknowledgement, then the standard question", async () => {
    const { c, tb } = await toolbox(OX);
    const said = "My hours were cut.";
    addMessage(c, "resident", "en", said, said, new Date().toISOString());
    let calls = 0;
    const driver: Driver = {
      async next() {
        calls++;
        return [{ id: "1", name: "propose_facts", args: {
          facts: [{ key: "income_dropped", value: "true", quote: "My hours were cut", quote_en: "My hours were cut" }],
          resident_message_en: said, acknowledgement: "I'm sorry to hear that.", acknowledgement_en: "I'm sorry to hear that.", needs_judgment: "no",
          other_needs: "Cannot pay rent either",
        } }];
      },
    };
    const out = await liveTurn(c, tb, "en", false, driver);
    expect(calls).toBe(1);
    expect(c.events.at(-1)).toMatchObject({ type: "skill_gap_logged", data: { need: "Cannot pay rent either" } });
    expect(out.reply).toBe("I'm sorry to hear that. Is the council tax bill in your name, or in the name of a partner you live with?");
    expect(out.askFact).toBe("liable_for_bill");
  });
});

describe("steps the resident does themselves", () => {
  const enable = (id: string) => getStore().setSkillState(id, { enabled: true, reviewedBy: "test reviewer" });

  it("are found, but never drafted, consented or queued", async () => {
    await enable("broadband-social-tariff");
    const turn = await play(OX, "en");
    const c = (await getStore().getCase(OX))!;
    expect(c.skillResults["broadband-social-tariff"]).toMatchObject({ status: "applies", action: { kind: "self_help" } });
    expect(turn.drafts.map((d) => d.skillId).sort()).toEqual(["ctr-oxford", "payment-arrangement", "single-person-discount"]);
    expect(c.messages.at(-1)!.textEn).toContain("something you can do yourself today");
    const { tb } = await toolbox(OX);
    expect(tb.draftAction("broadband-social-tariff").ok).toBe(false);
    await recordConsent(OX, turn.drafts.map((d) => d.id));
    const sent = await submitToQueue(OX);
    expect(sent.queue.map((q) => q.draft.kind)).not.toContain("self_help");
    expect(sent.queue).toHaveLength(3);
  });

  it("refuses consent for a self-help step even if a client names it", async () => {
    await enable("broadband-social-tariff");
    await play(OX, "en");
    await expect(recordConsent(OX, [`${OX}:broadband-social-tariff`])).rejects.toBeInstanceOf(AgentError);
  });
});
