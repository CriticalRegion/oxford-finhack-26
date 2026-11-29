import { NextResponse } from "next/server";
import type { QueueItem } from "@contracts/types";
import { addEvent, getStore } from "@/lib/store";
import { body, fail, queueId } from "../_lib/http";

export const dynamic = "force-dynamic";

// { caseId }: writes the consented drafts to the caseworker queue. Idempotent.
export async function POST(req: Request) {
  const { caseId } = await body(req);
  if (typeof caseId !== "string" || !caseId) return fail(400, "caseId is required");
  const store = getStore();
  const c = await store.getCase(caseId);
  if (!c) return fail(404, `no case ${caseId}`);
  const consented = new Set(c.consent?.draftIds ?? []);
  const drafts = c.drafts.filter((d) => consented.has(d.id));
  if (drafts.length === 0) return fail(409, `no consent recorded for any draft on ${caseId}`);

  const added: QueueItem[] = [];
  for (const draft of drafts) {
    const id = queueId(draft.id);
    if (c.queue.some((q) => q.id === id)) continue;
    const item: QueueItem = { id, caseId, draft, state: "awaiting_review" };
    c.queue.push(item);
    added.push(item);
  }
  if (added.length) {
    addEvent(c, "submitted_for_review", "agent", { queueIds: added.map((q) => q.id) });
    if (c.queue.some((q) => q.state === "awaiting_review")) {
      c.status = "Needs review";
      c.outcomeLabel = "Referral received";
      c.awaiting = "caseworker";
    }
    await store.saveCase(c);
  }
  return NextResponse.json({ items: c.queue.filter((q) => consented.has(q.draft.id)) });
}
