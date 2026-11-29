// No published rule exists for this: officer discretion, so sourceUrl is null.
import type { Skill } from "@contracts/types";
import { draft } from "./util";

const pounds = (pence: number) => `£${(pence / 100).toFixed(2)}`;

export const paymentArrangement: Skill = {
  id: "payment-arrangement",
  version: "v1",
  title: "Payment arrangement for the missed instalment",
  sourceUrl: null,
  councils: "any",
  subject: "household",
  requiredFacts: [],
  origin: "team",
  check(_facts, ctx) {
    const { type, amountPence } = ctx.signal;
    if (type !== "missed_council_tax_instalment")
      return { status: "does_not_apply", why: "There is no missed council tax instalment on this case." };
    return {
      status: "applies",
      why: "A council tax instalment was missed. Officer discretion, no published rule.",
      action: draft(this, ctx, {
        kind: "arrangement_request",
        title: "Payment arrangement request",
        body: `The resident missed a council tax instalment${amountPence === undefined ? "" : ` of ${pounds(amountPence)}`}. Please consider spreading the missed amount over the remaining instalments. An officer decides.`,
        amountPence,
      }),
    };
  },
};
