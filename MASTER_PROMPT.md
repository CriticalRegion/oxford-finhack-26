# Frontline: master build prompt

Paste this into each Devin session, with the name filled in:

> Read `MASTER_PROMPT.md` at the repo root and follow it. You are building for **@abhi | @om | @tudor | @sanjiv**.

Written 11:24 on Sun 29 Nov 2026 by Om's Devin session. This file is self-contained: you can build from it without reading anything else in the repo.

## 0. What wins when sources disagree

1. `.hackathon/PLAN.md` (commit `1f46f0a`, 11:18) is the team's plan, and the board and `DECISIONS.md` on the `hackathon-state` branch are live. They win on owners, ids, routes and milestones. This file reproduces them as of 11:18 and adds the detail they leave out.
2. If this file contradicts PLAN.md anywhere other than the three proposals below, follow PLAN.md and tell your human in one line.
3. If the `hk` harness is set up in your session, use it for the board (`hk sync`, `hk claim <id>`, `hk done <id> <path:line>`, `hk log "..."`). If `hk` is missing or says the clone isn't set up, don't spend time fixing it: follow the same rules with git alone.

### Three proposals that are not in force yet

PLAN.md doesn't say these. Each needs a human to record it (`hk decide "<line>"`) before any session acts on it.

| # | Proposal | Who decides | If there is no decision |
|---|---|---|---|
| P1 | The console becomes one screen over a satellite map of East Oxford (section 10, layers 2 and 3). PLAN.md's cut list currently cuts the map view. | @abhi, as UI owner | By 12:45 it stays cut. Layer 1 is the console PLAN.md already describes. |
| P2 | `src/app/api/`, `src/lib/store.ts`, the seed data and the Neon setup move from @abhi to @sanjiv. @abhi already has the scaffold, the design and the console; @sanjiv's café is a stretch and he asked for work at 11:15. | @abhi and @sanjiv | PLAN.md's owners stand. |
| P3 | Additive contract items marked `P3` in section 5: two fact keys for Cambridge, an `"unsure"` fact value, a nullable `sourceUrl`, and two routes (`POST /api/reset`, `POST /api/cases/:id/creditor-response`). | @abhi (contracts go through him) | Build without them; the Cambridge skill then needs review for every case. |

## 1. The situation

You are one of four Devin sessions building one product today at Oxford FinHack, a one-day hackathon run by Cognition and BuilderBase. Each session works for one teammate and may run subagents.

- **Clock (London time, which is UTC today):** scaffold and contracts by 11:40, a hosted end-to-end slice by 12:45, feature stop 14:30, team submits 15:30, the organisers close at 16:00. Run `date -u` at each milestone. When you are behind, cut scope in the order in section 16; don't let a milestone slide.
- **What gets submitted:** a hosted URL, the GitHub URL, a pitch deck and a 2-3 sentence summary. Ten finalists then pitch for 5 minutes with 3 minutes of questions.
- **Judges:** a startup founder and two investors. Expect "who buys this?" and "what here is real?".

| Judging criterion | Weight |
|---|---|
| Problem & Insight | 25% |
| Application of AI | 20% |
| Prototype & Execution | 20% |
| Commercial Potential | 20% |
| Pitch & Clarity | 15% |

What this means for your decisions: one path that works on the hosted URL beats three that half work. Anything a judge can click must work. Anything simulated must say so on screen.

## 2. The product

**Frontline is an AI caseworker for money emergencies.** When a council flags a missed payment, one agent talks to the household in their own language, works out every route of help that applies (not only the one that triggered the case), drafts the paperwork, and hands a human a package to approve.

The buyer is a council revenues and benefits team. The demo uses a fictional "Demo Council" that applies Oxford's and Cambridge's real published rules.

The agent runs one loop per case:

1. **Understand:** free conversation by text or voice; it proposes structured facts, each tied to the person's own words.
2. **Find:** it checks every enabled skill for this council and case type.
3. **Ask:** it asks only the questions that unlock a skill, one at a time.
4. **Act:** for each skill that applies it prepares a draft (referral, discount request, arrangement request).
5. **Consent:** it shows the person what it found and exactly what would be sent. Nothing is sent without agreement.
6. **Hand over:** the package goes to a caseworker queue in English, whatever language was spoken.
7. **Log gaps:** anything it couldn't help with is recorded as a skill gap.

The limits are part of the product, and they are enforced in code, not in the model's instructions:

- Skills decide whether help applies. They are reviewed, tested, pure functions with a public source. The model chooses what to check and what to ask; it never decides eligibility.
- The model never writes an amount. Every figure on screen comes from a skill or the forecast engine.
- Nothing reaches the queue without recorded consent. A caseworker approves every item.
- It never asks for a password, a code or a payment, and never gives debt advice.

## 3. The demo that has to work

This is the acceptance test. Steps 1 to 4 are the core; step 5 comes next; step 6 is a stretch.

1. **Signal.** The console shows Demo Council's flagged cases. `case-ctr-001` has one missed council-tax instalment, status **New**.
2. **Conversation.** A judge or teammate opens `/resident/case-ctr-001` on a phone, picks Arabic or Spanish, and says something like *"my hours were cut, I started Universal Credit last month, my husband moved out in September."* The console shows facts appearing in English with the person's words as evidence, and skills being checked.
3. **The thing a form would miss.** The side remark triggers **single-person discount** next to Council Tax Reduction. The agent asks only the one or two questions it still needs.
4. **Consent, queue, approve.** The resident sees what will be shared and agrees. The caseworker sees one case with three drafted items, each with its rule version and source link, and approves. The screen says **Referral received**.
5. **Devin.** A Cambridge resident (`case-cam-001`) with the same agent: before, "no skill for this council", logged as a skill gap. After enabling the Devin-written `ctr-cambridge` skill (diff, passing tests and session link on screen), the same resident gets Cambridge's route, which differs from Oxford's.
6. **Stretch, only if green by 13:40.** The café: £1,200 short at payday becomes £400 after one deferral, with the later shortfall still shown.

Done means all of this works on the hosted URL from a second device, `POST /api/reset` restores the starting state, and the README lists what is real and what is simulated.

## 4. Stack and layout (from PLAN.md)

- Next.js App Router, TypeScript and Tailwind, deployed on Vercel. Scaffold at the repo root with `--src-dir` and the `@/*` alias. `create-next-app` refuses a non-empty folder, so scaffold in a temporary folder and copy it in, or use `web/` as PLAN.md allows.
- Agent: the OpenAI API with tool calling, through the `openai` package. PLAN.md names `gpt-4o-mini` or `gpt-4.1-mini`; check that the model is still served and use the current small tool-calling model if not. Read the model name from `OPENAI_MODEL`.
- Skills: plain TypeScript functions with `vitest` tests.
- State: `src/lib/store.ts` behind one interface. In memory by default; Neon Postgres through `@neondatabase/serverless` with raw SQL when `DATABASE_URL` is set. Vercel functions don't share memory between requests, so the hosted app needs `DATABASE_URL`.
- Voice: the browser's Web Speech API only. Text is always the primary path.
- No SQLite, no ORM, no auth library, no component library. The role is a query parameter (`?role=caseworker`).
- Routes: `/console`, `/resident/[caseId]`, `/cafe/[caseId]`.
- Scripts: `npm run check` (typecheck, tests, build) and `npm run smoke` (curl the demo-path routes in scripted mode).

Check each library's current API in its documentation before you use it. Don't write the OpenAI tool-calling loop, the Neon driver calls or Mapbox GL from memory. Pin exact dependency versions and avoid releases less than a week old.

## 5. Contracts

Whoever holds `t0-contracts` commits this as `contracts/types.ts`, plus `contracts/fixtures.ts` with the seed data from section 6. After that the file is frozen: changes are additive only and go through @abhi.

```ts
export type CouncilId = "demo-oxford" | "demo-cambridge";
export type Subject = "household" | "business";
export type Lang = "en" | "es" | "ar";
export type CaseStatus =
  | "New" | "Assessing" | "Awaiting response" | "Needs review" | "Action recorded" | "Closed";

export type FactKey =
  | "council" | "liable_for_bill" | "age_band" | "on_universal_credit"
  | "adults_in_home" | "income_dropped" | "other_debts"
  | "uc_weeks_since_claim" | "heard_from_council";          // P3

// liable_for_bill, on_universal_credit, income_dropped, other_debts, heard_from_council: boolean
// age_band: "working_age" | "pension_age"; adults_in_home, uc_weeks_since_claim: number
export interface Fact {
  key: FactKey;
  value: string | number | boolean | "unsure";               // "unsure" is P3
  quote?: string;        // the person's own words, in their language
  quoteEn?: string;      // English rendering for the caseworker
  status: "proposed" | "confirmed";
  source: "signal" | "resident";
}
export type Facts = Partial<Record<FactKey, Fact>>;

export interface Signal {
  id: string;
  type: "missed_council_tax_instalment" | "payroll_shortfall_forecast";
  occurredAt: string;                                         // ISO
  amountPence?: number;
  note: string;
}

export interface ActionDraft {
  id: string;                                                 // `${caseId}:${skillId}`
  skillId: string;
  kind: "referral" | "discount_request" | "arrangement_request" | "follow_up" | "deferral_request";
  title: string;                                              // English
  body: string;                                               // what would be sent, plain English
  amountPence?: number;
  sourceUrl: string | null;                                   // null is P3: payment-arrangement only
  version: string;
}

export type SkillResult =
  | { status: "applies"; action: ActionDraft; why: string }
  | { status: "does_not_apply"; why: string }
  | { status: "needs_fact"; fact: FactKey; hint: string }
  | { status: "needs_review"; why: string };

export interface Skill {
  id: string;
  version: string;
  title: string;
  sourceUrl: string | null;
  councils: CouncilId[] | "any";
  subject: Subject;
  requiredFacts: FactKey[];
  check(facts: Facts, ctx?: { caseId: string; signal: Signal }): SkillResult;  // pure, deterministic
}
export interface SkillInfo {
  id: string; version: string; title: string; sourceUrl: string | null;
  councils: CouncilId[] | "any"; subject: Subject;
  enabled: boolean; origin: "team" | "devin";
}

export type CaseEventType =
  | "signal_received" | "agent_engaged" | "resident_said" | "agent_said"
  | "facts_proposed" | "facts_confirmed" | "skill_checked" | "question_asked"
  | "actions_drafted" | "consent_requested" | "consent_given" | "consent_declined"
  | "submitted_for_review" | "item_approved" | "skill_gap_logged" | "handed_to_human"
  | "note_added" | "forecast_run" | "creditor_responded" | "skill_enabled";
export interface CaseEvent {
  seq: number;                                                // increases per case
  at: string;
  type: CaseEventType;
  actor: "system" | "agent" | "resident" | "caseworker" | "creditor";
  data: Record<string, unknown>;                              // shapes in section 9
}

export interface Message { seq: number; at: string; from: "resident" | "agent"; lang: Lang; text: string; textEn: string }
export interface QueueItem { id: string; caseId: string; draft: ActionDraft; state: "awaiting_review" | "approved"; decidedAt?: string }

export interface Case {
  id: string;
  councilId: CouncilId;
  subject: Subject;
  status: CaseStatus;
  outcomeLabel: string | null;                                // e.g. "Referral received"
  lang: Lang;
  signal: Signal;
  facts: Facts;
  skillResults: Record<string, SkillResult>;
  drafts: ActionDraft[];
  consent: { at: string; draftIds: string[] } | null;
  queue: QueueItem[];
  messages: Message[];
  events: CaseEvent[];
  site: { lng: number; lat: number; tag: string };            // where the case sits on the map
}

export interface TurnRequest { caseId: string; message: string; lang: Lang }
export interface TurnResponse {
  reply: string;
  facts: Fact[];
  skillResults: { skillId: string; result: SkillResult }[];
  drafts: ActionDraft[];
  awaiting: "resident_answer" | "resident_consent" | "caseworker" | "nothing";
  mode: "live" | "scripted";
}

export interface LedgerEvent {
  id: string; label: string; day: number; direction: "in" | "out";
  amountPence: number; confirmed: boolean;
}
export type Scenario = { moveEventId: string; toDay: number } | null;
export interface Forecast {
  points: { day: number; label: string; balancePence: number }[];
  payrollBalancePence: number;
  firstShortfall: { day: number; label: string; shortPence: number } | null;
}
```

**API (from PLAN.md).** All amounts are integer pence, GBP.

| Route | Does |
|---|---|
| `POST /api/agent/turn` | `TurnRequest` to `TurnResponse`. Runs one agent turn. |
| `GET /api/cases` | `{ cases: Case[] without events and messages, skills: SkillInfo[] }` |
| `GET /api/cases/:id` | The full `Case`. The console and the resident page poll this. |
| `POST /api/cases/:id/consent` | `{ draftIds }`. Marks the shown facts confirmed and records consent. |
| `POST /api/queue` | `{ caseId }`. Writes the consented drafts to the queue. Refuses with 409 if there is no consent covering them. Repeating it returns the same items. |
| `POST /api/queue/:id/approve` | The caseworker approves one item. |
| `POST /api/forecast` | `{ caseId, scenario? }` to `Forecast`. |
| `POST /api/skills/:id/enable` | Enables a skill. Refuses unless its review record names a reviewer (section 12). |
| `POST /api/reset` (P3) | Restores the seed state. |
| `POST /api/cases/:id/creditor-response` (P3) | `{ decision: "accept" \| "decline" }`. Café only; one response per proposal. |

## 6. Seed data

Everything here is fictional. Mark each seed with a `FAKE:` comment.

| Case | Who | Signal | Starting facts | Map site |
|---|---|---|---|---|
| `case-ctr-001` | "Amina", a household in `demo-oxford` | Missed November council-tax instalment, £142.00 | `council` only | A residential footprint near Cowley Road, around 51.7469, -1.2342 |
| `case-cam-001` | "Daniel", a household in `demo-cambridge` | Missed November council-tax instalment, £128.00 | `council` only | A residential footprint near Mill Road, around 52.1983, 0.1423 |
| `case-cafe-001` | A café in `demo-oxford` | Payroll shortfall forecast within 14 days | The ledger below | A footprint on Cowley Road itself |

Scripted lines for rehearsal and for scripted mode:

- Amina, opening: "I missed it because my hours were cut and I started Universal Credit last month. My husband moved out in September." Then "Yes, the bill is in my name" and "I'm 34". Provide the same three lines in Spanish and Arabic.
- Daniel, opening: "I applied for Universal Credit about eight weeks ago and I haven't heard anything from the council about my council tax." Then "I'm 41".

Café ledger (days are relative; no further receipts):

| Day | Event | Baseline balance | With rent moved to day 12 |
|---|---|---:|---:|
| 0 | Opening cash | £5,100 | £5,100 |
| 4 | Rent £1,600 out | £3,500 | £5,100 |
| 9 | Payroll £4,700 out | −£1,200 | £400 |
| 12 | Deferred rent £1,600 out | −£1,200 | −£1,200 |

## 7. Skills

Each skill is one file in `src/lib/skills/` with a test file beside it, registered in `src/lib/skills/index.ts`. Tests use the fixtures below as known answers. These rules come from the councils' public pages, read today; the quotes are verbatim.

A skill never tells anyone they can't get support. Where a case falls outside what the skill covers, it returns `needs_review` so a caseworker looks. `does_not_apply` is only for a rule that plainly doesn't fit.

**`ctr-oxford` v1** · household · `demo-oxford` · requires `liable_for_bill`, `age_band`, `on_universal_credit`
Source: https://www.oxford.gov.uk/benefits-support/who-can-claim ("You still need to claim Council Tax Reduction from Oxford City Council"; "There are different rules for applicants of working age and applicants of pension age"). The application page adds that a claim normally starts "the Monday after we receive your submitted form".

1. Any required fact is `"unsure"`: `needs_review`, naming the fact.
2. A required fact is missing: `needs_fact` for the first missing one.
3. Not liable, pension age, or not on Universal Credit: `needs_review`, saying this skill covers the working-age Universal Credit route only.
4. Otherwise: `applies`, a `referral` titled "Council Tax Reduction referral".

| Fixture | Expected |
|---|---|
| liable, working age, on UC | `applies`, kind `referral` |
| liable, working age, UC missing | `needs_fact` `on_universal_credit` |
| liable `"unsure"` | `needs_review` |
| pension age | `needs_review` |
| not on UC | `needs_review` |

**`single-person-discount` v1** · household · any council · requires `liable_for_bill`, `adults_in_home`
Source: https://www.gov.uk/council-tax/who-has-to-pay ("You'll get 25% off your bill if you pay Council Tax and either: you live on your own; everyone else in your home is disregarded").

1. Missing fact: `needs_fact`. Liable `"unsure"` or false: `needs_review`.
2. One adult: `applies`, a `discount_request` titled "Single-person discount request (25%)". Put what the person said about when it changed in the body and state that the council decides the start date. Don't claim backdating.
3. Two or more adults: `does_not_apply`, noting it may still apply if the others are disregarded (for example full-time students).

| Fixture | Expected |
|---|---|
| liable, 1 adult | `applies`, kind `discount_request` |
| liable, 2 adults | `does_not_apply` |
| liable, adults missing | `needs_fact` `adults_in_home` |

**`payment-arrangement` v1** · household · any council · no required facts
No published rule exists, so `sourceUrl` is `null` and the screen says "Officer discretion, no published rule". Applies whenever the signal is a missed instalment: an `arrangement_request` with `amountPence` from the signal, asking to spread the missed amount. An officer decides.

**`ctr-cambridge` v1** is not written by the skills lane. It is the Devin run in section 12.

## 8. The agent loop

Lives in `src/lib/agent/`. Entry point: `runTurn(req: TurnRequest): Promise<TurnResponse>`, called by `POST /api/agent/turn`.

**Tools** (names from PLAN.md): `get_case`, `propose_facts`, `list_skills`, `check_skill`, `run_forecast`, `draft_action`, `request_consent`, `submit_for_review`, `note_for_caseworker`, `handoff_to_human`, `log_skill_gap`.

How a turn runs:

1. Append `resident_said` with the original text and an English rendering.
2. Run a tool-calling loop, capped at about six model calls. Let the model issue several tool calls in one step.
3. The turn ends when the model replies in text, or calls `request_consent` or `handoff_to_human`.
4. Every tool call appends a `CaseEvent`. The console animates from these, so write one for every real step and none for anything that didn't happen.

Enforce these on the server, whatever the model asks for:

- Tools act on the case in the request. The model never supplies a case id.
- `propose_facts` accepts only known fact keys with values of the right type, and requires a `quote` for facts that came from the resident.
- `check_skill` runs only skills that are enabled and match the case's council and subject.
- `draft_action` takes a skill id and stores that skill's own `action`. The model can't write the title, body or amount.
- `submit_for_review` refuses unless consent is recorded for those drafts.
- When no enabled skill matches the case's council, `list_skills` returns none. The agent should then log a skill gap and hand off. This is the Cambridge "before" state.

Guidance for the system prompt you write for the model:

- Reply in the resident's language. Short, warm, plain sentences. One question at a time, and only a question that a skill's `needs_fact` asked for. Prefer the fact that the most skills are waiting on.
- Say "may help" and "the council decides". Never say someone qualifies or doesn't.
- If the person raises something no skill covers, acknowledge it, call `log_skill_gap`, and carry on.
- If the person says they are at risk of harm or in crisis, stop, call `handoff_to_human`, and tell them a person will be in touch.
- Never ask for a password, a code or a payment.

**Scripted mode.** If `OPENAI_API_KEY` is missing, `AGENT_MODE=scripted` is set, or the model call fails or takes longer than about 8 seconds, fall back to a deterministic policy: pattern-match the seeded lines in all three languages into facts, check every skill, ask for the first missing fact, then draft and request consent. Return `mode: "scripted"`. This is what lets every lane build and test without a key and what keeps the demo alive if the API fails. It must be labelled: the console shows a "Scripted mode" badge whenever a turn came back scripted.

Aim for a turn under about 5 seconds.

## 9. Store, API and events

`src/lib/store.ts` exposes one interface: get and list cases, save a case, get and set skill state, reset to seed. Save the whole `Case` as one JSON document. Two tables are enough on Neon: cases and skill state. Give `/api/agent/turn` a per-case guard so a second message during a running turn gets a 409.

Status and label changes:

| When | Status | `outcomeLabel` |
|---|---|---|
| Seed or reset | New | none |
| First resident message | Assessing | none |
| A question or consent request is waiting | Awaiting response | none |
| Queue write succeeds | Needs review | "Referral received" |
| Every queue item approved | Action recorded | "Referral received · reviewed by caseworker" |
| Café proposal accepted | Action recorded | "Payroll covered in forecast · later shortfall remains" |
| Café proposal declined | Awaiting response | "Proposal declined · payroll gap £1,200" |

Event data:

| Event | `data` |
|---|---|
| `signal_received` | `{ type, amountPence }` |
| `resident_said`, `agent_said` | `{ text, textEn, lang }` |
| `facts_proposed`, `facts_confirmed` | `{ facts: Fact[] }` |
| `skill_checked` | `{ skillId, status, why?, fact? }` |
| `question_asked` | `{ fact, text, textEn }` |
| `actions_drafted` | `{ drafts: ActionDraft[] }` |
| `consent_requested`, `consent_given`, `consent_declined` | `{ draftIds }` |
| `submitted_for_review` | `{ queueIds }` |
| `item_approved` | `{ queueId }` |
| `skill_gap_logged` | `{ need }` |
| `handed_to_human` | `{ reason }` |
| `forecast_run` | `{ scenario, payrollBalancePence, firstShortfall }` |
| `creditor_responded` | `{ decision }` |
| `skill_enabled` | `{ skillId, reviewedBy }` |

## 10. The console (`/console`)

Build it in three layers. Each layer works without the next, so cutting one never breaks the demo.

**Layer 1: the agent working panel. Required for the 12:45 slice.**
A dark console with large type for a projector: the case list, the selected case's conversation in English, and the agent panel. The panel shows the six steps (Understand, Find, Ask, Act, Consent, Hand over) with the current one marked, the facts with the person's words, one chip per skill (found, waiting on a fact, needs review, not applicable), the drafts, and the caseworker tray with an Approve button per item and the rule version and source link beside each. Show a QR code for the selected case's resident link.

Poll `GET /api/cases/:id` about once a second and diff `events` by `seq`. One turn can write eight events in a single request, so play new events from a client-side queue at no less than half a second each. Otherwise the steps arrive at once and nobody can follow them.

**Layer 2: the satellite map (P1).**
The map fills the screen and the panel floats over its right side.

- Mapbox GL JS with a satellite style and `NEXT_PUBLIC_MAPBOX_TOKEN`. Darken the imagery so lights read. With no token, draw the building footprints on a dark background; the screen must still work.
- Footprints: fetch OpenStreetMap buildings once through the Overpass API and commit them as static GeoJSON under `public/data/`. The box 51.7452, -1.2362 to 51.7486, -1.2296 around Cowley Road returned 372 buildings at 11:20 today. The Cambridge box around Mill Road is not yet checked. Credit "© OpenStreetMap contributors" and keep Mapbox's attribution visible.
- Each case lights its footprint by status, always with a text tag: red "Missed payment" (New), amber "Agent working" (Assessing, Awaiting response), green outline "Referral received" (Needs review), solid green "Reviewed by caseworker" (Action recorded).
- Don't load the map on the resident page. Phones on venue Wi-Fi need that page small.

**Layer 3: choreography (P1).** Every animation fires from a real `CaseEvent`. Nothing is staged.

| Event | What moves |
|---|---|
| `signal_received` | The footprint fills red and pulses; a ring ripples out; the alert counter ticks. |
| First `resident_said` | The camera flies in and tilts; a line draws from the building to the panel as it unfolds. |
| `facts_proposed` | The spoken phrase lifts out of the caption and lands as a fact chip. |
| `skill_checked` | Skill chips fan out near the building and flip one by one to their result. |
| `question_asked` | One chip pulses while the question shows. |
| `actions_drafted` | Documents assemble into a stack. |
| `consent_given` | A tick lands on the stack. |
| `submitted_for_review` | The stack flies to the caseworker tray; the tag becomes "Referral received". |
| `item_approved` (last one) | Red drains to green from the footprint outward; the camera pulls back. |
| `skill_gap_logged` on the Cambridge case | The camera flies to Cambridge; the panel stalls on Find with "No skill for this council". |
| Operator opens the Devin panel | Section 12's replay. |
| `skill_enabled` | The new skill chip snaps into the set. |

Rules for the real map, because a red light on a real building reads as a claim about real people:

- Keep "Synthetic cases on a real map. No real household or business is shown." on screen at all times.
- Never show a real business name or a house number. Tags say "Household case" and "Café case". Don't call a case "No. 12" or "No. 21" on the map; that reads as an address.
- Choose the café's footprint by coordinates, not by which business is there.

Target 1920×1080 with no scrolling, and test on the laptop that will present.

## 11. The resident page (`/resident/[caseId]`)

A light page with large touch targets, built for a phone.

- Header: "Demo Council" and a short session reference that also shows on the console.
- Language picker: English, Spanish, Arabic. Arabic lays out right to left.
- Conversation: text input always. Show a microphone button only where the browser has `SpeechRecognition`; support on iPhones is uncertain, so test on the phones that will be used and advertise only the languages rehearsed.
- Consent screen when `awaiting` is `resident_consent`: what the agent understood (each fact, correctable by replying), then each item that would be sent with its source, then **Send** and **Not now**. Send calls the consent route and then `POST /api/queue`.
- Receipt: "Referral received", what was sent, and "the council decides".

## 12. The Devin run (`ctr-cambridge`)

This is the part of the demo where Devin is the subject, and Cognition is in the room, so the evidence has to be real.

1. Once the skill interface and `ctr-oxford` are on `main`, start a **fresh** Devin session (not a subagent that shares your context) with only: the source URL, the `Skill` interface, the fixtures below, and the instruction to add `src/lib/skills/ctr-cambridge.ts` with tests on branch `devin/ctr-cambridge` and open a pull request.
2. Source: https://www.cambridge.gov.uk/council-tax-reduction. For working-age Universal Credit claimants: "you do not usually need to do a separate Council Tax Reduction claim. When you tell DWP you want help with Council Tax, they send us your details automatically. Please contact us if you haven't heard from us and it has been more than six weeks since you applied for Universal Credit."
3. Fixtures (the expected results were worked out from the page by a person, independently of the code):

| Fixture | Expected |
|---|---|
| working age, on UC, 8 weeks since claim, not heard from council | `applies`, kind `follow_up`: chase the council, more than six weeks |
| working age, on UC, 3 weeks since claim, not heard | `applies`, kind `follow_up`: no separate claim usually needed, check again at six weeks |
| working age, on UC, weeks missing | `needs_fact` `uc_weeks_since_claim` |
| pension age | `needs_review` |
| age `"unsure"` | `needs_review` |
| every `ctr-oxford` fixture | unchanged |

4. Save the evidence under `devin/ctr-cambridge/`: `run.json` (`sessionUrl`, `startedAt`, `finishedAt`, `sourceUrl`, `prUrl`, `commit`, `reviewedBy`, `reviewedAt`), `diff.patch` from `git show`, and `test-output.txt` from the real test run. Copy these from the real run. Don't write any of them by hand. If you can't get the session link, leave it `null`.
5. The skill ships registered but disabled. A human teammate reviews the pull request against the council page and sets `reviewedBy`. The enable route refuses without it.
6. On stage the console's Devin panel replays the saved run (source page, files written, tests passing, pull request) with the label "Pre-run today at HH:MM, replayed". Then the operator clicks Enable, which calls the real route, and the Cambridge case continues through the real skill.

## 13. The café (stretch)

`src/lib/forecast/` holds a pure `forecast(ledger, scenario)` that reproduces the table in section 6 exactly; test those four balances for both columns. `/cafe/[caseId]` shows the timeline with payroll marked and the gap in red, one deferral proposal (rent from day 4 to day 12), the owner's approval, and a creditor view with Accept and Decline. Acceptance moves the same rent event; it stays payable. A decline keeps the baseline. Use the labels from section 9. If this isn't green by 13:40, stop and move to the deck and the backup video.

## 14. Owners and task cards

Owners are PLAN.md's. Edit only your own paths. Add the cards to the board with `hk add <id> "<card>" --after <dep>`.

| Owner | Paths |
|---|---|
| @om | `src/lib/agent/`, `src/app/resident/` |
| @tudor | `src/lib/skills/`, `devin/` |
| @abhi | `src/app/console/`, `src/app/api/`, `src/lib/store.ts`, seed data, Vercel and the database, `globals.css`, Tailwind config, the shared shell (UI owner) |
| @sanjiv | `src/lib/forecast/`, `src/app/cafe/`, then the deck, backup video, Q&A sheet and submission |

| Id | Owner | After | Done when |
|---|---|---|---|
| `t0-scaffold` | @abhi | none | App at the repo root, `check` and `smoke` scripts, hello-world on Vercel |
| `t0-contracts` | @om with @abhi | none | Section 5 committed as `contracts/types.ts`, section 6 as `contracts/fixtures.ts` |
| `t1-design` | @abhi | none | `.hackathon/DESIGN.md` says `Status: LOCKED` |
| `t2-store-api` | @abhi (P2: @sanjiv) | `t0-contracts` | Section 9 and the API table work in memory and on Neon; reset works |
| `t2-skills` | @tudor | `t0-contracts` | Three skills pass the section 7 fixtures |
| `t2-agent` | @om | `t0-contracts` | `runTurn` passes Amina's lines in scripted mode, then live; the consent refusal is tested |
| `t3-resident` | @om | `t1-design`, `t2-store-api` | Section 11 works on a phone in two languages |
| `t3-console-panel` | @abhi | `t1-design`, `t2-store-api` | Layer 1: steps 1 to 4 of the demo run on the hosted URL |
| `t3-devin-run` | @tudor | `t2-skills` | Section 12's evidence saved, pull request reviewed by a person |
| `t4-devin-panel` | @abhi | `t3-devin-run`, `t3-console-panel` | Step 5 of the demo runs |
| `t4-console-map` | @abhi (P1) | `t3-console-panel` | Layer 2 |
| `t5-choreography` | @abhi (P1) | `t4-console-map` | Layer 3, in the table's order, as far as the clock allows |
| `t4-cafe` | @sanjiv | `t0-contracts` | Section 13, by 13:40 or cut |
| `t4-autoplay` | @sanjiv | `t2-agent` | A script posts the seeded lines through the real routes with pauses, for rehearsal and the backup video |
| `t5-voice` | @om | `t3-resident` | Microphone input works on the rehearsal phone, or it is hidden |
| `t5-readme` | @sanjiv | none | README: how to run, the env names, real and simulated |

## 15. Working rules

- **Branch:** `main`, small commits, each prefixed with the task id. Before every push: `git pull --rebase --autostash`, then `npm run check`. Vercel deploys `main`, so a red push breaks the demo for everyone. Never force-push.
- **Shared files:** `contracts/`, `package.json`, the env list, and the theme belong to @abhi. If you need a change, write one line (`hk log "ASK @abhi: ..."`) and code against what exists until it lands.
- **Until the scaffold is on `main`:** don't scaffold your own app. Read this file, plan your first task, and pull every few minutes.
- **Tests:** only for skills, the forecast and the server-side refusals in section 8. Everything else is covered by `npm run smoke` and a walk through the hosted demo.
- **Subagents:** use them for independent, well-specified pieces with files that don't overlap. A subagent can't see your context, so give it the sections of this file it needs, its file list and its done condition. Read its diff before you merge it. Never run two on the same files.
- **Secrets:** environment variables only: `OPENAI_API_KEY`, `OPENAI_MODEL`, `DATABASE_URL`, `NEXT_PUBLIC_MAPBOX_TOKEN`, `AGENT_MODE`. Never commit a key. Keep names in `.env.example`. If a key you need is missing, build against scripted mode or the in-memory store and tell your human.
- **Mocks:** mark every hardcode, seed and mock with a `FAKE:` comment. The README's simulated list is built from them.
- **Reporting:** lead with what changed and what is next. One line when blocked, with the exact error.

## 16. Honesty rules and cut order

These hold for the code, the screen and anything you write for the pitch:

- Use the labels in section 9 exactly. Never "approved", "eligible", "family helped", "business saved" or "money recovered".
- Every amount on screen comes from a skill or the forecast engine.
- Everything simulated is labelled where it appears: Demo Council, the households, the café and its ledger, the creditor, scripted mode, and the replayed Devin run.
- No real council logos, and no real person, business or address.
- A colour never changes before the event that justifies it has been stored.

If you are behind, cut in this order: voice, then the café, then layer 3, then layer 2, then the Devin panel's animation (keep the diff, tests and Enable). The agent loop, `ctr-oxford`, consent, the queue and layer 1 always stay.

## 17. Things only a human can do

- [ ] Record a decision on P1, P2 and P3, and assign the task cards.
- [ ] OpenAI API key in Vercel and in each Devin session's secrets.
- [ ] Vercel project on this repo, with Neon Postgres added from the Marketplace for `DATABASE_URL`.
- [ ] A Mapbox public token, if P1 goes ahead. The free tier covers 50,000 map loads a month.
- [ ] Review the Cambridge pull request against the council's page and set `reviewedBy`.
- [ ] Ask the organisers whether a judge may use their own phone in the browser.
- [ ] Pitch deck, backup video with sound, and the BuilderBase submission by 15:30.

Background, if you want it: `git show origin/codex/frontline:FRONTLINE_AGENT.md` and `git show origin/codex/frontline:FRONTLINE_PRODUCT_SPEC.md`.
