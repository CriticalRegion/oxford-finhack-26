# DESIGN.md — Frontline

Status: LOCKED 11:52
UI owner: @abhi
Revisions: none

## Who and the job

A council caseworker on the late shift, and the household on the other end of a missed-payment letter. The caseworker's job: see what the agent found, check where it came from, approve or refuse. The resident's job: say what happened in their own language and decide what gets shared.

**The one thing a judge must see in 10 seconds:** the resident's own sentence, in Arabic or Spanish, sitting next to the English fact it produced and the rule that fact unlocked — with a version number and a public source link. Not a chatbot: an evidence trail.

## Screens

Two screens. `/cafe` is a stretch and reuses the resident tokens and components exactly (same light ground, same consent/receipt blocks, forecast numbers only from the forecast engine).

### 1. `/console` — the duty desk (dark, 1920×1080, no scroll)

Job: one operator-facing board where every claim on screen can be traced to an event. Three layers; layer 1 is the whole screen, layer 2 puts the satellite map behind it and floats the right panel, layer 3 only animates what an event justifies.

```
┌────────────────────────────────────────────────────────────────────────────────┐
│ Frontline · Demo Council              4 flagged   1 agent working   09:41     │
│ Synthetic cases on a real map. No real household or business is shown.        │  ← always visible, muted, 15px
├──────────────────────┬─────────────────────────────┬───────────────────────────┤
│ CASES (280px)        │ CONVERSATION (fluid)        │ AGENT (560px, floats on   │
│                      │ English, as the agent reads │ the map in layer 2)       │
│ ▌case-ctr-001        │ it                          │                           │
│ │ Household case     │                             │ ▌Understand               │
│ │ ● Missed payment   │ 09:38  Resident             │ │ Find                    │
│ │ Oxford · Cowley Rd │ "my hours were cut, I       │ │ Ask                     │
│                      │  started Universal Credit"  │ │ Act                     │
│  case-cam-001        │  ╷                          │ │ Consent                 │
│  Household case      │  ╵ ar: «ساعات عملي قُلّصت»   │ │ Hand over               │
│  ● Agent working     │                             │                           │
│  Cambridge           │ 09:38  Agent                │ FACTS                     │
│                      │ "Thanks. Does anyone else   │ ┌ income_dropped  yes ──┐ │
│  case-cafe-001       │  over 18 live with you?"    │ │ "my hours were cut"   │ │
│  Café case           │                             │ └───────────────────────┘ │
│  ○ Referral received │                             │ ┌ adults_in_home  1 ────┐ │
│                      │                             │ │ "my husband moved out │ │
│ ── Resident link ──  │                             │ │  in September"        │ │
│ ▓▓▒▓ QR  (190px)     │                             │ └───────────────────────┘ │
│ /resident/case-ctr-  │                             │                           │
│ 001                  │                             │ SKILLS                    │
│                      │                             │ ctr-oxford      found     │
│                      │                             │ single-person   found     │
│                      │                             │ payment-arr.    waiting   │
│                      │                             │   on other_debts          │
│                      │                             │ ctr-cambridge   n/a       │
│                      │                             │                           │
│                      │                             │ CASEWORKER TRAY           │
│                      │                             │ Council Tax Reduction     │
│                      │                             │ rule 2025-26 · source ↗   │
│                      │                             │ [ Approve ]               │
│                      │                             │ Single person discount    │
│                      │                             │ rule 2025-26 · source ↗   │
│                      │                             │ [ Approve ]               │
│                      │                             │ ── Devin: ctr-cambridge ──│
│                      │                             │ Pre-run today 09:05,      │
│                      │                             │ replayed · 2 files, 6     │
│                      │                             │ tests pass · session ↗    │
│                      │                             │ [ Enable skill ]          │
└──────────────────────┴─────────────────────────────┴───────────────────────────┘
```

- Primary action label: **Approve** (per tray item). Secondary: **Enable skill** (Devin panel), **Refuse**.
- Status tags, text always, never colour alone — exact strings: `Missed payment` (New), `Agent working` (Assessing, Awaiting response), `Referral received` (Needs review), `Reviewed by caseworker` (Action recorded). Case-list and map tags use a 8px dot plus the words; green outline = Referral received, solid green = Reviewed by caseworker.
- Layer 2: map fills the viewport, agent panel floats over its right side with the one shadow; footprint tags read `Household case` / `Café case`, never a number or a business name. Attribution `© OpenStreetMap contributors` + Mapbox's own, bottom left, 13px muted. No token → building footprints on the ink ground; screen still works.
- Empty: case list `No flagged cases. POST /api/reset to load the demo council.` Agent panel before the first turn: `Nothing said yet. Open the resident link on a phone — the QR is on the left.`
- Loading: the six steps render greyed with the current one unmarked; `Waiting for the resident` under the active step. No spinners, no skeleton shimmer.
- Error: a 15px hairline-bordered line at the top of the panel — `Lost the case feed. Retrying every second.` (poll failure) / `Approve failed. Nothing was sent. Try again.` Tray buttons stay enabled.
- Honesty: `Demo Council`, `Synthetic cases…` and `Pre-run today HH:MM, replayed` are permanent, not toggles.

### 2. `/resident/[caseId]` — the phone (light, 390×844 first)

```
┌───────────────────────────────┐
│ Demo Council                  │
│ Case ref CTR-001              │
│ ┌────┬────┬────┐              │
│ │ EN │ ES │ AR │  ← 48px tall │
│ └────┴────┴────┘              │
├───────────────────────────────┤
│  Demo Council flagged one     │
│  missed council tax payment.  │
│  Tell me what happened and    │
│  I'll check what help you can │
│  get.                         │
│                               │
│         ┌─────────────────────┤
│         │ my hours were cut   │
│         └─────────────────────┤
│                               │
│  Thanks. Does anyone else     │
│  over 18 live with you?       │
│                               │
├───────────────────────────────┤
│ [ Type your answer      ] [→] │
│ This is a demo. No real       │
│ council sees this.            │
└───────────────────────────────┘

CONSENT (awaiting = resident_consent)   RECEIPT
┌───────────────────────────────┐  ┌───────────────────────────────┐
│ Check this before it's sent   │  │ ● Referral received           │
│                               │  │                               │
│ What I understood             │  │ Demo Council has your case.   │
│ · Your hours were cut         │  │ Sent: Council Tax Reduction,  │
│ · You get Universal Credit    │  │ single person discount,       │
│ · One adult in the home       │  │ payment arrangement.          │
│ Reply to correct anything.    │  │                               │
│                               │  │ Case ref CTR-001. The council │
│ What would be sent            │  │ decides. Nobody has decided   │
│ · Council Tax Reduction       │  │ yet.                          │
│   rule 2025-26 · source ↗     │  │                               │
│ · Single person discount      │  └───────────────────────────────┘
│   rule 2025-26 · source ↗     │
│                               │
│ [        Send         ]       │
│ [       Not now       ]       │
└───────────────────────────────┘
```

- Primary action label: **Send**. Secondary: **Not now**.
- Arabic: `dir="rtl"` + `lang="ar"` on the page root, logical properties only (`ms-`/`me-`/`ps-`/`pe-`/`text-start`), the send chevron mirrors, tracking 0, line-height 1.7, Arabic-Indic digits nowhere — one digit system (Western) and `<bdi>` around `CTR-001` and any `%`/`£`.
- Empty: the opening agent message above *is* the empty state.
- Loading: the agent bubble shows `Working on it` with three static dots filling one at a time (the only looped motion on the page, and it is live).
- Error: under the input — `That didn't send. Your text is still here. Tap send again.` Send never clears the field until the turn is stored.
- Mic button appears only if `SpeechRecognition` exists, labelled `Speak instead`.

## Direction

A council night-shift duty desk read off satellite imagery: cold ink ground, warm-neutral paper type, and **colour means status only — nothing else on the screen is coloured**. Boldness goes in one place: the **evidence thread** — the resident's verbatim sentence in its own script, hairline-tethered to the English fact chip it produced and the rule version that consumed it. Everything else is quiet: hairlines, one shadow, two weights.

## Tokens

| Token | Hex | Role | Contrast |
|---|---|---|---|
| `ink` | `#0C1626` | console ground, resident text | — |
| `ink-raise` | `#16263C` | panels floating over the map, chips | — |
| `paper` | `#F3F6FA` | console primary text; resident ground is `#FBFAF7` | 15.6:1 on ink |
| `muted` | `#9FB0C6` dark / `#4A5A70` light | labels, source links, attribution | 7.5:1 / 6.8:1 |
| `signal-red` | `#F4604F` dark / `#B3261E` light | Missed payment | 5.7:1 / 6.3:1 |
| `signal-amber` | `#F0B429` dark / `#8A5A00` light | Agent working | 9.7:1 / 5.7:1 |
| `signal-green` | `#3DD68C` dark / `#0F6B46` light | Referral received (outline), Reviewed by caseworker (solid) | 9.7:1 / 6.3:1 |

- Typefaces: **Archivo** (variable, weights 400/500 only) for everything Latin — UI, numbers, the big projector type. **IBM Plex Sans Arabic** (400/500) for `lang="ar"`, a family actually drawn for Arabic. Both via `next/font/google` in `src/app/layout.tsx` with `display: "swap"` and CSS variables; Plex Arabic is referenced only in the `[lang="ar"]` rule so Latin screens don't pay for it. No mono face: tabular figures come from `font-variant-numeric: tabular-nums` on Archivo.
- Type scale (1.25, projector-weighted): 13 / 15 / 18 / 22 / 28 / 40 / 56. Body 15 (resident 18), labels 13 sentence case — never all-caps, never tracked out. Line-height 1.5 body, 1.2 display, 1.7 Arabic body.
- Spacing scale (4px grid): 4 / 8 / 12 / 16 / 24 / 32 / 48 / 64. Panel padding 24, chip padding 8/12, list row height 64 everywhere in one list.
- Radius: 3px chips and tags, 8px panels and buttons, 0 on map footprint tags. Border: 1px `rgba(243,246,250,.10)` hairline on dark, `rgba(12,22,38,.12)` on light.
- Shadow: exactly one — `0 12px 32px rgba(4,10,20,.55)`, used only by the agent panel floating over the map. None on light.
- Motion: one moment. On `facts_proposed`, the quoted phrase lifts out of the transcript and lands as a fact chip — `transform: translateY(8px)` → `0` with opacity 0 → 1, 240ms `cubic-bezier(.2,.8,.2,1)`, one chip at a time from the 500ms event queue. Skill chips flip with the same curve. Nothing else animates; `@media (prefers-reduced-motion: reduce)` renders the end state immediately.

## Components

No component library (PLAN.md). Tailwind utilities plus the tokens below; shared primitives live in `src/components/` and nobody but @abhi edits the theme files.

- Both screens: `StatusTag` (dot + exact label text), `SourceLink` (`rule 2025-26 · source ↗`, muted, underlined on hover/focus).
- `/console`: `CaseRow`, `Transcript` + `EvidenceQuote` (verbatim original-script line under the English), `StepRail` (six steps, current one marked by a solid paper bar, not a colour), `FactChip`, `SkillChip` (found / waiting on `<fact>` / needs review / not applicable — words, with weight 500 for found), `TrayItem` (+ Approve), `DevinPanel`, `QrPanel`, `Disclaimer`, `MapLayer`.
- `/resident/[caseId]`: `LangPicker` (48px targets), `Bubble`, `Composer`, `ConsentSheet`, `Receipt`.

## Bans

Decorative gradients, glassmorphism, coloured glows, emoji as icons or status, identical card grids, sparkles for AI. Plus: no warm-cream + serif + terracotta; no near-black with one acid-green accent; no all-caps tracked eyebrow labels; no `A · B · C` meta strings except the one real `rule · source` pair; no monospace for small labels; no `→` glued to button text (the chevron is an icon in the composer, not in a label); no `transition-all` or `hover:scale`; no `animate-pulse` on anything not live; no spinners or skeleton shimmer; no second shadow; no pill-shaped everything; no "approved", "eligible", "helped", "saved", "recovered"; no exclamation marks; no amount that didn't come from a skill or the forecast engine.

## Demo moment

Centre of the console, in the agent panel: the resident's Arabic/Spanish sentence appears in the transcript, the phrase lifts and lands as `adults_in_home 1`, and `single-person-discount` flips to **found** with `rule 2025-26 · source ↗` beside it — a route nobody asked about, caught from a side remark, with its receipt. Then red drains to green on the footprint only after `item_approved` is stored.

## Generated-default review (one line)

Cut the acid-green-on-near-black console and the all-caps tracked labels; made colour mean status *only* (so the agent panel has no accent hue at all), replaced the AI-sparkle/glow treatment of "the agent is thinking" with the verbatim-quote evidence thread, and swapped Inter/Geist for Archivo + a real Arabic family.

## Tokens block — paste into `src/app/globals.css` (scaffold didn't exist at lock time)

Tailwind v4: keep `@import "tailwindcss";` at the top, then this. If the scaffold turns out to be Tailwind v3, drop the `@theme` block and map the same variables in `tailwind.config.ts` under `theme.extend.colors`.

```css
@import "tailwindcss";

:root {
  --ink: #0c1626;
  --ink-raise: #16263c;
  --paper: #f3f6fa;
  --paper-warm: #fbfaf7;
  --muted: #4a5a70;
  --hairline: rgba(12, 22, 38, 0.12);
  --signal-red: #b3261e;
  --signal-amber: #8a5a00;
  --signal-green: #0f6b46;
  --radius-chip: 3px;
  --radius-panel: 8px;
  --shadow-float: 0 12px 32px rgba(4, 10, 20, 0.55);
  --ease: cubic-bezier(0.2, 0.8, 0.2, 1);
}

/* the console and anything else on the ink ground */
.on-ink,
[data-surface="ink"] {
  --muted: #9fb0c6;
  --hairline: rgba(243, 246, 250, 0.1);
  --signal-red: #f4604f;
  --signal-amber: #f0b429;
  --signal-green: #3dd68c;
  background: var(--ink);
  color: var(--paper);
}

@theme inline {
  --color-ink: var(--ink);
  --color-ink-raise: var(--ink-raise);
  --color-paper: var(--paper);
  --color-paper-warm: var(--paper-warm);
  --color-muted: var(--muted);
  --color-signal-red: var(--signal-red);
  --color-signal-amber: var(--signal-amber);
  --color-signal-green: var(--signal-green);

  --font-sans: var(--font-archivo), ui-sans-serif, system-ui, sans-serif;
  --font-arabic: var(--font-plex-arabic), var(--font-archivo), sans-serif;

  --text-xs: 0.8125rem;   /* 13 */
  --text-sm: 0.9375rem;   /* 15 */
  --text-base: 1.125rem;  /* 18 */
  --text-lg: 1.375rem;    /* 22 */
  --text-xl: 1.75rem;     /* 28 */
  --text-2xl: 2.5rem;     /* 40 */
  --text-3xl: 3.5rem;     /* 56 */

  --spacing: 0.25rem;     /* 4px grid: use 1,2,3,4,6,8,12,16 */
  --radius-chip: 3px;
  --radius-panel: 8px;
  --shadow-float: 0 12px 32px rgba(4, 10, 20, 0.55);
}

html {
  font-family: var(--font-sans);
  font-variant-numeric: tabular-nums;
  background: var(--paper-warm);
  color: var(--ink);
  -webkit-font-smoothing: antialiased;
}

body { line-height: 1.5; }

[lang="ar"] {
  font-family: var(--font-arabic);
  letter-spacing: 0;
  line-height: 1.7;
}

:focus-visible {
  outline: 2px solid currentColor;
  outline-offset: 2px;
}

@media (prefers-reduced-motion: reduce) {
  *, *::before, *::after {
    animation-duration: 0.01ms !important;
    transition-duration: 0.01ms !important;
  }
}

@keyframes fact-land {
  from { opacity: 0; transform: translateY(8px); }
  to   { opacity: 1; transform: none; }
}
.fact-land { animation: fact-land 240ms var(--ease) both; }
```

Font loading — `src/app/layout.tsx`:

```ts
import { Archivo, IBM_Plex_Sans_Arabic } from "next/font/google";

const archivo = Archivo({
  subsets: ["latin"],
  weight: ["400", "500"],
  display: "swap",
  variable: "--font-archivo",
});
const plexArabic = IBM_Plex_Sans_Arabic({
  subsets: ["arabic"],
  weight: ["400", "500"],
  display: "swap",
  variable: "--font-plex-arabic",
});
// <html className={`${archivo.variable} ${plexArabic.variable}`}>
```

Status: LOCKED
