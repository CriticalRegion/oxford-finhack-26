// Rule read from the council's public page (sourceUrl) on 29 Nov 2026, by a Devin session.
import type { Skill } from "@contracts/types";
import { draft, firstMissing, firstUnsure, val } from "./util";

const CONTACT_AFTER_WEEKS = 6;
const NO_SEPARATE_CLAIM = "Cambridge City Council says a separate Council Tax Reduction claim is not usually needed on this route: when the resident tells DWP they want help with Council Tax, DWP sends the council their details automatically.";

export const ctrCambridge: Skill = {
  id: "ctr-cambridge",
  version: "v1",
  title: "Council Tax Reduction (Cambridge, working age on Universal Credit)",
  sourceUrl: "https://www.cambridge.gov.uk/council-tax-reduction",
  councils: ["demo-cambridge"],
  subject: "household",
  requiredFacts: ["age_band", "on_universal_credit", "uc_weeks_since_claim", "heard_from_council"],
  origin: "devin",
  check(facts, ctx) {
    const unsure = firstUnsure(facts, this.requiredFacts);
    if (unsure) return { status: "needs_review", why: `The resident is unsure about ${unsure}, so a caseworker should check this route.` };
    const age = val(facts, "age_band"), uc = val(facts, "on_universal_credit");
    if ((age !== undefined && age !== "working_age") || (uc !== undefined && uc !== true))
      return { status: "needs_review", why: "This skill covers the working-age Universal Credit route only. Cambridge has other Council Tax Reduction schemes (pension age, and working age not on Universal Credit), so a caseworker should look." };
    const missing = firstMissing(facts, this.requiredFacts);
    if (missing) return { status: "needs_fact", fact: missing, hint: HINTS[missing] ?? missing };
    const weeks = val(facts, "uc_weeks_since_claim");
    if (typeof weeks !== "number" || !(weeks >= 0))
      return { status: "needs_review", why: "The time since the Universal Credit claim is unclear, so a caseworker should check this route." };
    if (val(facts, "heard_from_council") !== false)
      return { status: "needs_review", why: "The council has already been in touch, so a caseworker should check what it said and whether the bill has changed." };
    const intro = `The resident is of working age and claimed Universal Credit ${weeks} ${weeks === 1 ? "week" : "weeks"} ago. They have not heard from the council about Council Tax Reduction. ${NO_SEPARATE_CLAIM}`;
    if (weeks > CONTACT_AFTER_WEEKS)
      return {
        status: "applies",
        why: `Working age, on Universal Credit, ${weeks} weeks since the claim and nothing from the council: "Please contact us if you haven't heard from us and it has been more than six weeks since you applied for Universal Credit".`,
        action: draft(this, ctx, {
          kind: "follow_up",
          title: "Council Tax Reduction: chase the council (more than six weeks)",
          body: `${intro} It has been more than six weeks, which is when the council asks to be contacted. Please chase the council's benefits team: ask whether the details arrived from DWP, and check the resident told DWP they want help with Council Tax. The council decides the outcome.`,
        }),
      };
    return {
      status: "applies",
      why: `Working age, on Universal Credit, ${weeks} ${weeks === 1 ? "week" : "weeks"} since the claim: "you do not usually need to do a separate Council Tax Reduction claim". The council asks to be contacted only after more than six weeks.`,
      action: draft(this, ctx, {
        kind: "follow_up",
        title: "Council Tax Reduction: no separate claim usually needed, check again at six weeks",
        body: `${intro} It has not been more than six weeks yet, so there is nothing to chase. Please check the resident told DWP they want help with Council Tax, and check again at six weeks: if they still have not heard from the council after that, contact it. The council decides the outcome.`,
      }),
    };
  },
};

const HINTS: Record<string, string> = {
  age_band: "Are they working age or pension age? Ask their age.",
  on_universal_credit: "Have they claimed Universal Credit?",
  uc_weeks_since_claim: "How many weeks ago did they apply for Universal Credit?",
  heard_from_council: "Has the council been in touch about Council Tax Reduction since they applied?",
};
