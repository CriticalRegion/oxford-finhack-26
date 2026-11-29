# Plan (event section by /hackathon:setup, plan by /hackathon:kickoff)
## Event
- Name / dates: Devin Hackathon: Oxford FinHack, Sun 29 Nov 2026, 08:30–18:30, Oxford Edge, 37 St Giles
- Deadline (local): 16:00
- Brief / theme: Build FinTech products using Devin; audience mixes business students, finance enthusiasts and engineers
- Sponsor or required tech: Cognition (Devin, the AI software engineer); access given on the day
- Judging criteria (weights): unknown
- Submission requirements (video, repo, live URL, pitch length): unknown
- Team (handle: skills, usage-window start): @sanjiv (CriticalRegion), Tudor (Tizzle1, unconfirmed handle), Om (Infosuii, UCL CS), Abhi (abhit-7); skills and windows unknown
- Links (Devpost, Discord, docs): https://www.chch.ox.ac.uk/events/devin-hackathon-oxford-finhack , RSVP https://luma.com/nz33orcg
## Plan
Chosen: **Om's agent-first Frontline** — `.hackathon/ref/FRONTLINE_AGENT.md` is the source of truth (case model, statuses, audit rules and seeded figures from `.hackathon/ref/FRONTLINE_PRODUCT_SPEC.md`).

- One-line pitch: Frontline is an AI caseworker for money emergencies — when a council flags a missed payment, one agent talks to the household in their own language, works out *every* route of help that applies (not just the one that triggered the case), drafts the paperwork, and hands a human a package to approve.
- Demo path (3-5 steps a judge will see):
  1. **The signal.** Command centre shows Demo Council's flagged cases. Open `case-ctr-001`: one missed council-tax instalment. Status **New**.
  2. **The conversation.** A judge (or teammate) is the resident on a phone/second window, picks Arabic or Spanish, and types/speaks freely: *"my hours were cut, I started Universal Credit, my husband moved out in September."* The agent panel shows facts appearing in English with the resident's own words as evidence, and skills being checked live.
  3. **The curveball → the thing a form would miss.** The side remark lights up **single-person discount** alongside Council Tax Reduction; the agent asks only the 1-2 questions that unlock skills, then explains each finding with rule version + public source link.
  4. **Consent → queue → approve.** Resident sees exactly what will be shared and agrees. Caseworker opens one case with three drafted items, approves. Status **Referral received**, full audit trail.
  5. **Devin earns its keep.** A Cambridge resident, same agent: before = "no skill for this council, logged as a skill gap, sent for review"; after enabling the Devin-written Cambridge skill (diff + passing tests + session link on screen) = Cambridge's genuinely different route. (Stretch, only if green by 13:40: the café — £1,200 short becomes £400 at payday, later shortfall still shown.)
- Stack (chosen once, no mid-event rewrite): **Next.js 15 App Router + TypeScript + Tailwind, deployed on Vercel.** Agent = OpenAI API with tool calling (`gpt-4o-mini`/`gpt-4.1-mini`), tools exactly as in FRONTLINE_AGENT.md. Skills = plain TS functions + `vitest`. Voice = browser Web Speech API only (zero-config, Chrome; text is always the primary path). State = one module `src/lib/store.ts` behind an interface: seeded in-memory by default, Neon Postgres (`@neondatabase/serverless`, raw SQL, no ORM) when `DATABASE_URL` is set. **No SQLite** — it does not persist on Vercel. No ORM, no auth library, no component library.
- Scaffold command (official starter/generator): `npx create-next-app@latest . --ts --tailwind --app --eslint --src-dir --import-alias "@/*" --use-npm` (run once by @abhi at repo root; if it refuses on conflicts, scaffold into `web/` and that becomes the app root). Then `npm i openai @neondatabase/serverless zod && npm i -D vitest`.
- Mocked, not integrated (FAKE:): `FAKE:` every council signal and persona (Amina/Oxford, the Cambridge resident, Café No. 21 and its ledger); `FAKE:` "Demo Council" branding, no real council logos or names on screen; `FAKE:` the creditor/landlord role (a human clicks accept); `FAKE:` any external submission — the referral is an internal queue write only; `FAKE:` the Devin Cambridge session is **pre-run and cached** in `devin/` (diff, test output, session link), a live run started at 0:00 is a bonus never the demo; `FAKE:` no auth — role is a query param (`?role=caseworker`); `FAKE:` no telephony, no OCR, no email/SMS.
- Owners (directory -> @name):
  - `src/lib/agent/`, `src/app/resident/` (the loop, tools, conversation, languages) -> **Om**
  - `src/lib/skills/`, `src/lib/skills/*.test.ts`, `devin/` (skill interface impls + tests + Devin Cambridge run) -> **Tudor**
  - `src/app/console/`, `src/app/api/`, `src/lib/store.ts`, seed data, Vercel + DB -> **@abhi**
  - `src/lib/forecast/`, `src/app/cafe/`, then deck, backup video, Q&A sheet, submission -> **@sanjiv**
- UI owner (only they change the theme; runs /hackathon:design): **@abhi**. Nobody else edits `globals.css`, `tailwind.config`, or the shared shell.
- Contracts (shared ids, schemas, API shapes -> contracts/): **`contracts/types.ts` committed by Om + @abhi before anyone builds (M1).** Everything below is frozen; changes go through @abhi.
  - Types: `FactKey`, `Facts`, `ActionDraft`, `SkillResult` and `Skill` exactly as in FRONTLINE_AGENT.md §"Skill interface"; `Case { id, councilId, subject, status, signal, facts, events[] }`; statuses `New | Assessing | Awaiting response | Needs review | Action recorded | Closed`, with the screen label **Referral received** on a successful queue write.
  - Ids: councils `demo-oxford`, `demo-cambridge`. Cases `case-ctr-001` (Oxford household), `case-cam-001` (Cambridge household), `case-cafe-001` (Café No. 21). Skills `ctr-oxford`, `single-person-discount`, `payment-arrangement`, `ctr-cambridge` (Devin), `cafe-deferral`. Fact keys `council`, `liable_for_bill`, `age_band`, `on_universal_credit`, `adults_in_home`, `income_dropped`, `other_debts`.
  - Agent tools (server-enforced, one case scope): `get_case`, `propose_facts`, `list_skills`, `check_skill`, `run_forecast`, `draft_action`, `request_consent`, `submit_for_review`, `note_for_caseworker`, `handoff_to_human`, `log_skill_gap`.
  - API: `POST /api/agent/turn {caseId, message, lang} -> {reply, facts[], skillResults[], drafts[], awaiting}`; `GET /api/cases`; `GET /api/cases/:id`; `POST /api/cases/:id/consent {draftIds[]}`; `POST /api/queue` (server refuses without consent); `POST /api/queue/:id/approve`; `POST /api/forecast {caseId, scenario?}`; `POST /api/skills/:id/enable`. All amounts integer pence, GBP.
  - Every `SkillResult` that applies must carry `sourceUrl` + `version`; the UI never renders a figure that didn't come from a skill or the forecast engine.
- Design: .hackathon/DESIGN.md — 10 lines by @abhi by **11:45**, locked before any screen. Dark console (case list + agent working panel side by side, big type for the projector), light resident portal. Status always has visible text, never colour alone.
- Dev command / local URL: `npm run dev` -> http://localhost:3000 (console `/console`, resident `/resident/case-ctr-001`, café `/cafe/case-cafe-001`)
- Live URL: https://oxford-finhack-26.vercel.app (console /console?role=caseworker, resident /resident/case-ctr-001). Vercel Hobby + Neon (DATABASE_URL set). No auto-deploy: @abhi redeploys main from the CLI. No model key on Vercel yet, so hosted turns run in scripted mode.
- Milestones (clock time, deadline 16:00, **hard feature stop 14:30**):
  - [ ] **11:40 M1** scaffold pushed, `contracts/types.ts` committed, Vercel URL live with a seeded case list. Nobody writes feature code before this.
  - [ ] **12:45 M2 vertical slice (the one that must exist):** text conversation on the hosted URL -> facts confirmed -> `ctr-oxford` applies -> consent -> referral visible in the caseworker queue -> **Referral received**.
  - [ ] **13:40 M3** `single-person-discount` + `payment-arrangement` live (the curveball works), Devin Cambridge pre-run cached in `devin/`, skill-gap log visible, café forecast if it's ready. Second language rehearsed.
  - [ ] **14:30 FEATURE STOP.** First full green run end to end, no code after this except demo-breaking bugs.
  - [ ] **14:45 M4 backup video recorded with sound** (@sanjiv), full 5 minutes, uploaded.
  - [ ] **15:15** two rehearsals + Q&A sheet done (start from FRONTLINE_AGENT.md §Q&A; add "how we'd add it" lines for voice, OCR, outbound calls, real council integration).
  - [ ] **15:30** submitted (official close 16:00).
- Cut order if behind: priority-4 skills, then priority-3 (deposit-at-risk), then the café, then voice (keep text). **The agent loop, `ctr-oxford`, consent and the queue always stay.**
- Human-only, do now (blocked everything last time): OpenAI API key in Vercel env; Vercel project + Neon Postgres from the Marketplace (`DATABASE_URL`); Devin org access + start the Cambridge session early and save the link/diff/tests; confirm with organisers whether a judge may use their own phone in the browser.
## Cut list (not building)

| Cut | Why | How we'd add it (for the Q&A sheet) |
|---|---|---|
| Oxford 3D/street map view | Pure polish, eats the whole afternoon | Swap the case list for a map layer; same case-select interaction |
| Voice (Web Speech) if flaky at 13:40 | Text is the primary path and demos the same intelligence | Browser STT/TTS already stubbed behind the same turn API |
| Outbound phone calls | Telephony adapter + approvals | Twilio/Vapi behind the same contact flow |
| Document/bill photo → facts | OCR is a deep hole | Vision model call feeding `propose_facts` |
| Deposit-at-risk / Gazette insolvency claim (priority 3) | Second-order to the core loop | It's just another skill against the same interface |
| Debt adviser handoff, broadband social tariff (priority 4) | Signposts only, low demo value | Two more skills, half an hour each |
| Real auth / roles / accounts | Zero demo value, real cost | NextAuth + a role column on the case |
| Real council or DWP submission | Needs an integration and a signed council | Adapter behind `submit_for_review` |
| SQLite / any ORM / migrations | Doesn't persist on Vercel; setup tax | Already abstracted behind `src/lib/store.ts` |
| Scam alerts, inter-business debt loops, loan recomputation, live onboarding of any council a judge names | MAIN_IDEA_3 breadth; roadmap, not today | Each is a skill; the agent's own gap log picks the order |
| Multi-creditor / partial offers on the café | Spec says one creditor in release 1 | Loop the same deferral flow |
