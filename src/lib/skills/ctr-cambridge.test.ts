// Known answers from the t3-devin-run brief, read against the council page (ctrCambridge.sourceUrl).
import { describe, expect, it } from "vitest";
import type { Fact, FactKey, Facts, SkillContext } from "@contracts/types";
import { ctrCambridge } from "./ctr-cambridge";
import { skillInfo, skills } from "./index";

// FAKE: test-only case context, not a seeded case.
const ctx: SkillContext = {
  caseId: "case-test",
  signal: { id: "sig-test", type: "missed_council_tax_instalment", occurredAt: "2026-11-02T09:00:00Z", note: "test" },
};
const facts = (f: Partial<Record<FactKey, Fact["value"]>>): Facts =>
  Object.fromEntries(Object.entries(f).map(([key, value]) =>
    [key, { key, value, status: "proposed", source: "resident" }])) as Facts;
const base = { age_band: "working_age", on_universal_credit: true, uc_weeks_since_claim: 8, heard_from_council: false };
const text = (f: Partial<Record<FactKey, Fact["value"]>>) => JSON.stringify(ctrCambridge.check(facts(f), ctx));

describe("ctr-cambridge", () => {
  it("8 weeks, not heard: follow up, chase the council, more than six weeks", () => {
    const r = ctrCambridge.check(facts(base), ctx);
    expect(r).toMatchObject({ status: "applies", action: {
      id: "case-test:ctr-cambridge", skillId: "ctr-cambridge", kind: "follow_up", version: "v1",
      sourceUrl: "https://www.cambridge.gov.uk/council-tax-reduction",
      title: expect.stringContaining("chase the council"), body: expect.stringContaining("more than six weeks") } });
    if (r.status === "applies") expect(r.action.body).toContain("Please chase the council");
  });
  it("3 weeks, not heard: follow up, no separate claim usually needed, check again at six weeks", () => {
    const r = ctrCambridge.check(facts({ ...base, uc_weeks_since_claim: 3 }), ctx);
    expect(r).toMatchObject({ status: "applies", action: { kind: "follow_up", title: expect.stringContaining("check again at six weeks") } });
    if (r.status !== "applies") return;
    expect(r.action.body).toContain("separate Council Tax Reduction claim is not usually needed");
    expect(r.action.body).toContain("check again at six weeks");
    expect(r.action.body).not.toContain("Please chase");
  });
  it.each([[6, "check again at six weeks"], [7, "chase the council"]])("%i weeks: %s (more than six, not six)", (weeks, title) => {
    expect(ctrCambridge.check(facts({ ...base, uc_weeks_since_claim: weeks }), ctx))
      .toMatchObject({ status: "applies", action: { title: expect.stringContaining(title) } });
  });
  it("asks for the weeks when missing", () => {
    expect(ctrCambridge.check(facts({ age_band: "working_age", on_universal_credit: true }), ctx))
      .toMatchObject({ status: "needs_fact", fact: "uc_weeks_since_claim" });
  });
  it("asks for the first missing fact", () => {
    expect(ctrCambridge.check({}, ctx)).toMatchObject({ status: "needs_fact", fact: "age_band" });
    expect(ctrCambridge.check(facts({ ...base, heard_from_council: undefined }), ctx))
      .toMatchObject({ status: "needs_fact", fact: "heard_from_council" });
  });
  it.each([
    ["pension age", { ...base, age_band: "pension_age" }],
    ["pension age with nothing else known", { age_band: "pension_age" }],
    ["age unsure", { ...base, age_band: "unsure" }],
    ["age unsure with nothing else known", { age_band: "unsure" }],
    ["not on UC", { ...base, on_universal_credit: false }],
    ["weeks unsure", { ...base, uc_weeks_since_claim: "unsure" }],
    ["already heard from the council", { ...base, heard_from_council: true }],
  ])("needs review for %s", (_n, f) => {
    expect(ctrCambridge.check(facts(f), ctx).status).toBe("needs_review");
  });
  it("never says does_not_apply, eligible or approved", () => {
    for (const f of [base, { ...base, uc_weeks_since_claim: 3 }, { ...base, age_band: "pension_age" }, { ...base, age_band: "unsure" },
      { ...base, on_universal_credit: false }, { ...base, heard_from_council: true }, { age_band: "working_age" }])
      expect(text(f)).not.toMatch(/does_not_apply|eligible|approved/i);
  });
  it("is registered as a Devin skill for Cambridge and is not enabled", () => {
    expect(skills).toContain(ctrCambridge);
    expect(skillInfo({}).find((s) => s.id === "ctr-cambridge"))
      .toMatchObject({ origin: "devin", councils: ["demo-cambridge"], subject: "household", enabled: false, reviewedBy: null });
  });
});
