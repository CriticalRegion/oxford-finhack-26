// Owner: t4-cafe. Pure cash forecast (MASTER_PROMPT.md s13). Must reproduce the table in s6 exactly.
import type { Forecast, LedgerEvent, Scenario } from "@contracts/types";

export function forecast(ledger: LedgerEvent[], scenario: Scenario = null): Forecast {
  if (scenario && !ledger.some((event) => event.id === scenario.moveEventId)) {
    throw new Error(`forecast: no ledger event ${scenario.moveEventId}`);
  }
  const events = ledger.map((event, index) => ({
    ...event,
    index,
    day: scenario && event.id === scenario.moveEventId ? scenario.toDay : event.day,
    label: scenario && event.id === scenario.moveEventId ? `Deferred ${event.label.toLowerCase()}` : event.label,
  })).sort((a, b) =>
    a.day - b.day || (a.direction === b.direction ? 0 : a.direction === "in" ? -1 : 1) || a.index - b.index);

  let balancePence = 0;
  let payrollBalancePence: number | undefined;
  let firstShortfall: Forecast["firstShortfall"] = null;
  const points = events.map((event) => {
    balancePence += event.direction === "in" ? event.amountPence : -event.amountPence;
    if (event.id === "payroll") payrollBalancePence = balancePence;
    if (!firstShortfall && balancePence < 0) {
      firstShortfall = { day: event.day, label: event.label, shortPence: -balancePence };
    }
    return { day: event.day, label: event.label, balancePence };
  });
  return { points, payrollBalancePence: payrollBalancePence ?? balancePence, firstShortfall };
}
