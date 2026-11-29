// Owner: t2-skills. The registry every lane imports. Add each skill file here.
// TODO(t3-devin-run): ctr-cambridge, written by a fresh Devin session (s12).
import type { Skill, SkillInfo, SkillState } from "@contracts/types";
import { ctrOxford } from "./ctr-oxford";
import { paymentArrangement } from "./payment-arrangement";
import { singlePersonDiscount } from "./single-person-discount";

export const skills: Skill[] = [ctrOxford, singlePersonDiscount, paymentArrangement];

export function skillInfo(state: Record<string, SkillState>): SkillInfo[] {
  return skills.map(({ id, version, title, sourceUrl, councils, subject, origin }) => ({
    id, version, title, sourceUrl, councils, subject, origin,
    enabled: state[id]?.enabled ?? false,
    reviewedBy: state[id]?.reviewedBy ?? null,
  }));
}
