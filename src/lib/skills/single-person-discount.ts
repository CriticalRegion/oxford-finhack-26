// Rule read from GOV.UK (sourceUrl) on 29 Nov 2026.
import type { Skill } from "@contracts/types";
import { draft, firstMissing, said, val } from "./util";

export const singlePersonDiscount: Skill = {
  id: "single-person-discount",
  version: "v1",
  title: "Single-person discount (25%)",
  sourceUrl: "https://www.gov.uk/council-tax/who-has-to-pay",
  councils: "any",
  subject: "household",
  requiredFacts: ["liable_for_bill", "adults_in_home"],
  origin: "team",
  check(facts, ctx) {
    const missing = firstMissing(facts, this.requiredFacts);
    if (missing)
      return { status: "needs_fact", fact: missing, hint: missing === "adults_in_home"
        ? "How many adults (18 or over) live in the home now, counting the resident? If the resident already said it, even in passing (a partner who moved out, living alone), propose that number with their words rather than asking again."
        : "Is the council tax bill in their name?" };
    if (val(facts, "liable_for_bill") !== true)
      return { status: "needs_review", why: "It is not clear the resident is the person who pays the council tax bill, so a caseworker should check this route." };
    const adults = val(facts, "adults_in_home");
    if (typeof adults !== "number")
      return { status: "needs_review", why: "The resident is unsure how many adults live in the home, so a caseworker should check this route." };
    if (adults >= 2)
      return { status: "does_not_apply", why: `${adults} adults live in the home. The discount may still apply if everyone else is disregarded (for example full-time students).` };
    const quote = said(facts, "adults_in_home");
    return {
      status: "applies",
      why: "The resident pays the council tax and is the only adult in the home: \"You'll get 25% off your bill if you pay Council Tax and either: you live on your own; everyone else in your home is disregarded\".",
      action: draft(this, ctx, {
        kind: "discount_request",
        title: "Single-person discount request (25%)",
        body: `The resident pays the council tax and is now the only adult living in the home. ${quote ? `In their words: "${quote}". ` : ""}Please consider a 25% single-person discount. The council decides the start date.`,
      }),
    };
  },
};
