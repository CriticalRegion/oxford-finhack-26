# Frontline

Frontline is a prototype AI caseworker for money emergencies using synthetic households, not a live council service. It is intended for a council revenues and benefits team, with a fictional Demo Council applying a subset of Oxford's published rules.

## Run it

Use Node 22.18 or newer; autoplay imports a TypeScript fixture directly.

```sh
npm ci
cp .env.example .env.local
npm run dev
```

Local pages:

- [`/`](http://localhost:3000/): front door.
- [`/console?role=caseworker`](http://localhost:3000/console?role=caseworker): duty desk and caseworker view.
- [`/resident/case-ctr-001`](http://localhost:3000/resident/case-ctr-001): resident conversation, consent, "Your plan", an inbox of messages from Demo Council and a control to report a suspicious message (`src/app/resident/Inbox.tsx`).
- [`/cafe/case-cafe-001`](http://localhost:3000/cafe/case-cafe-001): café forecast and proposal; add `?role=creditor` for the simulated creditor.
- [`/home/case-ctr-001`](http://localhost:3000/home/case-ctr-001): resident dashboard (status, next instalment, messages, plan, links to the assistant, the self-check and Commons); the console QR code points here (`src/app/home/`).
- [`/check`](http://localhost:3000/check): resident self-check using household skills; answers are not stored or sent.
- [`/commons`](http://localhost:3000/commons): scam-warning activity and an overview of synthetic street business debt loops.
- [`/commons/loops`](http://localhost:3000/commons/loops): synthetic street businesses and invoices; debts in a loop can cancel without money moving, using a tested netting function.

Hosted: https://oxford-finhack-26.vercel.app

## Environment

All settings are optional locally.

| Variable | Purpose and behavior when unset |
| --- | --- |
| `GEMINI_API_KEY` | Enables the Gemini live provider. With no Gemini or OpenAI key, turns use scripted mode. `GOOGLE_API_KEY` is also accepted as a Gemini key. |
| `GEMINI_MODEL` | Selects the Gemini model; defaults to `gemini-3.8-flash`. |
| `GEMINI_THINKING_LEVEL` | Gemini thinking level; defaults to `low`. |
| `OPENAI_API_KEY` | Enables the OpenAI live provider when no Gemini key is set. Gemini takes precedence when both are set. |
| `OPENAI_MODEL` | Selects the OpenAI model; defaults to `gpt-5.4-mini`. |
| `OPENAI_BASE_URL` | Optional OpenAI-compatible endpoint; unset uses the OpenAI client default. |
| `AGENT_MODE` | Set to `scripted` to force scripted turns; otherwise live mode is attempted when a key is present. A failed live call falls back to scripted mode. |
| `DATABASE_URL` | Neon Postgres connection; without it, the store is in memory. This works locally but Vercel functions do not share that memory. |
| `ELEVENLABS_API_KEY` / `ELEVENLABS_KEY` | Either key enables synthetic voice playback of stored agent replies. Without both, Listen stays hidden. |
| `ELEVENLABS_VOICE_ID` | Optional voice override; defaults to ElevenLabs stock voice `EXAVITQu4vr4xnSDxMaL`. |
| `ELEVENLABS_MODEL` | Optional voice model; defaults to `eleven_flash_v2_5`. |
| `NEXT_PUBLIC_MAPBOX_TOKEN` | Enables satellite imagery beneath the console map; without it the console draws OpenStreetMap footprints on a dark background. |

The turn response reports `mode`; autoplay prints it and the console labels scripted turns.

## Scripts

- `npm run check` runs type generation, typecheck, tests and a production build.
- With the app running, `npm run smoke` walks the household, café and messaging paths through HTTP routes and resets state. Use `BASE_URL=https://... npm run smoke` for a hosted app; it resets that app's state too.
- With the app running, `node scripts/autoplay.mjs` plays fixture lines through the HTTP routes with pauses and resets state first. Options: `--case <id>`, `--lang en|es|ar`, `--pause <ms>`, `--no-reset`, and `--no-approve`; `BASE_URL` selects the app. Defaults are `case-ctr-001`, `en`, and 2500 ms.

## How it works

- A turn records the resident's message and proposes facts with evidence from their words (`src/lib/agent/toolbox.ts`).
- Enabled skills check those facts and determine what may help; the model does not decide the skill result (`src/lib/skills/`).
- The agent asks for missing facts, prepares drafts, requests consent, and can log a skill gap or hand a case to a person (`src/lib/agent/`).
- The three exits are resident self-service, a council decision on a draft, or handover to a person. `debt-advice.ts` and `broadband-social-tariff.ts` return `self_help` actions and are enabled by default; the agent excludes those steps from drafts, consent and the queue (`src/lib/agent/state.ts`, `toolbox.ts`).
- `draftAction` takes a skill's own draft, so the model cannot write its title, body or amount (`src/lib/agent/toolbox.ts`).
- `applySubmit` refuses a queue write without consent covering current drafts, returning 409 through the queue route (`src/lib/agent/transitions.ts`).
- A per-case lock also covers consent, queue submission and caseworker review (`src/app/api/_lib/http.ts` and the route handlers); a second turn on the same case is refused while the case is busy.
- The voice route speaks only stored agent replies, not arbitrary supplied text (`src/app/api/voice/speak/route.ts`).
- The message hub records in-app messages and scam reports as case events. Its "schedule" is a button the operator presses, not a scheduler; there is no SMS or email delivery.
- Enabling a skill requires a named reviewer (`src/app/api/skills/[id]/enable/route.ts`).
- The simulated café creditor cannot respond before the owner agrees to the proposal, or respond twice (`src/app/api/cases/[id]/creditor-response/route.ts`).

| Route | Purpose |
| --- | --- |
| `POST /api/agent/turn` | Send a resident message. |
| `GET /api/cases` | List case summaries and skills. |
| `GET /api/cases/:id` | Read a case, including events and drafts. |
| `POST /api/cases/:id/consent` | Record or decline consent for drafts. |
| `POST /api/cases/:id/proposal` | Record the café owner's agreement to a simulated rent deferral proposal. |
| `POST /api/cases/:id/creditor-response` | Record a simulated café creditor response. |
| `POST /api/cases/:id/messages` | Record an in-app council message for one case. |
| `POST /api/messages/broadcast` | Record a message across cases, skipping cases that remain busy. |
| `POST /api/cases/:id/scam-report` | Record a resident's suspicious-message report. |
| `POST /api/queue` | Send consented drafts to the internal review queue. |
| `POST /api/queue/:id/approve` | Record caseworker review of a queue item. |
| `POST /api/forecast` | Calculate a business case forecast, optionally with a scenario. |
| `POST /api/skills/:id/enable` | Enable a skill with a named reviewer. |
| `POST /api/reset` | Restore seeded cases and skill state. |
| `GET /api/voice/speak` | Report whether voice playback is configured. |
| `POST /api/voice/speak` | Speak one stored agent reply for a case. |

## What is real and what is simulated

**Real in the prototype**

- The Oxford Council Tax Reduction skill uses [Oxford's published page](https://www.oxford.gov.uk/benefits-support/who-can-claim), and the single-person discount skill uses [GOV.UK](https://www.gov.uk/council-tax/who-has-to-pay). The payment arrangement uses officer discretion and has no published source link. These skills are pure functions with tests (`src/lib/skills/skills.test.ts`); they identify what may help, and the council decides.
- The agent tool loop and server-side refusals are implemented and tested (`src/lib/agent/agent.test.ts`). Consent gates the internal caseworker queue (`src/lib/agent/transitions.ts`).
- Queue drafts carry a rule version and a source URL when one exists; payment arrangements have a null source (`src/lib/skills/util.ts`, `src/components/SourceLink.tsx`). The queue labels are “Referral received” and “Referral received · reviewed by caseworker”.
- The Cambridge Council Tax Reduction skill (`src/lib/skills/ctr-cambridge.ts`) uses [Cambridge's published page](https://www.cambridge.gov.uk/council-tax-reduction). Its run record, diff, test output and pull request link are in `devin/ctr-cambridge/`. It ships disabled, and `run.json` has no named reviewer. Cambridge is out of the demo: `case-cam-001` is a test fixture, not a seeded case. The recorded Devin panel is behind `/console?devin=1`.
- The cash forecast arithmetic is tested against the fictional ledger table (`src/lib/forecast/forecast.test.ts`).
- The street outlines are OpenStreetMap footprints, credited in the data and console (`public/data/cowley-buildings.geojson`, `src/app/console/map/CityMap.tsx`).
- The console's Council impact pop-out counts work from stored cases and events; minutes per intake and staff cost per hour are editable assumptions, not measurements (`src/app/console/ConsoleApp.tsx`, `Workload.tsx`).
- The `/check` self-check uses household skill functions; Commons uses tested deterministic netting for synthetic business debt loops (`src/app/check/CheckApp.tsx`, `src/app/commons/`, `src/lib/commons/netting.test.ts`).

**Simulated or not integrated**

- Cases, signals, personas, amounts, seeded `nextInstalmentDue` dates, the café and its ledger are synthetic (`contracts/fixtures.ts`, `contracts/types.ts`); Demo Council is fictional (`src/app/resident/strings.ts`).
- The twelve simulation households and their lines are invented (`contracts/fixtures.ts`, `src/app/console/sim/personas.ts`, `src/app/console/sim/Simulation.tsx`).
- Scripted mode uses pattern matching rather than language understanding (`src/lib/agent/scripted.ts`). Rehearsal lines are synthetic (`contracts/fixtures.ts`, `scripts/smoke.mjs`, `scripts/autoplay.mjs`); Spanish and Arabic are plain translations not yet checked by a native speaker (`src/app/resident/strings.ts`).
- Listen uses an ElevenLabs synthetic stock voice for agent replies when configured; microphone input uses the browser's speech recognition when available (`src/components/voice/`, `src/app/resident/useSpeech.ts`).
- Languages: the dashboard, the assistant and `/check` have English, Spanish and Arabic labels and share one language choice (`src/app/home/copy.ts`, `src/app/resident/copy.ts`, `src/app/check/copy.ts`). The Spanish and Arabic text is machine-written and has not been checked by a speaker. Text the server writes (message bodies, drafted item titles, self-help steps, rule text) stays in English and is labelled as such. Commons is English only. No other languages are offered.
- The `/check` self-check runs household skills independently of the case's skill-state settings (`src/app/check/CheckApp.tsx`).
- Commons businesses and invoices are synthetic, and owners' agreement to cancel a loop is simulated (`src/lib/commons/seed.ts`, `src/app/commons/CommonsApp.tsx`).
- Map building heights are illustrative, not surveyed (`src/app/console/map/buildings.ts`). The Devin panel replays a recorded run, not a live session (`src/app/console/devinRuns.ts`); Cambridge tests use a fictional context and reviewer (`src/lib/skills/ctr-cambridge.test.ts`, `src/lib/skills/ctr-cambridge.demo.test.ts`).
- There is no authentication; console and creditor roles use query parameters (`src/app/console/ConsoleApp.tsx`, `src/app/cafe/[caseId]/page.tsx`). A referral is a write to an internal queue, not an external submission (`src/lib/agent/transitions.ts`).
- The creditor is simulated and the proposal is not sent outside the app (`src/app/api/cases/[id]/proposal/route.ts`). There is no telephony, OCR, email or SMS integration.
- Message delivery is in-app only; there is no automatic scheduler (`src/app/api/messages/broadcast/route.ts`, `src/app/console/MessagesDialog.tsx`).

**Not built yet**

- Satellite imagery was not checked in this local worktree without a Mapbox token.

## Team

Built at Oxford FinHack, 29 Nov 2026, by @abhi, @om, @tudor, @sanjiv with Devin sessions.
