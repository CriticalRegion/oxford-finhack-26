# Main idea 3: FRONTLINE — one collapse, one city, four minutes

**Status:** Abhi's chosen direction (10:17, Sun 29 Nov 2026). It builds on [`MAIN_IDEA_2.md`](MAIN_IDEA_2.md) (which keeps the sourced facts and Q&A) and combines Frontline (A38), Last Orders (A39), Antibody (MAIN_IDEA_1), Commons (A6), Union (A4), Domino (A11) and Precedent (A12).

**Build rule:** the core is Om's [`FRONTLINE_PRODUCT_SPEC.md`](https://github.com/CriticalRegion/oxford-finhack-26/blob/codex/frontline/FRONTLINE_PRODUCT_SPEC.md) (branch `codex/frontline`), unchanged. **Everything else in this file is added only after the core works**, in the order given in "Layers".

## One sentence
Frontline is a council's financial emergency service: when a shock hits a city, it sees every household and small business caught in it and acts — calls them in their language, fixes the forecast, files the claim, stops the scam — with a human approving every step.

## The unit: council area, told through one street
- **Product unit = one council area** (e.g. Oxford City Council). The council is the buyer; Council Tax Reduction rules are set per council; an insolvency hits customers and suppliers across a whole city.
- **Story unit = one street.** Judges can't feel "Oxford" in four minutes; they can feel ten lit homes and one shockwave.
- **Not town/region:** a town isn't a consistent legal unit, and county councils don't run Council Tax Reduction in two-tier areas. National (~300 councils) is the roadmap, one council at a time via Devin.
- **The demo is a camera move:** Oxford map → zoom into one street → zoom back out to the district → UK map.

## The story: one shock causes everything
One event drives every beat, so the demo reads as one story, not a list of features.

| Time | Beat | From | What happens |
|---|---|---|---|
| 0:00 | **The city wakes up** | Commons (A6) | Oxford at night, neighbourhoods as soft clusters of light. Zoom into one street. Judges scan a QR code; homes light up as their phones join (each phone gets a labelled synthetic account and bills). |
| 0:30 | **The shock** | Antibody + Domino (A11) | A real Gazette insolvency notice (replayed, labelled) for a retailer. A **red shockwave** runs down the street along the money links; every phone that paid that company turns red: "You're owed £X — claim by [date]", with a drafted claim (optional: cites similar real ombudsman decisions, Precedent A12). |
| 1:15 | **The ripple hits the café** | Last Orders (A39) | The collapsed company owed No. 21 money; payroll is now £1,200 short. Landlord, supplier, HMRC respond on judges' phones; forecast replays: **Payroll covered in forecast** (later shortfall shown honestly). |
| 2:15 | **The scammers arrive** | Union (A4) | Fake "administrator refund" texts hit one judge's phone. They tap *Scam*; every home on the street flashes **protected**. *(Unverified: a source showing scammers target collapse victims — find one before using this line.)* |
| 2:45 | **The family on the edge** | Frontline core | No. 12 was already behind and just lost a deposit. A judge does the session in their language; screening against Oxford's real Council Tax Reduction route; **Referral received**. |
| 3:30 | **Green street → city → country** | Devin | Every light turns green with "time to help". Zoom out: other streets hit by the same shock; the command centre lists the district's cases by urgency. **A judge names any UK council**; Devin reads its real Council Tax Reduction page and writes the rules and tests; a new council lights up on the UK map. Line: *"We don't need a sales team to reach 300 councils. Devin builds each one."* |
| 4:15 | Close + trust | | 10 seconds on: human approves every action, evidence and policy version on every decision, audit trail, consent. |

## Layers (add only after the core passes Om's acceptance tests, in this order)
| # | Layer | Cost | Notes |
|---|---|---|---|
| L1 | One timeline that fires all events from the single shock + red shockwave animation | Low–medium | Turns the existing pieces into one story. |
| L2 | Room joins by QR; phones become homes | Low–medium | Needs a hosted URL the phones can reach + live updates. Bring a spare hotspot. |
| L3 | Council map zoom (Oxford → street → district → UK) | Low–medium | Use real Oxford postcodes/streets. |
| L4 | Antibody beat: Gazette notice → red phones → drafted claims | Medium | Om's stretch No. 30 / W5 / O1 Recall, aimed at the room. |
| L5 | **ElevenLabs voice caseworker** (we have credits): natural Arabic/Spanish voice for No. 12, with a **live English transcript** and answers filling in on the caseworker screen | Medium | Browser version first. |
| L6 | **Frontline phones a judge:** judge enters their number (consent), their real phone rings, the ElevenLabs agent runs the session | +30 min | Needs a Twilio number linked to the agent and **organisers' permission to call judges**. Fallback: L5 in the browser. |
| L7 | **AI negotiates with the landlord out loud:** the agent calls the "landlord" (teammate/judge on speaker), says it's an AI, negotiates rent from day 4 to day 12; nothing is agreed until the owner taps **Approve** | Medium | Replaces one of the three text-link creditors. |
| L8 | Scam immunity beat | Low | Needs a source (see above). |
| L9 | Judge picks any council for Devin | Medium | Cambridge pre-run is the fallback if the live run is slow. |
| L10 | Precedent citations in the claim | Low–medium | Optional. |
| L11 | **Commons debt loops (A6, Abhi's favourite):** small businesses on the street owe each other (the collapse leaves a web of unpaid invoices). Cycle detection finds A owes B, B owes C, C owes A, and the three cancel with **£0 moved**; the lights flow together and the screen shows "£X cleared, £0 moved". Slim version only: no group bargaining, no fake suppliers, no live "Devin builds a power" | Low–medium (~1.5h) | Fits the café ripple. Labelled synthetic data. Do this first of the extras. |
| L12 | **Recompute+ (A13), one sample loan:** AI extracts the terms; deterministic code recomputes every payment; compares with the statement and flags the £ overcharge | Medium (~1.5–2h) | Only if someone is free and the core is stable. The maths is real code, so it is checkable. |

**Not building:** Promise (A25), as there is no reliable way to turn arbitrary T&Cs into monitors, and it is too thin as a hardcoded demo. Full Commons group bargaining is dropped too (needs simulated suppliers).

**Cut order if behind:** L12 → L10 → L7 → L8 → L6 (keep L5 in browser) → L4 → L11 → L2. The core and L1 always stay.

## Credibility (do these regardless)
- **Real public data wherever possible:** The Gazette insolvency notices, Companies House for the collapsed company, real Oxford streets/postcodes. Only bank accounts are synthetic, and labelled.
- **"Doesn't this exist?":** we believe councils already use Policy in Practice's LIFT dashboards to find struggling households (**unverified today — someone check**). Answer: *"Dashboards tell a council who's struggling. Frontline acts."*
- **Who pays (one slide):** the council pays per resolved case; preventing one homelessness case costs far less than temporary accommodation. **Need a sourced figure** (5-minute job).
- **Honest labels (Om's rule):** "Referral received", "Payroll covered in forecast", "Claim drafted". Never "family saved", "business saved" or "money recovered".

## Demo protection
- Full backup video recorded by **14:30**.
- Three rehearsals.
- Spare hotspot for judges' phones.
- Every live part (Devin run, phone call, negotiation) has a labelled pre-run fallback.

## Still to confirm
- Organisers: may we call or text judges? Rules on Devin and Claude Code use; submission format.
- Unverified: refugee move-on period (28 vs 56 days, see MAIN_IDEA_2), LIFT, scam-after-collapse source, homelessness cost figure.
