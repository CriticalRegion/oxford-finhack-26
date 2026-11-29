import { NextResponse } from "next/server";
import { CAFE_DEFERRAL, SKILL_IDS } from "@contracts/fixtures";
import type { ActionDraft } from "@contracts/types";
import { addEvent, getStore } from "@/lib/store";
import { fail, locked, pounds, type Params } from "../../../_lib/http";

export const dynamic = "force-dynamic";

// FAKE: The proposal goes to a simulated creditor; nothing is sent outside the app.
export async function POST(_req: Request, { params }: Params) {
  const { id } = await params;
  const store = getStore();
  return locked(id, async () => {
    const c = await store.getCase(id);
    if (!c) return fail(404, `no case ${id}`);
    if (c.subject !== "business" || !c.ledger) return fail(409, `case ${id} is not a business case`);
    const event = c.ledger.find((entry) => entry.id === CAFE_DEFERRAL.moveEventId);
    if (!event) return fail(409, `no ledger event ${CAFE_DEFERRAL.moveEventId} on ${id}`);
    if (c.consent) return NextResponse.json(c);
    const draft: ActionDraft = {
      id: `${c.id}:${SKILL_IDS.cafeDeferral}`,
      skillId: SKILL_IDS.cafeDeferral,
      kind: "deferral_request",
      title: "Rent deferral request",
      body: `Asks the landlord to move the ${event.label.toLowerCase()} payment of ${pounds(event.amountPence)} from day ${event.day} to day ${CAFE_DEFERRAL.toDay}. The rent stays payable in full.`,
      amountPence: event.amountPence,
      sourceUrl: null,
      version: "v1",
    };
    c.drafts = [draft];
    addEvent(c, "actions_drafted", "agent", { drafts: [draft] });
    c.consent = { at: new Date().toISOString(), draftIds: [draft.id] };
    addEvent(c, "consent_given", "resident", { draftIds: [draft.id] });
    c.status = "Awaiting response";
    c.awaiting = "nothing";
    await store.saveCase(c);
    return NextResponse.json(c);
  });
}
