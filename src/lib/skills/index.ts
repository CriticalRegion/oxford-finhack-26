// Owner: t2-skills. The registry every lane imports. Add each skill file here.
import type { Skill, SkillInfo, SkillState } from "@contracts/types";
import { broadbandSocialTariff } from "./broadband-social-tariff";
import { ctrCambridge } from "./ctr-cambridge";
import { ctrOxford } from "./ctr-oxford";
import { debtAdvice } from "./debt-advice";
import { paymentArrangement } from "./payment-arrangement";
import { pensionCreditCheck } from "./pension-credit-check";
import { singlePersonDiscount } from "./single-person-discount";

export const skills: Skill[] = [ctrOxford, singlePersonDiscount, paymentArrangement, pensionCreditCheck, ctrCambridge,
  debtAdvice, broadbandSocialTariff];

export function skillInfo(state: Record<string, SkillState>): SkillInfo[] {
  return skills.map(({ id, version, title, sourceUrl, councils, subject, origin }) => ({
    id, version, title, sourceUrl, councils, subject, origin,
    enabled: state[id]?.enabled ?? false,
    reviewedBy: state[id]?.reviewedBy ?? null,
  }));
}
