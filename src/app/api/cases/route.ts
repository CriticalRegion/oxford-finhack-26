import { NextResponse } from "next/server";
import type { CasesResponse } from "@contracts/types";
import { getStore } from "@/lib/store";
import { skillInfo } from "@/lib/skills";

export const dynamic = "force-dynamic";

export async function GET() {
  const store = getStore();
  const [cases, state] = await Promise.all([store.listCases(), store.getSkillState()]);
  const body: CasesResponse = {
    cases: cases.map(({ events: _e, messages: _m, ...summary }) => summary),
    skills: skillInfo(state),
  };
  return NextResponse.json(body);
}
