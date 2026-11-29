import { NextResponse } from "next/server";
import { getStore } from "@/lib/store";

export const dynamic = "force-dynamic";

// Restores the seed state. Run it before every rehearsal and before the pitch.
export async function POST() {
  await getStore().reset();
  return NextResponse.json({ ok: true });
}
