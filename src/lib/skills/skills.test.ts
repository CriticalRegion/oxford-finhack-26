// Known answers from MASTER_PROMPT.md s7.
import { describe, expect, it } from "vitest";
import { CASE_IDS, seedCases } from "@contracts/fixtures";
import type { Fact, FactKey, Facts, SkillContext } from "@contracts/types";
import { ctrOxford } from "./ctr-oxford";
import { paymentArrangement } from "./payment-arrangement";
import { singlePersonDiscount } from "./single-person-discount";
import { skills } from "./index";

const seeded = seedCases();
const oxford = seeded.find((c) => c.id === CASE_IDS.oxfordHousehold)!;
const cafe = seeded.find((c) => c.id === CASE_IDS.cafe)!;
const ctx: SkillContext = { caseId: oxford.id, signal: oxford.signal };
const facts = (f: Partial<Record<FactKey, Fact["value"]>>, quotes: Partial<Record<FactKey, string>> = {}): Facts =>
  Object.fromEntries(Object.entries(f).map(([key, value]) =>
    [key, { key, value, quoteEn: quotes[key as FactKey], status: "proposed", source: "resident" }])) as Facts;

describe("ctr-oxford", () => {
  const base = { liable_for_bill: true, age_band: "working_age", on_universal_credit: true };
  it("applies for liable, working age, on UC", () => {
    const r = ctrOxford.check(facts(base), ctx);
    expect(r).toMatchObject({ status: "applies", action: {
      id: "case-ctr-001:ctr-oxford", kind: "referral", title: "Council Tax Reduction referral", version: "v1", sourceUrl: ctrOxford.sourceUrl } });
  });
  it("asks for UC when missing", () => {
    expect(ctrOxford.check(facts({ liable_for_bill: true, age_band: "working_age" }), ctx))
      .toMatchObject({ status: "needs_fact", fact: "on_universal_credit" });
  });
  it("asks for the first missing fact", () => {
    expect(ctrOxford.check({}, ctx)).toMatchObject({ status: "needs_fact", fact: "liable_for_bill" });
  });
  it("needs review when liable is unsure, even with facts missing", () => {
    const r = ctrOxford.check(facts({ liable_for_bill: "unsure" }), ctx);
    expect(r.status).toBe("needs_review");
    expect(r).toMatchObject({ why: expect.stringContaining("liable_for_bill") });
  });
  it.each([
    ["pension age", { ...base, age_band: "pension_age" }],
    ["not on UC", { ...base, on_universal_credit: false }],
    ["not liable", { ...base, liable_for_bill: false }],
  ])("needs review for %s", (_n, f) => {
    expect(ctrOxford.check(facts(f), ctx).status).toBe("needs_review");
  });
});

describe("single-person-discount", () => {
  it("applies for liable, 1 adult, quoting the resident and not claiming backdating", () => {
    const r = singlePersonDiscount.check(
      facts({ liable_for_bill: true, adults_in_home: 1 }, { adults_in_home: "My husband moved out in September." }), ctx);
    expect(r).toMatchObject({ status: "applies", action: { kind: "discount_request", title: "Single-person discount request (25%)" } });
    if (r.status !== "applies") return;
    expect(r.action.body).toContain("My husband moved out in September.");
    expect(r.action.body).toContain("The council decides the start date");
    expect(r.action.body).not.toMatch(/backdat/i);
  });
  it("does not apply for 2 adults", () => {
    expect(singlePersonDiscount.check(facts({ liable_for_bill: true, adults_in_home: 2 }), ctx).status).toBe("does_not_apply");
  });
  it("asks for adults when missing", () => {
    expect(singlePersonDiscount.check(facts({ liable_for_bill: true }), ctx))
      .toMatchObject({ status: "needs_fact", fact: "adults_in_home" });
  });
  it.each([["unsure", "unsure"], ["false", false]])("needs review when liable is %s", (_n, liable) => {
    expect(singlePersonDiscount.check(facts({ liable_for_bill: liable, adults_in_home: 1 }), ctx).status).toBe("needs_review");
  });
});

describe("payment-arrangement", () => {
  it("applies on a missed instalment with the signal amount and no source", () => {
    expect(paymentArrangement.check({}, ctx)).toMatchObject({ status: "applies", action: {
      kind: "arrangement_request", amountPence: 14200, sourceUrl: null, body: expect.stringContaining("£142.00") } });
  });
  it("does not apply to other signals", () => {
    expect(paymentArrangement.check({}, { caseId: cafe.id, signal: cafe.signal }).status).toBe("does_not_apply");
  });
});

describe("registry", () => {
  it("registers the three team skills", () => {
    expect(skills.map((s) => s.id)).toEqual(expect.arrayContaining(["ctr-oxford", "single-person-discount", "payment-arrangement"]));
  });
});
