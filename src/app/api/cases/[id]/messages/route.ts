// FAKE: an in-app message only. Nothing is sent by SMS or email, and "schedule" is a button, not a scheduler.
import { NextResponse } from "next/server";
import { addEvent, getStore } from "@/lib/store";
import { body, fail, locked, type Params } from "../../../_lib/http";
import { councilMessage } from "../../../_lib/messages";

export const dynamic = "force-dynamic";

export async function POST(req: Request, { params }: Params) {
  const { id } = await params;
  const result = councilMessage(await body(req));
  if (result.error !== undefined) return fail(400, result.error);
  const { kind, text, sentBy } = result.value;
  const store = getStore();
  return locked(id, async () => {
    const c = await store.getCase(id);
    if (!c) return fail(404, `no case ${id}`);
    const event = addEvent(c, "council_message", sentBy === "schedule" ? "system" : "caseworker",
      { kind, text, sentBy, broadcast: false });
    await store.saveCase(c);
    return NextResponse.json({ event });
  });
}
