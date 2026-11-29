# Frontline

Frontline is a prototype AI caseworker for money emergencies using synthetic households, not a live council service. It is intended for a council revenues and benefits team, with a fictional Demo Council applying a subset of Oxford's published rules.

## Run it

Use Node 22.18 or newer; autoplay imports a TypeScript fixture directly.

```sh
npm ci
cp .env.example .env.local
npm run dev
```

Open [the case list](http://localhost:3000/) or [the console](http://localhost:3000/console). The resident and café links shown on the case list do not yet have pages.

Hosted: see .hackathon/PLAN.md (set when the Vercel deploy lands)

## Environment

All settings are optional locally.

| Variable | Purpose and behavior when unset |
| --- | --- |
| `OPENAI_API_KEY` | Enables live OpenAI turns; without it, turns use scripted mode. |
| `OPENAI_MODEL` | Selects the live model; defaults to `gpt-5.4-mini`. |
| `AGENT_MODE` | Set to `scripted` to force scripted turns; otherwise live mode is attempted when a key is present. A failed live call falls back to scripted mode. |
| `DATABASE_URL` | Neon Postgres connection; without it, the store is in memory. This works locally but Vercel functions do not share that memory. |
| `NEXT_PUBLIC_MAPBOX_TOKEN` | Intended for satellite imagery on the console map; that is not wired yet, so the token is not currently used. The console draws OpenStreetMap building footprints without it. |

The turn response reports `mode`, and autoplay prints it. The current console does not display the mode.

## Scripts

- `npm run check` runs type generation, typecheck, tests and a production build.
- With the app running, `npm run smoke` walks the demo path through HTTP routes and resets state. Use `BASE_URL=https://... npm run smoke` for a hosted app; it resets that app's state too.
- With the app running, `node scripts/autoplay.mjs` plays fixture lines through the HTTP routes with pauses and resets state first. Options: `--case <id>`, `--lang en|es|ar`, `--pause <ms>`, `--no-reset`, and `--no-approve`; `BASE_URL` selects the app. Defaults are `case-ctr-001`, `en`, and 2500 ms.

## How it works

- A turn records the resident's message and proposes facts with evidence from their words (`src/lib/agent/toolbox.ts`).
- Enabled skills check those facts and determine what may help; the model does not decide the skill result (`src/lib/skills/`).
- The agent asks for missing facts, prepares drafts, requests consent, and can log a skill gap or hand a case to a person (`src/lib/agent/`).
- `draftAction` takes a skill's own draft, so the model cannot write its title, body or amount (`src/lib/agent/toolbox.ts`).
- `applySubmit` refuses a queue write without consent covering current drafts, returning 409 through the queue route (`src/lib/agent/transitions.ts`).
- A second turn on the same case is refused while the case lock is held (`src/lib/store.ts`).
- Enabling a skill requires a named reviewer (`src/app/api/skills/[id]/enable/route.ts`).

| Route | Purpose |
| --- | --- |
| `POST /api/agent/turn` | Send a resident message. |
| `GET /api/cases` | List case summaries and skills. |
| `GET /api/cases/:id` | Read a case, including events and drafts. |
| `POST /api/cases/:id/consent` | Record or decline consent for drafts. |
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
- The Cambridge Council Tax Reduction skill (`src/lib/skills/ctr-cambridge.ts`) uses [Cambridge's published page](https://www.cambridge.gov.uk/council-tax-reduction). Its run record, diff, test output and pull request link are saved in `devin/ctr-cambridge/`. It ships disabled, and the enable route refuses until `run.json` names a reviewer; at the time of writing it does not.
- The cash forecast arithmetic is tested against the fictional ledger table (`src/lib/forecast/forecast.test.ts`).

**Simulated or not integrated**

- Cases, signals, personas, amounts and the café ledger are synthetic (`contracts/fixtures.ts`, `contracts/types.ts`); Demo Council is fictional.
- Scripted mode uses pattern matching rather than language understanding (`src/lib/agent/scripted.ts`). Rehearsal lines are synthetic (`contracts/fixtures.ts`, `scripts/smoke.mjs`, `scripts/autoplay.mjs`); the Spanish and Arabic lines are plain translations not yet checked by a native speaker (`contracts/fixtures.ts`).
- There is no authentication; the console's caseworker view uses a query parameter (`src/app/console/ConsoleApp.tsx`). A referral is only a write to an internal queue, not an external submission (`src/lib/agent/transitions.ts`).
- The creditor response is simulated (`src/app/api/cases/[id]/creditor-response/route.ts`). There is no telephony, OCR, email or SMS integration.

**Not built yet**

- Resident and café pages, satellite imagery under the map footprints, and the Devin panel.
- A scripted-mode indicator on the current console.

## Team

Built at Oxford FinHack, 29 Nov 2026, by @abhi, @om, @tudor, @sanjiv with Devin sessions.
