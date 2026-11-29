// Rule read from the council's public page (sourceUrl) on 29 Nov 2026.
import type { Skill } from "@contracts/types";
import { draft, firstMissing, firstUnsure, val } from "./util";

export const ctrOxford: Skill = {
  id: "ctr-oxford",
  version: "v1",
  title: "Council Tax Reduction (Oxford, working age on Universal Credit)",
  sourceUrl: "https://www.oxford.gov.uk/benefits-support/who-can-claim",
  councils: ["demo-oxford"],
  subject: "household",
  requiredFacts: ["liable_for_bill", "age_band", "on_universal_credit"],
  origin: "team",
  check(facts, ctx) {
    const unsure = firstUnsure(facts, this.requiredFacts);
    if (unsure) return { status: "needs_review", why: `The resident is unsure about ${unsure}, so a caseworker should check this route.` };
    const missing = firstMissing(facts, this.requiredFacts);
    if (missing) return { status: "needs_fact", fact: missing, hint: HINTS[missing] ?? missing };
    if (val(facts, "liable_for_bill") !== true || val(facts, "age_band") !== "working_age" || val(facts, "on_universal_credit") !== true)
      return { status: "needs_review", why: "This skill covers the working-age Universal Credit route only. Other routes to Council Tax Reduction exist, so a caseworker should look." };
    return {
      status: "applies",
      why: "Liable for the bill, working age and on Universal Credit. Universal Credit does not include Council Tax Reduction: \"You still need to claim Council Tax Reduction from Oxford City Council\".",
      action: draft(this, ctx, {
        kind: "referral",
        title: "Council Tax Reduction referral",
        body: "The resident is liable for the council tax bill, is of working age and receives Universal Credit. They have not made a separate Council Tax Reduction claim, which the council requires. Please start a Council Tax Reduction claim with them. A claim normally starts the Monday after the council receives the submitted form. The council decides the outcome.",
      }),
    };
  },
};

const HINTS: Record<string, string> = {
  liable_for_bill: "Is the council tax bill in their name?",
  age_band: "Are they working age or pension age? Ask their age.",
  on_universal_credit: "Do they receive Universal Credit?",
};
