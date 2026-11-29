// Rule read from GOV.UK (sourceUrl) on 29 Nov 2026.
import type { Skill } from "@contracts/types";
import { draft, val } from "./util";

export const pensionCreditCheck: Skill = {
  id: "pension-credit-check",
  version: "v1",
  title: "Pension Credit check",
  sourceUrl: "https://www.gov.uk/pension-credit",
  councils: "any",
  subject: "household",
  requiredFacts: ["age_band"],
  origin: "team",
  check(facts, ctx) {
    const age = val(facts, "age_band");
    if (age === undefined) return { status: "needs_fact", fact: "age_band", hint: "Are they working age or pension age? Ask their age." };
    if (age === "working_age") return { status: "does_not_apply", why: "Pension Credit is for people over State Pension age, and the resident is of working age." };
    if (age !== "pension_age")
      return { status: "needs_review", why: "It is not clear whether the resident is over State Pension age, so a caseworker should check this route." };
    return {
      status: "applies",
      why: "The resident is over State Pension age and has missed a payment: \"Pension Credit gives you extra money to help with your living costs if you're over State Pension age and on a low income\". People who get it \"can also get other help, such as\" a Council Tax Reduction.",
      action: draft(this, ctx, {
        kind: "referral",
        title: "Pension Credit check",
        body: "The resident is over State Pension age and has missed a council tax instalment. Pension Credit tops up a low income for people over State Pension age, and people who get it can also get a Council Tax Reduction. Their income has not been assessed here. Please check with them whether to claim Pension Credit. The Department for Work and Pensions decides.",
      }),
    };
  },
};
