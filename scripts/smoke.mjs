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
const caseId = "case-ctr-001";
const casePath = `/api/cases/${caseId}`;
let resetOk = false;
let turnsOk = false;
let consentOk = false;
let queueOk = false;
let repeatOk = false;
let draftIds = [];
let queueIds = [];

async function readCase() {
  const r = await get(casePath);
  expect(r.ok, `GET ${casePath} status ${r.status}`);
  return r.json();
}

await step("POST /api/reset", async () => {
  const r = await post("/api/reset");
  expect(r.ok, `status ${r.status}`);
  resetOk = true;
});

await step("GET /api/cases lists the three seeded cases", async () => {
  const r = await get("/api/cases");
  expect(r.ok, `status ${r.status}`);
  const { cases } = await r.json();
  // The three demo cases come first; the simulation households (case-sim-*) follow.
  const ids = cases.map((c) => c.id).filter((id) => !id.startsWith("case-sim-")).sort().join(",");
  expect(ids === "case-cafe-001,case-cam-001,case-ctr-001", `got ${ids}`);
  expect(cases.every((c) => c.status === "New"), "every case should start New");
});

await step("GET /api/cases/case-ctr-001 has the signal event", async () => {
  const r = await get("/api/cases/case-ctr-001");
  expect(r.ok, `status ${r.status}`);
  const c = await r.json();
  expect(c.events?.[0]?.type === "signal_received", "first event should be signal_received");
});

await step("POST /api/queue refuses without consent", async () => {
  expect(resetOk, "initial reset failed");
  const r = await post("/api/queue", { caseId });
  expect(r.status === 409, `expected 409, got ${r.status}`);
});

await step("POST /api/agent/turn reaches resident consent", async () => {
  expect(resetOk, "initial reset failed");
  // FAKE: mirrors SCRIPTED_LINES in contracts/fixtures.ts
  const lines = [
    "I missed it because my hours were cut and I started Universal Credit last month. My husband moved out in September.",
    "Yes, the bill is in my name.",
    "I'm 34.",
  ];
  for (const message of lines) {
    const r = await post("/api/agent/turn", { caseId, lang: "en", message });
    if (!r.ok) throw new Error(`status ${r.status} ${await r.text()}`);
    const t = await r.json();
    expect(typeof t.reply === "string" && t.reply.trim().length > 0, "no reply");
    console.log(`      turn mode: ${t.mode}`);
    expect(t.mode === "live" || t.mode === "scripted", `invalid turn mode ${t.mode}`);
    if (t.awaiting === "resident_consent") break;
  }
  const c = await readCase();
  expect(c.awaiting === "resident_consent", `expected resident_consent, got ${c.awaiting}`);
  const skillIds = c.drafts.map((draft) => draft.skillId);
  for (const id of ["ctr-oxford", "single-person-discount", "payment-arrangement"]) {
    expect(skillIds.includes(id), `missing draft for ${id}`);
  }
  draftIds = c.drafts.map((draft) => draft.id);
  turnsOk = true;
});

await step("POST /api/cases/case-ctr-001/consent records consent", async () => {
  expect(turnsOk, "turn loop failed; no drafts to consent to");
  const r = await post(`${casePath}/consent`, { draftIds });
  expect(r.ok, `status ${r.status}`);
  const c = await readCase();
  expect(draftIds.every((id) => c.consent?.draftIds?.includes(id)), "consent does not cover all drafts");
  expect(c.events.some((e) => e.type === "consent_given"), "missing consent_given event");
  consentOk = true;
});

await step("POST /api/queue submits drafts", async () => {
  expect(consentOk, "consent step failed");
  const r = await post("/api/queue", { caseId });
  expect(r.ok, `status ${r.status}`);
  const c = await readCase();
  expect(c.queue.length === c.drafts.length, "queue length does not match drafts");
  expect(c.status === "Needs review", `status is ${c.status}`);
  expect(c.outcomeLabel === "Referral received", `outcomeLabel is ${c.outcomeLabel}`);
  expect(c.awaiting === "caseworker", `awaiting is ${c.awaiting}`);
  queueIds = c.queue.map((item) => item.id);
  queueOk = true;
});

await step("POST /api/queue is idempotent", async () => {
  expect(queueOk, "initial queue step failed");
  const r = await post("/api/queue", { caseId });
  expect(r.ok, `status ${r.status}`);
  const c = await readCase();
  expect(c.queue.length === queueIds.length, "queue length changed");
  expect(c.events.filter((e) => e.type === "submitted_for_review").length === 1, "expected exactly one submitted_for_review event");
  repeatOk = true;
});

await step("POST /api/queue/:id/approve reviews all items", async () => {
  expect(repeatOk, "queue idempotency step failed");
  for (const id of queueIds) {
    const r = await post(`/api/queue/${encodeURIComponent(id)}/approve`);
    expect(r.ok, `approval ${id}: status ${r.status}`);
  }
  const c = await readCase();
  expect(c.status === "Action recorded", `status is ${c.status}`);
  expect(c.outcomeLabel === "Referral received · reviewed by caseworker", `outcomeLabel is ${c.outcomeLabel}`);
});

await step("POST /api/reset restores every case", async () => {
  const r = await post("/api/reset");
  expect(r.ok, `status ${r.status}`);
  const list = await get("/api/cases");
  expect(list.ok, `GET /api/cases status ${list.status}`);
  const { cases } = await list.json();
  expect(cases.length === 3, `expected three cases, got ${cases.length}`);
  for (const summary of cases) {
    const response = await get(`/api/cases/${encodeURIComponent(summary.id)}`);
    expect(response.ok, `GET ${summary.id} status ${response.status}`);
    const c = await response.json();
    expect(c.status === "New", `${c.id} is ${c.status}`);
    expect(c.queue.length === 0, `${c.id} queue is not empty`);
    expect(c.consent === null, `${c.id} consent is not null`);
    expect(c.events.length === 1, `${c.id} has ${c.events.length} events`);
  }
});

console.log(failed ? `\n${failed} step(s) failed` : "\nsmoke green");
process.exit(failed ? 1 : 0);
