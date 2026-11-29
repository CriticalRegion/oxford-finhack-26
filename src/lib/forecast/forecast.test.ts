import { describe, expect, it } from "vitest";
import { CAFE_DEFERRAL, CAFE_LEDGER } from "@contracts/fixtures";
import type { Forecast, LedgerEvent } from "@contracts/types";
import { forecast } from "./index";

const at = (f: Forecast, day: number) => f.points.filter((p) => p.day <= day).at(-1)?.balancePence;

describe("forecast", () => {
  it("calculates the baseline café forecast", () => {
    const f = forecast(CAFE_LEDGER);
    expect([at(f, 0), at(f, 4), at(f, 9), at(f, 12)]).toEqual([510000, 350000, -120000, -120000]);
    expect(f.payrollBalancePence).toBe(-120000);
    expect(f.firstShortfall).toEqual({ day: 9, label: "Payroll", shortPence: 120000 });
  });

  it("calculates the deferral without mutating the input", () => {
    const ledger = structuredClone(CAFE_LEDGER);
    const original = structuredClone(ledger);
    const f = forecast(ledger, CAFE_DEFERRAL);
    expect([at(f, 0), at(f, 4), at(f, 9), at(f, 12)]).toEqual([510000, 510000, 40000, -120000]);
    expect(f.payrollBalancePence).toBe(40000);
    expect(f.firstShortfall).toEqual({ day: 12, label: "Deferred rent", shortPence: 120000 });
    expect(ledger).toEqual(original);
  });

  it("rejects a scenario with an unknown event", () => {
    expect(() => forecast(CAFE_LEDGER, { moveEventId: "unknown", toDay: 12 }))
      .toThrow("forecast: no ledger event unknown");
  });

  it("orders same-day inflows before outflows and preserves relative order", () => {
    const ledger: LedgerEvent[] = [
      { id: "out-a", label: "Out A", day: 1, direction: "out", amountPence: 30, confirmed: true },
      { id: "in-a", label: "In A", day: 1, direction: "in", amountPence: 20, confirmed: true },
      { id: "out-b", label: "Out B", day: 1, direction: "out", amountPence: 10, confirmed: true },
      { id: "in-b", label: "In B", day: 1, direction: "in", amountPence: 15, confirmed: true },
    ];
    expect(forecast(ledger)).toEqual({
      points: [
        { day: 1, label: "In A", balancePence: 20 },
        { day: 1, label: "In B", balancePence: 35 },
        { day: 1, label: "Out A", balancePence: 5 },
        { day: 1, label: "Out B", balancePence: -5 },
      ],
      payrollBalancePence: -5,
      firstShortfall: { day: 1, label: "Out B", shortPence: 5 },
    });
  });

  it("uses zero for an empty ledger and final balance without payroll", () => {
    expect(forecast([])).toEqual({ points: [], payrollBalancePence: 0, firstShortfall: null });
    expect(forecast([CAFE_LEDGER[0]]).payrollBalancePence).toBe(510000);
    expect(forecast([CAFE_LEDGER[0]]).firstShortfall).toBeNull();
  });
});
