import { NextResponse } from "next/server";
import { AgentError, approveQueueItem } from "@/lib/agent";
import { getStore } from "@/lib/store";
import { locked } from "../../../_lib/http";

export const dynamic = "force-dynamic";

// The caseworker approves one queue item. Returns the updated case.
export async function POST(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  try {
    const queueId = decodeURIComponent(id);
    const owner = (await getStore().listCases()).find((c) => c.queue.some((q) => q.id === queueId));
    if (!owner) throw new AgentError(404, `No queue item ${queueId}.`);
    return await locked(owner.id, async () => NextResponse.json(await approveQueueItem(queueId)));
  } catch (e) {
    const status = e instanceof AgentError ? e.status : 500;
    return NextResponse.json({ error: e instanceof Error ? e.message : "approve failed" }, { status });
  }
}
