// Smoke test for the demo path. Run against a started app: `npm run dev` (or the hosted URL), then
//   npm run smoke                       -> http://localhost:3000
//   BASE_URL=https://... npm run smoke  -> the hosted app
// Add a step here whenever a demo-path route lands.
const base = (process.env.BASE_URL ?? "http://localhost:3000").replace(/\/$/, "");
let failed = 0;

async function step(name, fn) {
  try {
    await fn();
    console.log(`ok    ${name}`);
  } catch (e) {
    failed++;
    console.log(`FAIL  ${name}: ${e.message}`);
  }
}
const expect = (cond, msg) => { if (!cond) throw new Error(msg); };
const get = (p) => fetch(base + p);
const post = (p, body) =>
  fetch(base + p, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body ?? {}) });

await step("POST /api/reset", async () => {
  const r = await post("/api/reset");
  expect(r.ok, `status ${r.status}`);
});

await step("GET /api/cases lists the three seeded cases", async () => {
  const r = await get("/api/cases");
  expect(r.ok, `status ${r.status}`);
  const { cases } = await r.json();
  const ids = cases.map((c) => c.id).sort().join(",");
  expect(ids === "case-cafe-001,case-cam-001,case-ctr-001", `got ${ids}`);
  expect(cases.every((c) => c.status === "New"), "every case should start New");
});

await step("GET /api/cases/case-ctr-001 has the signal event", async () => {
  const r = await get("/api/cases/case-ctr-001");
  expect(r.ok, `status ${r.status}`);
  const c = await r.json();
  expect(c.events?.[0]?.type === "signal_received", "first event should be signal_received");
});

await step("POST /api/agent/turn answers the resident", async () => {
  const r = await post("/api/agent/turn", {
    caseId: "case-ctr-001",
    lang: "en",
    message: "I missed it because my hours were cut and I started Universal Credit last month. My husband moved out in September.",
  });
  const body = await r.text();
  expect(r.ok, `status ${r.status} ${body}`);
  const t = JSON.parse(body);
  expect(typeof t.reply === "string" && t.reply.length > 0, "no reply");
  expect(["live", "scripted"].includes(t.mode), "no mode");
});

await step("POST /api/queue refuses without consent", async () => {
  const r = await post("/api/queue", { caseId: "case-ctr-001" });
  expect(r.status === 409, `expected 409, got ${r.status}`);
});

console.log(failed ? `\n${failed} step(s) failed` : "\nsmoke green");
process.exit(failed ? 1 : 0);
