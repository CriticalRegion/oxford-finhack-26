import { NextResponse } from "next/server";
import { CAFE_DEFERRAL } from "@contracts/fixtures";
import { forecast } from "@/lib/forecast";
import { addEvent, getStore } from "@/lib/store";
import { body, fail, locked, pounds, type Params } from "../../../_lib/http";

export const dynamic = "force-dynamic";

// { decision: "accept" | "decline" }. Café only; one response per proposal.
export async function POST(req: Request, { params }: Params) {
  const { id } = await params;
  const { decision } = await body(req);
  if (decision !== "accept" && decision !== "decline") return fail(400, 'decision must be "accept" or "decline"');
  const store = getStore();
  return locked(id, async () => {
    const c = await store.getCase(id);
    if (!c) return fail(404, `no case ${id}`);
    if (c.subject !== "business" || !c.ledger) return fail(409, `case ${id} is not a business case`);
    if (!c.consent) return fail(409, `the owner has not agreed to send a proposal on ${id}`);
    if (c.events.some((e) => e.type === "creditor_responded")) return fail(409, `the creditor already responded on ${id}`);
    const moved = c.ledger.find((e) => e.id === CAFE_DEFERRAL.moveEventId);
    if (!moved) return fail(409, `no ledger event ${CAFE_DEFERRAL.moveEventId} on ${id}`);

    if (decision === "accept") {
      moved.day = CAFE_DEFERRAL.toDay; // the rent moves; it stays payable
      c.status = "Action recorded";
      c.outcomeLabel = "Payroll covered in forecast · later shortfall remains";
    } else {
      let gap;
      try {
        gap = forecast(c.ledger, null).payrollBalancePence;
      } catch (e) {
        return fail(501, e instanceof Error ? e.message : "forecast failed");
      }
      c.status = "Awaiting response";
      c.outcomeLabel = gap < 0 ? `Proposal declined · payroll gap ${pounds(gap)}` : "Proposal declined";
    }
    addEvent(c, "creditor_responded", "creditor", { decision });
    await store.saveCase(c);
    return NextResponse.json(c);
  });
}
