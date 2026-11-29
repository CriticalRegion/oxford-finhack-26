import { beforeEach, describe, expect, it, vi } from "vitest";
import { seedCases } from "@contracts/fixtures";
import type { Case } from "@contracts/types";
import { CaseBusyError } from "@/lib/store";
import { POST as sendMessage } from "../cases/[id]/messages/route";
import { POST as reportScam } from "../cases/[id]/scam-report/route";
import { POST as broadcast } from "../messages/broadcast/route";

const mocks = vi.hoisted(() => ({
  getCase: vi.fn(),
  saveCase: vi.fn(),
  listCases: vi.fn(),
  withCaseLock: vi.fn(),
}));
vi.mock("@/lib/store", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/store")>();
  return { ...actual, getStore: () => mocks, withCaseLock: mocks.withCaseLock };
});

let cases: Map<string, Case>;
let busy: Set<string>;
const request = (value: unknown) => new Request("http://localhost", {
  method: "POST",
  headers: { "content-type": "application/json" },
  body: JSON.stringify(value),
});
const params = (id: string) => ({ params: Promise.resolve({ id }) });
const direct = (id: string, value: unknown) => sendMessage(request(value), params(id));
const scam = (id: string, value: unknown) => reportScam(request(value), params(id));
const all = (value: unknown) => broadcast(request(value));
const initialState = (c: Case) => ({ status: c.status, awaiting: c.awaiting, outcomeLabel: c.outcomeLabel });

beforeEach(() => {
  cases = new Map(seedCases().map((c) => [c.id, c]));
  busy = new Set();
  mocks.getCase.mockReset().mockImplementation(async (id: string) => {
    const c = cases.get(id);
    return c ? structuredClone(c) : null;
  });
  mocks.saveCase.mockReset().mockImplementation(async (c: Case) => { cases.set(c.id, structuredClone(c)); });
  mocks.listCases.mockReset().mockImplementation(async () => structuredClone([...cases.values()]));
  mocks.withCaseLock.mockReset().mockImplementation(async (id: string, fn: () => Promise<Response>) => {
    if (busy.has(id)) throw new CaseBusyError(id);
    return fn();
  });
});

describe("council messages and scam reports", () => {
  it("stores a trimmed message, defaults the sender and preserves case state", async () => {
    const before = initialState(cases.get("case-ctr-001")!);
    const r = await direct("case-ctr-001", { kind: "reminder", text: "  Due soon.  " });
    expect(r.status).toBe(200);
    const { event } = await r.json();
    expect(event).toMatchObject({
      type: "council_message", actor: "caseworker",
      data: { kind: "reminder", text: "Due soon.", sentBy: "caseworker", broadcast: false },
    });
    const c = cases.get("case-ctr-001")!;
    expect(c.events.at(-1)).toEqual(event);
    expect(initialState(c)).toEqual(before);
  });

  it("records schedule as a system actor", async () => {
    const r = await direct("case-ctr-001", { kind: "note", text: "Hello.", sentBy: "schedule" });
    expect(r.status).toBe(200);
    expect((await r.json()).event).toMatchObject({
      type: "council_message", actor: "system",
      data: { kind: "note", text: "Hello.", sentBy: "schedule", broadcast: false },
    });
  });

  it("stores a resident scam report without changing case state", async () => {
    const before = initialState(cases.get("case-ctr-001")!);
    const r = await scam("case-ctr-001", { text: "  Suspicious text.  " });
    expect(r.status).toBe(200);
    const { event } = await r.json();
    expect(event).toMatchObject({ type: "scam_reported", actor: "resident", data: { text: "Suspicious text." } });
    expect(cases.get("case-ctr-001")!.events.at(-1)).toEqual(event);
    expect(initialState(cases.get("case-ctr-001")!)).toEqual(before);
  });

  it.each([
    { kind: "bad", text: "x" },
    { kind: "note", text: "   " },
    { kind: "note", text: "x".repeat(501) },
    { kind: "note", text: 5 },
    { kind: "note", text: "x", sentBy: "other" },
    { kind: "note", text: "x", sentBy: null },
  ])("rejects invalid message input %#", async (value) => {
    expect((await direct("case-ctr-001", value)).status).toBe(400);
    expect((await all(value)).status).toBe(400);
    expect(mocks.saveCase).not.toHaveBeenCalled();
  });

  it.each(["", "   ", "x".repeat(501), null])("rejects invalid scam report text", async (text) => {
    expect((await scam("case-ctr-001", { text })).status).toBe(400);
    expect(mocks.saveCase).not.toHaveBeenCalled();
  });

  it("accepts 500 characters after trimming", async () => {
    const r = await direct("case-ctr-001", { kind: "note", text: ` ${"x".repeat(500)} ` });
    expect(r.status).toBe(200);
    expect((await r.json()).event.data.text).toBe("x".repeat(500));
  });

  it("returns 404 for unknown cases", async () => {
    expect((await direct("missing", { kind: "note", text: "x" })).status).toBe(404);
    expect((await scam("missing", { text: "x" })).status).toBe(404);
  });

  it("broadcasts to every seeded case without changing their states", async () => {
    const before = new Map([...cases].map(([id, c]) => [id, initialState(c)]));
    const r = await all({ kind: "scam_warning", text: "  Beware.  ", sentBy: "schedule" });
    expect(r.status).toBe(200);
    expect(await r.json()).toEqual({ sent: cases.size });
    for (const [id, c] of cases) {
      expect(c.events.at(-1)).toMatchObject({
        type: "council_message", actor: "system",
        data: { kind: "scam_warning", text: "Beware.", sentBy: "schedule", broadcast: true },
      });
      expect(initialState(c)).toEqual(before.get(id));
    }
  });

  it("links a valid report to every message and rejects a missing or non-report event", async () => {
    const { event } = await (await scam("case-ctr-001", { text: "A suspicious text." })).json();
    const report = { caseId: "case-ctr-001", seq: event.seq };
    const r = await all({ kind: "scam_warning", text: "Warning.", report });
    expect(r.status).toBe(200);
    expect(await r.json()).toEqual({ sent: cases.size });
    for (const c of cases.values()) {
      expect(c.events.at(-1)).toMatchObject({
        type: "council_message", actor: "caseworker",
        data: { kind: "scam_warning", text: "Warning.", sentBy: "caseworker", broadcast: true, report },
      });
    }
    for (const bad of [{ caseId: "case-ctr-001", seq: 1 }, { caseId: "case-ctr-001", seq: 999 }, { caseId: "missing", seq: 1 }]) {
      const missing = await all({ kind: "note", text: "x", report: bad });
      expect(missing.status).toBe(404);
      expect(await missing.json()).toEqual({ error: "no such scam report" });
    }
  });

  it.each([null, [], "x", {}, { caseId: "", seq: 1 }, { caseId: "case-ctr-001", seq: "2" }, { caseId: "case-ctr-001", seq: 1.5 }])(
    "rejects a malformed report reference %#", async (report) => {
      expect((await all({ kind: "note", text: "x", report })).status).toBe(400);
      expect(mocks.saveCase).not.toHaveBeenCalled();
    },
  );

  it("skips a busy case on broadcast", async () => {
    busy.add("case-ctr-001");
    const r = await all({ kind: "note", text: "x" });
    expect(r.status).toBe(200);
    expect(await r.json()).toEqual({ sent: cases.size - 1 });
    expect(cases.get("case-ctr-001")!.events.some((e) => e.type === "council_message" && e.data.text === "x")).toBe(false);
    expect(cases.get("case-cafe-001")!.events.at(-1)?.type).toBe("council_message");
  });
});
