import { NextResponse } from "next/server";
import { AgentError, declineConsent, recordConsent } from "@/lib/agent";
import { locked } from "../../../_lib/http";

export const dynamic = "force-dynamic";

// The resident agrees (or declines) to share the drafts they were shown. Body: { draftIds: string[], decline?: boolean }
export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const body = (await req.json().catch(() => null)) as { draftIds?: unknown; decline?: unknown } | null;
  return locked(id, async () => {
    try {
      if (body?.decline === true) return NextResponse.json(await declineConsent(id));
      const draftIds = Array.isArray(body?.draftIds) ? body.draftIds.filter((d): d is string => typeof d === "string") : [];
      return NextResponse.json(await recordConsent(id, draftIds));
    } catch (e) {
      const status = e instanceof AgentError ? e.status : 500;
      return NextResponse.json({ error: e instanceof Error ? e.message : "consent failed" }, { status });
    }
  });
}
