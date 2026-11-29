// Known answers for the Pension Credit check, read against GOV.UK (pensionCreditCheck.sourceUrl).
import { describe, expect, it } from "vitest";
import { DEFAULT_SKILL_STATE, seedCases } from "@contracts/fixtures";
import type { Fact, FactKey, Facts, SkillContext } from "@contracts/types";
import { pensionCreditCheck } from "./pension-credit-check";
import { skillInfo, skills } from "./index";

const [oxford] = seedCases();
const ctx: SkillContext = { caseId: oxford.id, signal: oxford.signal };
const facts = (f: Partial<Record<FactKey, Fact["value"]>>): Facts =>
  Object.fromEntries(Object.entries(f).map(([key, value]) =>
    [key, { key, value, status: "proposed", source: "resident" }])) as Facts;

describe("pension-credit-check", () => {
  it("applies over State Pension age: a referral with the GOV.UK source", () => {
    const r = pensionCreditCheck.check(facts({ age_band: "pension_age" }), ctx);
    expect(r).toMatchObject({ status: "applies", action: {
      id: "case-ctr-001:pension-credit-check", kind: "referral", title: "Pension Credit check", version: "v1",
      sourceUrl: "https://www.gov.uk/pension-credit" } });
    if (r.status !== "applies") return;
    expect(r.action.body).toContain("Their income has not been assessed here");
    expect(r.action.body).toContain("The Department for Work and Pensions decides");
  });
  it("asks for age when it is missing", () => {
    expect(pensionCreditCheck.check({}, ctx)).toMatchObject({ status: "needs_fact", fact: "age_band" });
  });
  it("does not apply to a working-age resident", () => {
    expect(pensionCreditCheck.check(facts({ age_band: "working_age" }), ctx).status).toBe("does_not_apply");
  });
  it("needs review when age is unsure (66 or 67)", () => {
    expect(pensionCreditCheck.check(facts({ age_band: "unsure" }), ctx).status).toBe("needs_review");
  });
  it("never uses the words eligible, approved, qualify or entitled", () => {
    for (const age of ["pension_age", "working_age", "unsure"])
      expect(JSON.stringify(pensionCreditCheck.check(facts({ age_band: age }), ctx))).not.toMatch(/eligible|approved|qualif|entitled/i);
  });
  it("is registered and enabled for every council", () => {
    expect(skills).toContain(pensionCreditCheck);
    expect(skillInfo(DEFAULT_SKILL_STATE).find((s) => s.id === "pension-credit-check"))
      .toMatchObject({ councils: "any", subject: "household", enabled: true });
  });
});
