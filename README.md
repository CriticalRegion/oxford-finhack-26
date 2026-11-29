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
- [`/resident/case-ctr-001`](http://localhost:3000/resident/case-ctr-001): resident conversation and consent.
- [`/cafe/case-cafe-001`](http://localhost:3000/cafe/case-cafe-001): café forecast and proposal; add `?role=creditor` for the simulated creditor.

Hosted: https://oxford-finhack-26.vercel.app

## Environment

All settings are optional locally.

| Variable | Purpose and behavior when unset |
| --- | --- |
| `GEMINI_API_KEY` | Enables the Gemini live provider. With no Gemini or OpenAI key, turns use scripted mode. `GOOGLE_API_KEY` is also accepted as a Gemini key. |
| `GEMINI_MODEL` | Selects the Gemini model; defaults to `gemini-3.8-flash`. |
| `OPENAI_API_KEY` | Enables the OpenAI live provider when no Gemini key is set. Gemini takes precedence when both are set. |
| `OPENAI_MODEL` | Selects the OpenAI model; defaults to `gpt-5.4-mini`. |
| `OPENAI_BASE_URL` | Optional OpenAI-compatible endpoint; unset uses the OpenAI client default. |
| `AGENT_MODE` | Set to `scripted` to force scripted turns; otherwise live mode is attempted when a key is present. A failed live call falls back to scripted mode. |
| `DATABASE_URL` | Neon Postgres connection; without it, the store is in memory. This works locally but Vercel functions do not share that memory. |
| `NEXT_PUBLIC_MAPBOX_TOKEN` | Enables satellite imagery beneath the console map; without it the console draws OpenStreetMap footprints on a dark background. |

The turn response reports `mode`; autoplay prints it and the console labels scripted turns.

## Scripts

- `npm run check` runs type generation, typecheck, tests and a production build.
- With the app running, `npm run smoke` walks the household and café paths through HTTP routes and resets state. Use `BASE_URL=https://... npm run smoke` for a hosted app; it resets that app's state too.
- With the app running, `node scripts/autoplay.mjs` plays fixture lines through the HTTP routes with pauses and resets state first. Options: `--case <id>`, `--lang en|es|ar`, `--pause <ms>`, `--no-reset`, and `--no-approve`; `BASE_URL` selects the app. Defaults are `case-ctr-001`, `en`, and 2500 ms.

## How it works

- A turn records the resident's message and proposes facts with evidence from their words (`src/lib/agent/toolbox.ts`).
- Enabled skills check those facts and determine what may help; the model does not decide the skill result (`src/lib/skills/`).
- The agent asks for missing facts, prepares drafts, requests consent, and can log a skill gap or hand a case to a person (`src/lib/agent/`).
- `draftAction` takes a skill's own draft, so the model cannot write its title, body or amount (`src/lib/agent/toolbox.ts`).
- `applySubmit` refuses a queue write without consent covering current drafts, returning 409 through the queue route (`src/lib/agent/transitions.ts`).
- A second turn on the same case is refused while the case lock is held (`src/lib/store.ts`).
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
| `POST /api/queue` | Send consented drafts to the internal review queue. |
| `POST /api/queue/:id/approve` | Record caseworker review of a queue item. |
| `POST /api/forecast` | Calculate a business case forecast, optionally with a scenario. |
| `POST /api/skills/:id/enable` | Enable a skill with a named reviewer. |
| `POST /api/reset` | Restore seeded cases and skill state. |

## What is real and what is simulated

**Real in the prototype**

- The Oxford Council Tax Reduction skill uses [Oxford's published page](https://www.oxford.gov.uk/benefits-support/who-can-claim), and the single-person discount skill uses [GOV.UK](https://www.gov.uk/council-tax/who-has-to-pay). The payment arrangement uses officer discretion and has no published source link. These skills are pure functions with tests (`src/lib/skills/skills.test.ts`); they identify what may help, and the council decides.
- The agent tool loop and server-side refusals are implemented and tested (`src/lib/agent/agent.test.ts`). Consent gates the internal caseworker queue (`src/lib/agent/transitions.ts`).
- Queue drafts carry a rule version and a source URL when one exists; payment arrangements have a null source (`src/lib/skills/util.ts`, `src/components/SourceLink.tsx`). The queue labels are “Referral received” and “Referral received · reviewed by caseworker”.
- The Cambridge Council Tax Reduction skill (`src/lib/skills/ctr-cambridge.ts`) uses [Cambridge's published page](https://www.cambridge.gov.uk/council-tax-reduction). Its run record, diff, test output and pull request link are in `devin/ctr-cambridge/`. It ships disabled, and `run.json` has no named reviewer. Cambridge is out of the demo: `case-cam-001` is a test fixture, not a seeded case. The recorded Devin panel is behind `/console?devin=1`.
- The cash forecast arithmetic is tested against the fictional ledger table (`src/lib/forecast/forecast.test.ts`).
- The street outlines are OpenStreetMap footprints, credited in the data and console (`public/data/cowley-buildings.geojson`, `src/app/console/map/CityMap.tsx`).

**Simulated or not integrated**

- Cases, signals, personas, amounts, the café and its ledger are synthetic (`contracts/fixtures.ts`, `contracts/types.ts`); Demo Council is fictional (`src/app/resident/strings.ts`).
- The twelve simulation households and their lines are invented (`contracts/fixtures.ts`, `src/app/console/sim/personas.ts`, `src/app/console/sim/Simulation.tsx`).
- Scripted mode uses pattern matching rather than language understanding (`src/lib/agent/scripted.ts`). Rehearsal lines are synthetic (`contracts/fixtures.ts`, `scripts/smoke.mjs`, `scripts/autoplay.mjs`); Spanish and Arabic are plain translations not yet checked by a native speaker (`src/app/resident/strings.ts`).
- Map building heights are illustrative, not surveyed (`src/app/console/map/buildings.ts`). The Devin panel replays a recorded run, not a live session (`src/app/console/devinRuns.ts`); Cambridge tests use a fictional context and reviewer (`src/lib/skills/ctr-cambridge.test.ts`, `src/lib/skills/ctr-cambridge.demo.test.ts`).
- There is no authentication; console and creditor roles use query parameters (`src/app/console/ConsoleApp.tsx`, `src/app/cafe/[caseId]/page.tsx`). A referral is a write to an internal queue, not an external submission (`src/lib/agent/transitions.ts`).
- The creditor is simulated and the proposal is not sent outside the app (`src/app/api/cases/[id]/proposal/route.ts`). There is no telephony, OCR, email or SMS integration.

**Not built yet**

- No live-model turn has been verified end to end yet.
- The satellite imagery path has not been verified with a token.

## Team

Built at Oxford FinHack, 29 Nov 2026, by @abhi, @om, @tudor, @sanjiv with Devin sessions.
