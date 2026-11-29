import type { ActionDraft, FactKey, Facts, Skill, SkillContext } from "@contracts/types";

export const val = (facts: Facts, key: FactKey) => facts[key]?.value;
export const firstUnsure = (facts: Facts, keys: FactKey[]) => keys.find((k) => val(facts, k) === "unsure");
export const firstMissing = (facts: Facts, keys: FactKey[]) => keys.find((k) => val(facts, k) === undefined);
export const said = (facts: Facts, key: FactKey) => facts[key]?.quoteEn ?? facts[key]?.quote;

export function draft(
  skill: Pick<Skill, "id" | "version" | "sourceUrl">, ctx: SkillContext,
  d: Pick<ActionDraft, "kind" | "title" | "body" | "amountPence">,
): ActionDraft {
  return { id: `${ctx.caseId}:${skill.id}`, skillId: skill.id, sourceUrl: skill.sourceUrl, version: skill.version, ...d };
}
