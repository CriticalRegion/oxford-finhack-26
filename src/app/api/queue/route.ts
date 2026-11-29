import { NextResponse } from "next/server";
import { AgentError, submitToQueue } from "@/lib/agent";
import { locked } from "../_lib/http";

export const dynamic = "force-dynamic";

// Writes a case's consented drafts to the caseworker queue. 409 without consent. Body: { caseId }
export async function POST(req: Request) {
  const body = (await req.json().catch(() => null)) as { caseId?: unknown } | null;
  if (typeof body?.caseId !== "string") return NextResponse.json({ error: "caseId is required" }, { status: 400 });
  const caseId = body.caseId;
  return locked(caseId, async () => {
    try {
      return NextResponse.json(await submitToQueue(caseId));
    } catch (e) {
      const status = e instanceof AgentError ? e.status : 500;
      return NextResponse.json({ error: e instanceof Error ? e.message : "queue write failed" }, { status });
    }
  });
}
