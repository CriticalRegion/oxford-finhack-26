import { NextResponse } from "next/server";
import type { Scenario } from "@contracts/types";
import { forecast } from "@/lib/forecast";
import { addEvent, getStore } from "@/lib/store";
import { body, fail, locked } from "../_lib/http";

export const dynamic = "force-dynamic";

function parseScenario(v: unknown): Scenario | undefined {
  if (v === undefined || v === null) return null;
  const s = v as { moveEventId?: unknown; toDay?: unknown };
  if (typeof s.moveEventId === "string" && Number.isInteger(s.toDay)) return { moveEventId: s.moveEventId, toDay: s.toDay as number };
  return undefined;
}

// { caseId, scenario? } -> Forecast, from the case's own ledger.
export async function POST(req: Request) {
  const b = await body(req);
  if (typeof b.caseId !== "string" || !b.caseId) return fail(400, "caseId is required");
  const scenario = parseScenario(b.scenario);
  if (scenario === undefined) return fail(400, "scenario must be null or { moveEventId, toDay }");
  const store = getStore();
  const caseId = b.caseId;
  return locked(caseId, async () => {
    const c = await store.getCase(caseId);
    if (!c) return fail(404, `no case ${caseId}`);
    if (!c.ledger) return fail(409, `case ${c.id} has no ledger`);
    if (scenario && !c.ledger.some((e) => e.id === scenario.moveEventId)) return fail(400, `no ledger event ${scenario.moveEventId}`);
    let result;
    try {
      result = forecast(c.ledger, scenario);
    } catch (e) {
      return fail(501, e instanceof Error ? e.message : "forecast failed");
    }
    const previous = c.events.findLast((e) => e.type === "forecast_run");
    if (!previous || JSON.stringify(previous.data.scenario) !== JSON.stringify(scenario) ||
        previous.data.payrollBalancePence !== result.payrollBalancePence) {
      addEvent(c, "forecast_run", "system", {
        scenario, payrollBalancePence: result.payrollBalancePence, firstShortfall: result.firstShortfall,
      });
      await store.saveCase(c);
    }
    return NextResponse.json(result);
  });
}
