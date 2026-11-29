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
let cafeRefusalOk = false;
let cafeForecastOk = false;
let cafeProposalOk = false;
let cafeRepeatOk = false;
let cafeAcceptOk = false;
let scamReportSeq = null;
let reminderOk = false;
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

await step("GET /api/cases lists the seeded demo cases", async () => {
  const r = await get("/api/cases");
  expect(r.ok, `status ${r.status}`);
  const { cases } = await r.json();
  // The demo cases come first; the simulation households (case-sim-*) follow.
  const ids = cases.map((c) => c.id).filter((id) => !id.startsWith("case-sim-")).sort().join(",");
  expect(ids === "case-cafe-001,case-ctr-001", `got ${ids}`);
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

// FAKE: the café case and forecast values mirror the synthetic fixtures.
const cafeId = "case-cafe-001";
const cafePath = `/api/cases/${cafeId}`;
async function readCafe() {
  const r = await get(cafePath);
  expect(r.ok, `GET ${cafePath} status ${r.status}`);
  return r.json();
}

await step("café creditor response refuses without a proposal", async () => {
  expect(resetOk, "initial reset failed");
  const r = await post(`${cafePath}/creditor-response`, { decision: "accept" });
  expect(r.status === 409, `expected 409, got ${r.status}`);
  cafeRefusalOk = true;
});

await step("café baseline forecast", async () => {
  expect(cafeRefusalOk, "creditor refusal step failed");
  const r = await post("/api/forecast", { caseId: cafeId });
  expect(r.ok, `status ${r.status}`);
  const f = await r.json();
  expect(f.payrollBalancePence === -120000, `payrollBalancePence is ${f.payrollBalancePence}`);
  cafeForecastOk = true;
});

await step("café owner sends proposal", async () => {
  expect(cafeForecastOk, "café baseline forecast step failed");
  const r = await post(`${cafePath}/proposal`);
  expect(r.ok, `status ${r.status}`);
  const c = await readCafe();
  expect(c.consent !== null, "consent was not recorded");
  expect(c.drafts.length === 1 && c.drafts[0].kind === "deferral_request", "expected one deferral draft");
  cafeProposalOk = true;
});

await step("café proposal is idempotent", async () => {
  expect(cafeProposalOk, "café proposal step failed");
  const r = await post(`${cafePath}/proposal`);
  expect(r.ok, `status ${r.status}`);
  const c = await readCafe();
  expect(c.events.filter((e) => e.type === "consent_given").length === 1, "expected exactly one consent_given event");
  cafeRepeatOk = true;
});

await step("café creditor accepts proposal", async () => {
  expect(cafeRepeatOk, "café proposal idempotency step failed");
  const r = await post(`${cafePath}/creditor-response`, { decision: "accept" });
  expect(r.ok, `status ${r.status}`);
  const c = await readCafe();
  expect(c.status === "Action recorded", `status is ${c.status}`);
  expect(c.outcomeLabel === "Payroll covered in forecast · later shortfall remains", `outcomeLabel is ${c.outcomeLabel}`);
  cafeAcceptOk = true;
});

await step("café forecast reflects the moved rent", async () => {
  expect(cafeAcceptOk, "café creditor response step failed");
  const r = await post("/api/forecast", { caseId: cafeId });
  expect(r.ok, `status ${r.status}`);
  const f = await r.json();
  expect(f.payrollBalancePence === 40000, `payrollBalancePence is ${f.payrollBalancePence}`);
  expect(f.firstShortfall?.day === 12, `first shortfall day is ${f.firstShortfall?.day}`);
});

await step("resident reports a suspicious message", async () => {
  expect(resetOk, "initial reset failed");
  const r = await post(`${casePath}/scam-report`, { text: "A suspicious message asked for a code." });
  expect(r.ok, `status ${r.status}`);
  const { event } = await r.json();
  const c = await readCase();
  expect(event?.type === "scam_reported" && c.events.some((e) => e.seq === event.seq && e.type === "scam_reported"), "missing scam_reported event");
  scamReportSeq = event.seq;
});

await step("caseworker sends a reminder", async () => {
  expect(resetOk, "initial reset failed");
  const text = "Your next council tax instalment is due soon.";
  const r = await post(`${casePath}/messages`, { kind: "reminder", text });
  expect(r.ok, `status ${r.status}`);
  const c = await readCase();
  const event = c.events.filter((e) => e.type === "council_message").at(-1);
  expect(event?.data.kind === "reminder" && event.data.text === text, "missing reminder event");
  reminderOk = true;
});

await step("caseworker broadcasts a warning linked to the report", async () => {
  expect(scamReportSeq !== null && reminderOk, "scam report or reminder step failed");
  const text = "Demo Council will never ask for a code or a payment by text.";
  const list = await get("/api/cases");
  expect(list.ok, `GET /api/cases status ${list.status}`);
  const { cases } = await list.json();
  const r = await post("/api/messages/broadcast", { kind: "scam_warning", text, report: { caseId, seq: scamReportSeq } });
  expect(r.ok, `status ${r.status}`);
  const result = await r.json();
  expect(result.sent === cases.length, `sent ${result.sent}, expected ${cases.length}`);
  for (const c of [await readCase(), await readCafe()]) {
    expect(c.events.some((e) => e.type === "council_message" && e.data.broadcast === true && e.data.text === text), `missing broadcast on ${c.id}`);
  }
});

await step("message route rejects a bad kind", async () => {
  expect(resetOk, "initial reset failed");
  const r = await post(`${casePath}/messages`, { kind: "bad", text: "Example." });
  expect(r.status === 400, `expected 400, got ${r.status}`);
});

await step("POST /api/reset restores every case", async () => {
  const r = await post("/api/reset");
  expect(r.ok, `status ${r.status}`);
  const list = await get("/api/cases");
  expect(list.ok, `GET /api/cases status ${list.status}`);
  const { cases } = await list.json();
  expect(cases.length >= 1, "no cases after reset");
  for (const summary of cases) {
    const response = await get(`/api/cases/${encodeURIComponent(summary.id)}`);
    expect(response.ok, `GET ${summary.id} status ${response.status}`);
    const c = await response.json();
    expect(c.status === "New", `${c.id} is ${c.status}`);
    expect(c.queue.length === 0, `${c.id} queue is not empty`);
    expect(c.consent === null, `${c.id} consent is not null`);
    const seeded = c.subject === "household" ? 5 : 1; // the signal, plus four inbox notes for a household
    expect(c.events.length === seeded, `${c.id} has ${c.events.length} events`);
  }
});

console.log(failed ? `\n${failed} step(s) failed` : "\nsmoke green");
process.exit(failed ? 1 : 0);
