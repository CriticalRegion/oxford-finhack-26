import { describe, expect, it } from "vitest";
import { clearLoop, findLoops, netPositions, type Debt } from "./netting";
import { STREET_INVOICES } from "./seed";

const total = (debts: Debt[]) => debts.reduce((sum, d) => sum + d.amountPence, 0);

describe("commons netting", () => {
  it("cancels the smallest amount around a triangle", () => {
    const debts = [
      { from: "a", to: "b", amountPence: 40000 },
      { from: "b", to: "c", amountPence: 50000 },
      { from: "c", to: "a", amountPence: 60000 },
    ];
    const n = findLoops(debts);
    expect(n.loops).toEqual([{ members: ["a", "b", "c"], amountPence: 40000 }]);
    expect(n.clearedPence).toBe(120000);
    expect(n.remaining).toEqual([
      { from: "b", to: "c", amountPence: 10000 },
      { from: "c", to: "a", amountPence: 20000 },
    ]);
  });

  it("finds nothing in a chain", () => {
    const debts = [
      { from: "a", to: "b", amountPence: 100 },
      { from: "b", to: "c", amountPence: 100 },
    ];
    expect(findLoops(debts)).toEqual({ loops: [], clearedPence: 0, remaining: debts });
  });

  it("nets two businesses that owe each other", () => {
    const n = findLoops([
      { from: "a", to: "b", amountPence: 600 },
      { from: "b", to: "a", amountPence: 250 },
    ]);
    expect(n.loops).toEqual([{ members: ["a", "b"], amountPence: 250 }]);
    expect(n.remaining).toEqual([{ from: "a", to: "b", amountPence: 350 }]);
  });

  it("on the street seed: no loop is left, nobody's net position changes, and the totals add up", () => {
    const debts: Debt[] = STREET_INVOICES;
    const n = findLoops(debts);
    expect(n.loops.length).toBeGreaterThan(1);
    expect(findLoops(n.remaining).loops).toEqual([]);
    expect(netPositions(n.remaining)).toEqual(netPositions(debts));
    expect(n.clearedPence).toBe(total(debts) - total(n.remaining));
    const stepwise = n.loops.reduce(clearLoop, debts);
    expect(total(stepwise)).toBe(total(n.remaining));
    expect(netPositions(stepwise)).toEqual(netPositions(debts));
  });
});
