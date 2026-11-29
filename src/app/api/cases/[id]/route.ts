import { NextResponse } from "next/server";
import { getStore } from "@/lib/store";

export const dynamic = "force-dynamic";

export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const found = await getStore().getCase(id);
  if (!found) return NextResponse.json({ error: `no case ${id}` }, { status: 404 });
  return NextResponse.json(found);
}
