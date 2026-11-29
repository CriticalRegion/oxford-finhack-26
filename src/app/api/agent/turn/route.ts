import { NextResponse } from "next/server";
import type { Lang, TurnRequest } from "@contracts/types";
import { AgentError, runTurn } from "@/lib/agent";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

const LANGS: Lang[] = ["en", "es", "ar"];

export async function POST(req: Request) {
  const body = (await req.json().catch(() => null)) as Partial<TurnRequest> | null;
  const message = typeof body?.message === "string" ? body.message.trim() : "";
  if (!body?.caseId || !message) {
    return NextResponse.json({ error: "caseId and message are required" }, { status: 400 });
  }
  const lang = LANGS.includes(body.lang as Lang) ? (body.lang as Lang) : "en";
  try {
    return NextResponse.json(await runTurn({ caseId: body.caseId, message: message.slice(0, 2000), lang }));
  } catch (e) {
    const status = e instanceof AgentError ? e.status : 500;
    return NextResponse.json({ error: e instanceof Error ? e.message : "turn failed" }, { status });
  }
}
