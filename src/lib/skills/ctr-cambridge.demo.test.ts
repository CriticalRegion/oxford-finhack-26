// Demo step 5: the seeded Cambridge resident before and after ctr-cambridge is switched on.
import { beforeEach, describe, expect, it } from "vitest";
import type { Lang } from "@contracts/types";
import { cambridgeCase, CASE_IDS, SCRIPTED_LINES } from "@contracts/fixtures";
import { reassessOpenCases, runTurn } from "@/lib/agent";
import { getStore } from "@/lib/store";

const CAM = CASE_IDS.cambridgeHousehold;
const play = async (lang: Lang) => { for (const message of SCRIPTED_LINES[CAM][lang]) await runTurn({ caseId: CAM, message, lang }); };
// FAKE: test-only reviewer; on the real route the name comes from devin/ctr-cambridge/run.json.
const enable = () => getStore().setSkillState("ctr-cambridge", { enabled: true, reviewedBy: "test reviewer" });

beforeEach(async () => {
  process.env.AGENT_MODE = "scripted";
  await getStore().reset();
  await getStore().saveCase(cambridgeCase());   // not seeded: Cambridge is out of the demo
});

describe("ctr-cambridge on the seeded Cambridge case", () => {
  it.each(["en", "es", "ar"] as Lang[])("is not checked before it is enabled, and drafts the chase after (%s)", async (lang) => {
    await play(lang);
    let c = (await getStore().getCase(CAM))!;
    expect(c.skillResults["ctr-cambridge"]).toBeUndefined();
    expect(c.drafts.map((d) => d.skillId)).not.toContain("ctr-cambridge");

    await enable();
    expect(await reassessOpenCases()).toContain(CAM);
    c = (await getStore().getCase(CAM))!;
    expect(c.skillResults["ctr-cambridge"]).toMatchObject({ status: "applies", action: {
      kind: "follow_up", title: expect.stringContaining("chase the council"), sourceUrl: "https://www.cambridge.gov.uk/council-tax-reduction" } });
  });
});
