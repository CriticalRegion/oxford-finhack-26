// Signpost read from GOV.UK (sourceUrl) on 29 Nov 2026. Self-help: nothing goes to the council.
import type { Skill } from "@contracts/types";
import { draft, said, val } from "./util";

export const debtAdvice: Skill = {
  id: "debt-advice",
  version: "v1",
  title: "Free debt advice",
  sourceUrl: "https://www.gov.uk/debt-advice",
  councils: "any",
  subject: "household",
  // other_debts is read when the resident has mentioned it, but never asked for: this skill adds no question.
  requiredFacts: [],
  origin: "team",
  check(facts, ctx) {
    if (val(facts, "other_debts") !== true)
      return { status: "does_not_apply", why: "The resident has not said they have other debts. Free debt advice is open to anyone who asks for it." };
    const quote = said(facts, "other_debts");
    return {
      status: "applies",
      why: "The resident has other debts as well as the missed council tax: \"Get free, confidential and independent advice on dealing with debt problems\".",
      action: draft(this, ctx, {
        kind: "self_help",
        title: "Free debt advice (do this yourself today)",
        body: `You said you have other debts${quote ? ` ("${quote}")` : ""}. You can get free, confidential and independent debt advice today. GOV.UK lists National Debtline (0808 808 4000), Citizens Advice (0800 144 8848 in England) and StepChange Debt Charity (0800 138 1111). The full list is at https://www.gov.uk/debt-advice. You never need to pay for debt advice. Nothing about this is sent to the council.`,
      }),
    };
  },
};
