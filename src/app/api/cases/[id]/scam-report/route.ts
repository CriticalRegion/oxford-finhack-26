import { NextResponse } from "next/server";
import { addEvent, getStore } from "@/lib/store";
import { body, fail, locked, type Params } from "../../../_lib/http";
import { messageText } from "../../../_lib/messages";

export const dynamic = "force-dynamic";

export async function POST(req: Request, { params }: Params) {
  const { id } = await params;
  const text = messageText((await body(req)).text);
  if (text === null) return fail(400, "text must be a non-empty string of at most 500 characters");
  const store = getStore();
  return locked(id, async () => {
    const c = await store.getCase(id);
    if (!c) return fail(404, `no case ${id}`);
    const event = addEvent(c, "scam_reported", "resident", { text });
    await store.saveCase(c);
    return NextResponse.json({ event });
  });
}
