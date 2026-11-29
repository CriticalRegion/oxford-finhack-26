// Self-help signposts: the resident acts today, nothing is queued for the council.
import { describe, expect, it } from "vitest";
import { DEFAULT_SKILL_STATE, seedCases } from "@contracts/fixtures";
import type { Fact, FactKey, Facts, SkillContext } from "@contracts/types";
import { broadbandSocialTariff } from "./broadband-social-tariff";
import { debtAdvice } from "./debt-advice";
import { skillInfo, skills } from "./index";

const oxford = seedCases()[0];
const ctx: SkillContext = { caseId: oxford.id, signal: oxford.signal };
const facts = (f: Partial<Record<FactKey, Fact["value"]>>, quoteEn?: string): Facts =>
  Object.fromEntries(Object.entries(f).map(([key, value]) =>
    [key, { key, value, quoteEn, status: "proposed", source: "resident" }])) as Facts;

describe("debt-advice", () => {
  it("applies as self-help when the resident has said they have other debts", () => {
    const r = debtAdvice.check(facts({ other_debts: true }, "I owe on two credit cards as well."), ctx);
    expect(r).toMatchObject({ status: "applies", action: {
      id: "case-ctr-001:debt-advice", kind: "self_help", sourceUrl: "https://www.gov.uk/debt-advice", version: "v1" } });
    if (r.status === "applies") expect(r.action.body).toContain("I owe on two credit cards as well.");
  });
  it.each([["not mentioned", {}], ["no other debts", { other_debts: false }], ["unsure", { other_debts: "unsure" }]])(
    "never asks a question or goes to a caseworker when other debts are %s", (_n, f) => {
      expect(debtAdvice.check(facts(f), ctx).status).toBe("does_not_apply");
    });
});

describe("broadband-social-tariff", () => {
  it("applies as self-help on Universal Credit", () => {
    expect(broadbandSocialTariff.check(facts({ on_universal_credit: true }), ctx))
      .toMatchObject({ status: "applies", action: { kind: "self_help", sourceUrl: broadbandSocialTariff.sourceUrl } });
  });
  it("asks for Universal Credit when missing", () => {
    expect(broadbandSocialTariff.check({}, ctx)).toMatchObject({ status: "needs_fact", fact: "on_universal_credit" });
  });
  it("does not apply when not on Universal Credit", () => {
    expect(broadbandSocialTariff.check(facts({ on_universal_credit: false }), ctx).status).toBe("does_not_apply");
  });
});

describe("signposts", () => {
  it("promise no outcome, mention no credit product, and say nothing goes to the council", () => {
    for (const r of [debtAdvice.check(facts({ other_debts: true }), ctx), broadbandSocialTariff.check(facts({ on_universal_credit: true }), ctx)]) {
      expect(JSON.stringify(r)).not.toMatch(/eligible|approved|loan|you will get/i);
      if (r.status === "applies") expect(r.action.body).toContain("Nothing about this is sent to the council.");
    }
  });
  it("are registered and switched on, now that the agent keeps self_help out of consent and the queue", () => {
    for (const s of [debtAdvice, broadbandSocialTariff]) {
      expect(skills).toContain(s);
      expect(skillInfo(DEFAULT_SKILL_STATE).find((i) => i.id === s.id)).toMatchObject({ enabled: true });
    }
  });
});

describe("every self-help step", () => {
  // other_debts and on_universal_credit together make both signposts apply.
  const both = facts({ other_debts: true, on_universal_credit: true });
  it.each([debtAdvice, broadbandSocialTariff])("$id names its provider and gives the official link in the text", (skill) => {
    const r = skill.check(both, ctx);
    expect(r.status).toBe("applies");
    if (r.status !== "applies") return;
    expect(r.action.kind).toBe("self_help");
    expect(r.action.sourceUrl).toMatch(/^https:\/\/(www\.gov\.uk|www\.ofcom\.org\.uk)\//);
    expect(r.action.body).toContain(r.action.sourceUrl!);
    expect(r.action.body).toMatch(/GOV\.UK|Ofcom/);
    expect(r.action.body).toContain("Nothing about this is sent to the council.");
    expect(JSON.stringify(r)).not.toMatch(/eligible|approved|loan|credit card offer/i);
  });
});
