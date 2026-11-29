import { readFile } from "node:fs/promises";
import path from "node:path";
import { NextResponse } from "next/server";
import { reassessOpenCases } from "@/lib/agent";
import { skills } from "@/lib/skills";
import { addEvent, getStore } from "@/lib/store";
import { fail, locked, type Params } from "../../../_lib/http";

export const dynamic = "force-dynamic";

// The review record for a Devin-written skill: devin/<skillId>/run.json (MASTER_PROMPT s12).
async function recordedReviewer(skillId: string): Promise<string | null> {
  if (!/^[a-z0-9-]+$/.test(skillId)) return null;
  try {
    const run = JSON.parse(await readFile(path.join(process.cwd(), "devin", skillId, "run.json"), "utf8"));
    return typeof run?.reviewedBy === "string" && run.reviewedBy.trim() ? run.reviewedBy.trim() : null;
  } catch {
    return null;
  }
}

// Enables a skill. Refuses unless its review record names a reviewer.
export async function POST(_req: Request, { params }: Params) {
  const { id } = await params;
  const store = getStore();
  const state = await store.getSkillState();
  const skill = skills.find((s) => s.id === id);
  if (!skill && !state[id]) return fail(404, `no skill ${id}`);
  const reviewedBy = state[id]?.reviewedBy ?? (await recordedReviewer(id));
  if (!reviewedBy) return fail(409, `skill ${id} has no review record naming a reviewer`);
  if (state[id]?.enabled && state[id]?.reviewedBy === reviewedBy) return NextResponse.json({ skillId: id, enabled: true, reviewedBy });

  await store.setSkillState(id, { enabled: true, reviewedBy });
  if (skill) {
    for (const c of await store.listCases()) {
      const council = skill.councils === "any" || skill.councils.includes(c.councilId);
      if (!council || c.subject !== skill.subject) continue;
      await locked(c.id, async () => {
        const current = await store.getCase(c.id);
        if (current) {
          addEvent(current, "skill_enabled", "caseworker", { skillId: id, reviewedBy });
          await store.saveCase(current);
        }
        return NextResponse.json({});
      });
    }
  }
  const reassessed = await reassessOpenCases();
  return NextResponse.json({ skillId: id, enabled: true, reviewedBy, reassessed });
}
