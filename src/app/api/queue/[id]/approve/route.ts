import { NextResponse } from "next/server";
import { addEvent, getStore } from "@/lib/store";
import { fail, type Params } from "../../../_lib/http";

export const dynamic = "force-dynamic";

// The caseworker approves one queue item. Approving twice is a no-op.
export async function POST(_req: Request, { params }: Params) {
  const { id } = await params;
  const store = getStore();
  const c = (await store.listCases()).find((k) => k.queue.some((q) => q.id === id));
  const item = c?.queue.find((q) => q.id === id);
  if (!c || !item) return fail(404, `no queue item ${id}`);
  if (item.state !== "approved") {
    item.state = "approved";
    item.decidedAt = new Date().toISOString();
    addEvent(c, "item_approved", "caseworker", { queueId: id });
    if (c.queue.every((q) => q.state === "approved")) {
      c.status = "Action recorded";
      c.outcomeLabel = "Referral received · reviewed by caseworker";
      c.awaiting = "nothing";
    }
    await store.saveCase(c);
  }
  return NextResponse.json({ item, case: c });
}
