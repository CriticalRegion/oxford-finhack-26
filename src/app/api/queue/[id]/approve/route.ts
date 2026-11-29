import { NextResponse } from "next/server";
import { AgentError, approveQueueItem } from "@/lib/agent";

export const dynamic = "force-dynamic";

// The caseworker approves one queue item. Returns the updated case.
export async function POST(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  try {
    return NextResponse.json(await approveQueueItem(decodeURIComponent(id)));
  } catch (e) {
    const status = e instanceof AgentError ? e.status : 500;
    return NextResponse.json({ error: e instanceof Error ? e.message : "approve failed" }, { status });
  }
}
