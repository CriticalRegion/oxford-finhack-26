// Play the scripted demo through a running app:
//   node scripts/autoplay.mjs [--case <id>] [--lang en|es|ar] [--pause <ms>]
//     [--no-reset] [--no-approve]
//   BASE_URL=https://... node scripts/autoplay.mjs
import { SCRIPTED_LINES } from "../contracts/fixtures.ts";

console.log("FAKE: scripted demo lines for a synthetic household (autoplay)");

const base = (process.env.BASE_URL ?? "http://localhost:3000").replace(/\/$/, "");
let caseId = "case-ctr-001";
let lang = "en";
let pauseMs = 2500;
let reset = true;
let approve = true;

function usage() {
  console.error("Usage: node scripts/autoplay.mjs [--case <id>] [--lang en|es|ar] [--pause <ms>] [--no-reset] [--no-approve]");
  process.exit(2);
}

for (let i = 2; i < process.argv.length; i++) {
  const arg = process.argv[i];
  if (arg === "--no-reset") reset = false;
  else if (arg === "--no-approve") approve = false;
  else if (arg === "--case" || arg === "--lang" || arg === "--pause") {
    const value = process.argv[++i];
    if (value === undefined || value.startsWith("--")) usage();
    if (arg === "--case") caseId = value;
    else if (arg === "--lang") lang = value;
    else {
      if (!/^\d+$/.test(value) || !Number.isSafeInteger(Number(value))) usage();
      pauseMs = Number(value);
      if (pauseMs > 2_147_483_647) usage();
    }
  } else usage();
}
if (!Object.hasOwn(SCRIPTED_LINES, caseId) || !["en", "es", "ar"].includes(lang)) usage();

const pause = (ms = pauseMs) => new Promise((resolve) => setTimeout(resolve, ms));
const post = (path, body = {}) => fetch(base + path, {
  method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body),
});
const casePath = `/api/cases/${encodeURIComponent(caseId)}`;

async function checked(response) {
  if (!response.ok) throw new Error(`HTTP ${response.status}: ${await response.text()}`);
  return response;
}

async function readCase() {
  return (await checked(await fetch(base + casePath))).json();
}

async function turn(message) {
  for (let attempt = 0; ; attempt++) {
    const response = await post("/api/agent/turn", { caseId, lang, message });
    if (response.status !== 409 || attempt === 5) return (await checked(response)).json();
    await pause(1000);
  }
}

try {
  if (reset) await checked(await post("/api/reset"));
  await pause();
  let awaiting;
  for (const message of SCRIPTED_LINES[caseId][lang]) {
    console.log(`resident> ${message}`);
    const result = await turn(message);
    console.log(`agent (${result.mode})> ${result.reply}`);
    awaiting = result.awaiting;
    await pause();
    if (awaiting === "resident_consent") break;
  }

  let c = await readCase();
  if (awaiting !== "resident_consent") {
    console.log(`status: ${c.status}`);
    console.log(`awaiting: ${c.awaiting}`);
    console.log(`outcomeLabel: ${c.outcomeLabel}`);
  } else {
    for (const draft of c.drafts) console.log(`draft: ${draft.title}`);
    await pause();
    await checked(await post(`${casePath}/consent`, { draftIds: c.drafts.map((draft) => draft.id) }));
    console.log("consent given");
    await pause();
    await checked(await post("/api/queue", { caseId }));
    c = await readCase();
    console.log(`outcomeLabel: ${c.outcomeLabel}`);
    console.log(`queue length: ${c.queue.length}`);
    if (approve) {
      for (const item of c.queue) {
        await pause();
        await checked(await post(`/api/queue/${encodeURIComponent(item.id)}/approve`));
        console.log(`caseworker reviewed ${item.draft.title}`);
      }
    }
    c = await readCase();
    console.log(`status: ${c.status}`);
    console.log(`outcomeLabel: ${c.outcomeLabel}`);
  }
} catch (e) {
  console.error(e instanceof Error ? e.message : String(e));
  process.exitCode = 1;
}
