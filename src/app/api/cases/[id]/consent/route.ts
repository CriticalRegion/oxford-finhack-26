import { NextResponse } from "next/server";
import type { Fact } from "@contracts/types";
import { addEvent, getStore } from "@/lib/store";
import { body, fail, isStringArray, type Params } from "../../../_lib/http";

export const dynamic = "force-dynamic";

// { draftIds }: the resident agreed to share these drafts. Confirms the facts they were shown.
export async function POST(req: Request, { params }: Params) {
  const { id } = await params;
  const { draftIds } = await body(req);
  if (!isStringArray(draftIds) || draftIds.length === 0) return fail(400, "draftIds must be a non-empty string array");
  const store = getStore();
  const c = await store.getCase(id);
  if (!c) return fail(404, `no case ${id}`);
  const known = new Set(c.drafts.map((d) => d.id));
  const unknown = draftIds.filter((d) => !known.has(d));
  if (unknown.length) return fail(409, `no such draft on ${id}: ${unknown.join(", ")}`);

  const confirmed: Fact[] = [];
  for (const f of Object.values(c.facts)) {
    if (f && f.status === "proposed") { f.status = "confirmed"; confirmed.push(f); }
  }
  if (confirmed.length) addEvent(c, "facts_confirmed", "resident", { facts: confirmed });
  const ids = [...new Set(draftIds)];
  c.consent = { at: new Date().toISOString(), draftIds: ids };
  if (c.awaiting === "resident_consent") c.awaiting = "nothing";
  addEvent(c, "consent_given", "resident", { draftIds: ids });
  await store.saveCase(c);
  return NextResponse.json(c);
}
