// FAKE: an in-app message only. Nothing is sent by SMS or email, and "schedule" is a button, not a scheduler.
import { NextResponse } from "next/server";
import { addEvent, getStore } from "@/lib/store";
import { body, fail, locked } from "../../_lib/http";
import { councilMessage } from "../../_lib/messages";

export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  const input = await body(req);
  const result = councilMessage(input);
  if (result.error !== undefined) return fail(400, result.error);
  let report: { caseId: string; seq: number } | undefined;
  if (input.report !== undefined) {
    const value = input.report;
    if (!value || typeof value !== "object" || Array.isArray(value)) {
      return fail(400, "report must contain a caseId and integer seq");
    }
    const candidate = value as Record<string, unknown>;
    if (typeof candidate.caseId !== "string" || !candidate.caseId || !Number.isInteger(candidate.seq)) {
      return fail(400, "report must contain a caseId and integer seq");
    }
    report = { caseId: candidate.caseId, seq: candidate.seq as number };
  }
  const store = getStore();
  if (report) {
    const c = await store.getCase(report.caseId);
    if (!c?.events.some((event) => event.seq === report!.seq && event.type === "scam_reported")) {
      return fail(404, "no such scam report");
    }
  }
  const { kind, text, sentBy } = result.value;
  const cases = await store.listCases();
  const responses = await Promise.all(cases.map((item) => locked(item.id, async () => {
    const c = await store.getCase(item.id);
    if (!c) return fail(404, `no case ${item.id}`);
    addEvent(c, "council_message", sentBy === "schedule" ? "system" : "caseworker",
      { kind, text, sentBy, broadcast: true, ...(report ? { report } : {}) });
    await store.saveCase(c);
    return NextResponse.json({ ok: true });
  })));
  const failed = responses.find((response) => !response.ok && response.status !== 409);
  if (failed) return failed;
  return NextResponse.json({ sent: responses.filter((response) => response.ok).length });
}
