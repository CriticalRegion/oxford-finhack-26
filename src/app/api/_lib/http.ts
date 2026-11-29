// Shared helpers for the API routes (t2-store-api). `_lib` is a private folder: not a route.
import { NextResponse } from "next/server";

export type Params = { params: Promise<{ id: string }> };

export const fail = (status: number, error: string) => NextResponse.json({ error }, { status });

export async function body(req: Request): Promise<Record<string, unknown>> {
  const b = await req.json().catch(() => null);
  return b && typeof b === "object" && !Array.isArray(b) ? (b as Record<string, unknown>) : {};
}

export const isStringArray = (v: unknown): v is string[] =>
  Array.isArray(v) && v.every((x) => typeof x === "string");

// Queue ids go in URLs, so the draft id's ":" becomes "-".
export const queueId = (draftId: string) => `q-${draftId.replace(/[^A-Za-z0-9-]/g, "-")}`;

export function pounds(pence: number): string {
  const p = Math.abs(pence) / 100;
  return "£" + p.toLocaleString("en-GB", { minimumFractionDigits: p % 1 ? 2 : 0, maximumFractionDigits: 2 });
}
