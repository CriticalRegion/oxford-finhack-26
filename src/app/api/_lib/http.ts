// Shared helpers for the API routes (t2-store-api). `_lib` is a private folder: not a route.
import { NextResponse } from "next/server";
import { CaseBusyError, withCaseLock } from "@/lib/store";

export type Params = { params: Promise<{ id: string }> };

export const fail = (status: number, error: string) => NextResponse.json({ error }, { status });

export async function body(req: Request): Promise<Record<string, unknown>> {
  const b = await req.json().catch(() => null);
  return b && typeof b === "object" && !Array.isArray(b) ? (b as Record<string, unknown>) : {};
}

export async function locked(caseId: string, fn: () => Promise<Response>): Promise<Response> {
  try { return await withCaseLock(caseId, fn, { waitMs: 8000 }); }
  catch (e) { if (e instanceof CaseBusyError) return fail(409, e.message); throw e; }
}

export function pounds(pence: number): string {
  const p = Math.abs(pence) / 100;
  return "£" + p.toLocaleString("en-GB", { minimumFractionDigits: p % 1 ? 2 : 0, maximumFractionDigits: 2 });
}
