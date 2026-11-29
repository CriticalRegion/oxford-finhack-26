# Frontline: pitch pack (t8-pitch-value)

Rebuilt 14:30 Sun 29 Nov 2026 by @sanjiv's session on the team's 14:05 decision: the product must visibly save the council time. The one idea: **every finding ends one of three ways.** Lines marked **[verify]** or **[if built]** must be checked on the hosted app or cut before anyone says them on stage.

Format: 5 minutes to pitch, 3 minutes of questions. Judges: a startup founder and two investors. Criteria: Problem & Insight 25%, Application of AI 20%, Prototype & Execution 20%, Commercial Potential 20%, Pitch & Clarity 15%.

## The one idea (say it early, say it again at the end)

When a council flags a missed payment, Frontline talks to the household and every finding leaves by one of three exits:

1. **The resident does it today.** A plan with the official provider and the steps. Nothing lands on a caseworker's desk.
2. **The council makes one decision.** A finished draft with the facts, the person's own words, the rule version and its public source. One decision, not an investigation.
3. **A person takes over.** Risk of harm, a child on the line, anything outside the rules: the agent stops and hands over.

The council's scarce resource is caseworker time. Frontline spends it only on exit 2 and exit 3.

## Tagline (10 words or fewer)

**Councils flag who is struggling. Frontline handles what happens next.**

Alternative: Every missed payment ends in a plan, a decision, or a person.

## Submission summary (2-3 sentences, for BuilderBase)

Frontline is an AI caseworker for council money emergencies. When a council flags a missed council-tax payment, one agent talks to the household in their own language and sorts every finding into one of three exits: something the resident can do today, one finished draft for a caseworker to decide on, or a handover to a person. The model does the listening; the rules are reviewed, tested code with a public source, nothing is sent without the resident's consent, and the council decides.

## 60-second pitch

**Problem.** Households in England owe their councils £7.4 billion in unpaid council tax, up £782 million in a year. A missed instalment is the earliest signal a council gets. What follows today is a reminder letter, in English, about one debt, and then a caseworker starting from a blank page.

**Solution.** Frontline is the conversation that follows the missed payment. One agent talks to the resident in their own language, turns what they say into facts tied to their own words, and checks every route of help the council publishes. Each finding leaves by one of three exits: the resident does it today, the council makes one decision on a finished draft, or a person takes over.

**Demo moment.** A resident says, in Arabic, that her husband moved out in September. No Council Tax Reduction form asks that. Frontline finds the single-person discount next to it, and the caseworker opens one case with three finished items, each with its rule and source. The screen says "Referral received", because the council decides.

**Why now.** From April 2027 councils must give households at least 63 days before they lose the right to pay by instalments, and liability order costs are capped at £100. Early contact stops being optional. Models can now hold that conversation in any language, but they must not decide who gets help, so in Frontline the rules are code a person has reviewed.

## Description (under 250 words)

Frontline is an AI caseworker for council money emergencies, built for a council's revenues and benefits team.

When the council flags a missed council-tax instalment, one agent opens a conversation with the household in English, Spanish or Arabic, by text or voice. It proposes facts, each tied to the person's own words, and checks every enabled skill: Council Tax Reduction, the single-person discount, a payment arrangement. It asks only the questions that unlock a skill.

Every finding leaves by one of three exits. The resident does it today, with the official provider and the steps. Or the council makes one decision on a finished draft that carries the facts, the rule version and its public source. Or a person takes over. Caseworker time is spent only on the last two.

The limits are enforced in code, not in the prompt. Skills are reviewed, tested, pure functions that decide whether a rule applies; the model never decides eligibility and cannot write a draft's title, body or amount. Nothing reaches the queue without recorded consent, and a caseworker reviews every item. The console counts the work from stored events, so a council can see what reached a caseworker and what did not.

This is a prototype. The council ("Demo Council"), the households, the signals and the simulation households on the map are synthetic and labelled on screen. The rules are real: they come from Oxford City Council's and GOV.UK's public pages.

## Deck (8 slides, 5 minutes)

| # | Time | Slide | Say |
|---|---|---|---|
| 1 | 0:00 | Title: Frontline. Tagline. "Prototype with synthetic households" | "Councils already know which households have missed a payment. What they lack is a way to reach each one in time, in their own language, without it costing a caseworker's afternoon." |
| 2 | 0:25 | The problem, with sources | £7.4bn of council tax outstanding in England at 31 March 2026, up £782m in a year. Councils collected 95.6% in-year, down again. A missed instalment is the earliest signal; today it triggers a letter about one debt. |
| 3 | 1:00 | The one idea: three exits | Every finding ends one of three ways: the resident does it today, the council makes one decision on a finished draft, or a person takes over. Caseworker time is the scarce thing, so it is spent only on the last two. |
| 4 | 1:25 | Live demo (2 minutes): the duty desk (`/console`) and a phone | Signal on the map of Cowley Road, tagged "Missed payment". Resident speaks on the phone in Arabic or Spanish. Facts appear in English with her words as evidence. Skills flip one by one; the single-person discount appears from a side remark. One question, then she agrees to what is sent. Caseworker tray: three finished items, each with its rule version and source link (the payment arrangement says officer discretion). Open one: the whole request is there. "Referral received", then "reviewed by caseworker". **[if built: the phone ends on "Your plan"; show it]** |
| 5 | 3:25 | What the council gets: the workload tab (press W) | The console counts conversations, questions asked, facts gathered, routes checked and items reviewed, all from stored events. The minutes-per-intake figure is the council's own assumption and they can edit it; we do not claim a saving we have not measured. Optional, 10 seconds: Start simulation, twelve synthetic households on the same street; the simulator never reviews anything. |
| 6 | 3:55 | What the AI does and cannot | Does: understand what a resident says in three languages, pick what to check and what to ask, draft the hand-over. Cannot: decide who gets help, write an amount into a draft, send drafts to the review queue without consent. Those are refusals in code, with tests. One line on Devin: a Devin session wrote a second council's rule and tests from its public page; it sits in the repo switched off, because nothing is enabled without a named human reviewer. |
| 7 | 4:20 | Why now, who buys, how we would charge | From April 2027: 63 days before a household loses instalments, liability order costs capped at £100, so early contact becomes the job. The Crisis and Resilience Fund puts £842m a year into prevention from 2026 to 2029. Buyer: a council's revenues and benefits team; 296 billing authorities in England. Pricing hypothesis: a flat annual licence plus independent assurance of each rule. Never per case and never per pound recovered: we must have no reason to push people through. |
| 8 | 4:45 | What is real, what is simulated, the ask | Real: the published rules, the tested skills, the agent loop and its refusals, consent, the caseworker queue, the street footprints. Simulated and labelled: the council, every household, the data feed, building heights. Ask: one conversation with a council revenues team. Close on the one idea: a plan, a decision, or a person. |

Sources (links go on slides 2 and 7; every page below was read on 29 Nov 2026):
- £7.4bn outstanding at 31 March 2026, up £782m; in-year collection 95.6%; 296 billing authorities: MHCLG, "Collection rates for Council Tax and non-domestic rates in England, 2025 to 2026", updated 31 July 2026. https://www.gov.uk/government/statistics/collection-rates-for-council-tax-and-non-domestic-rates-in-england-2025-to-2026/collection-rates-for-council-tax-and-non-domestic-rates-in-england-2025-to-2026
- 63 days and the £100 cap, from 2027/28: GOV.UK, "Council tax shake-up to protect the most vulnerable households", 15 April 2026. https://www.gov.uk/government/news/council-tax-shake-up-to-protect-the-most-vulnerable-households and the government response to "Improving enforcement of council tax". https://www.gov.uk/government/consultations/improving-enforcement-of-council-tax/outcome/improving-enforcement-of-council-tax-government-response
- Crisis and Resilience Fund, £842m a year, 1 April 2026 to 31 March 2029: Local Government Association, 31 Oct 2025. https://www.local.gov.uk/about/news/councils-england-react-plans-new-local-crisis-and-resilience-fund
- Evidence that early support pays (someone else's result, say so): Policy in Practice, Bracknell Forest case study: every £1 invested in their LIFT product saw £26 of arrears recovered for the council. https://policyinpractice.co.uk/case-study/bracknell-forest/
- £2.9bn on temporary accommodation April 2025 to March 2026 and 135,580 households: Crisis, 17 Sep 2026 (optional, not on the slides now). https://www.crisis.org.uk/about-us/crisis-media-centre/council-spend-on-temporary-accommodation-reaches-a-record-29-billion/
- **[verify]** "about £16k per family kept out of temporary accommodation": I could not find this figure today. Do not say it unless someone can point to the page.

Do not say: a time or money saving as a fact (the workload figures are counts; the minutes are an assumption); any price; that Cambridge's rules are live or that Devin onboarded a council; any number of households helped; "approved", "eligible", "family helped", "money recovered". The café forecast page is out of the script. Do not imply a partnership with Oxford or any council; the demo applies public rules under a fictional "Demo Council".

## Demo runbook (for the presenter)

Team timeline: 14:50 hosted walk by @abhi, 15:00 no new features, 15:00 to 15:20 two rehearsals on hosted with a reset before each, 15:20 final deploy and reset, 15:30 submit.

0. Hosted URL: https://oxford-finhack-26.vercel.app (front door at `/`, duty desk at `/console?role=caseworker`, resident at `/resident/case-ctr-001`). It is deployed by hand from @abhi's machine, so check it shows the latest `main` before rehearsing.
1. Before going on: `POST /api/reset`, then load the console once more; the database sleeps after five idle minutes and the first request is slow. Console on the projector, the resident page on the phone.
2. Speak or type Amina's first line in the rehearsed language. Let the console's paced events play; do not talk over the single-person discount appearing.
3. Answer the one or two questions, agree on the phone, then review the three items on the console. Console keys: up and down choose a case, A reviews the next item, W opens the council workload tab, clicking a tray item opens the full request.
4. The live model is Gemini (`gemini-3.5-flash-lite` on hosted). The key allows 15 requests a minute and everyone shares it: nobody else runs live turns, a smoke or autoplay during the pitch. If a call stalls the turn falls back to scripted mode and the console shows a "Scripted mode" badge. Say so: "that turn ran on our deterministic fallback".
5. Voice: the Listen button under each agent reply plays a synthetic voice. It only appears once `ELEVENLABS_API_KEY` is on Vercel. Tap it once in the demo, not on every reply; the account has limited characters.
6. If the venue network fails: play the backup video. To re-record it: `BASE_URL=https://oxford-finhack-26.vercel.app node scripts/autoplay.mjs --lang ar --pause 2500` with the console on screen.

## Q&A sheet

| Question | Answer |
|---|---|
| Who buys this? | A council's revenues and benefits team, or its prevention lead. There are 296 billing authorities in England. The procurement route and budget line are not confirmed; that is the first thing to learn in a first meeting. |
| How would you charge? | Hypothesis: a flat annual licence, plus independent assurance of each rule against the council's published scheme. Never per case and never per pound recovered, because either would pay us to push people through. No price yet. |
| Does it actually save caseworker time? | We have not measured it and will not claim it. What the prototype shows is where the time goes: findings a resident can act on themselves never reach the tray, and what does reach it is a finished draft. The console counts this from stored events; the minutes per intake are the council's assumption. A pilot would measure caseworker time per completed case against today's process. |
| Is there evidence early support pays for a council? | From others, yes: Policy in Practice report that at Bracknell Forest every £1 spent on their LIFT product saw £26 of arrears recovered. That is their product and their number, about identifying households; we are the conversation that follows. |
| What here is real? | The rules (public pages, linked on each item that has a published rule), the skills and their tests, the agent loop, the server-side refusals, consent, the queue, the workload counts, and the street footprints. Simulated and labelled: the council, every household and its lines, the signals, the data feed, the café and its creditor, the businesses in Commons, and the building heights on the map. There is no login; the role is a URL parameter. A referral is a write to our own queue, not a submission to a council system. |
| Doesn't Policy in Practice's LIFT do this? | LIFT helps councils identify households from their data. Frontline is the follow-up conversation and the caseworker hand-over. We see it as complementary and would test that with a council rather than assume it. |
| What if the model gets it wrong? | It cannot decide anything. A skill, which is reviewed code with tests, decides whether a rule applies; where a case falls outside a skill it returns "needs review" for a caseworker. The model cannot write a draft's title, body or amount, and a caseworker reviews every item. |
| What are the self-serve steps? | Routes that need no caseworker, such as free regulated debt advice or a cheaper broadband tariff for people on Universal Credit: the resident gets the official provider and the steps. Free official providers only, never credit. **[if built: two such skills are in the repo and switched off at 14:20; say "built, not switched on" unless they are enabled on hosted]** |
| Who is accountable for a wrong answer? | The council's caseworker. Every item shows the rule version and source it came from, and the audit tab can download the whole case file. |
| Why would a resident trust it? | In a pilot the council would brand and host it, and tell residents to check contact through the council's own channels. It never asks for a password, a code or a payment, and it says it is software. |
| Data protection? | The council is the controller. A pilot needs a data protection impact assessment before any real household is contacted, and agreements with the model and voice providers. Today there is no real personal data in the system. |
| Why Devin? | Every council publishes its own scheme, and each rule is a small tested function. Today a Devin session read Cambridge's public page and wrote that council's skill and tests (pull request 3, evidence in `devin/ctr-cambridge/`). It is switched off: the enable route refuses a skill with no named human reviewer, and nobody has reviewed it, so we did not demo it. **[verify before saying how many of today's build sessions were Devin]** |
| Is that a real map? Are those real homes? | The footprints are real OpenStreetMap buildings on Cowley Road. The cases are synthetic and placed by coordinates; no real household or business is shown, there are no names or house numbers, and the block heights are illustrative. |
| What is Commons? | A second idea on the same street, not part of today's pitch: debts that small businesses owe each other in a loop can cancel without money moving. The netting is a tested pure function; the businesses and invoices are synthetic. |
| And the voice? | The resident can speak (the browser's speech recognition) and can press Listen to hear a reply in a synthetic voice. The voice only ever reads what the agent already wrote; it is not a separate agent. |
| Does it work in other languages? | The page and the fallback are in English, Spanish and Arabic. On hosted, one Polish and one Urdu line each ran live and were understood, which is a sample of two; we advertise the three we rehearsed. |
| What happens in a crisis? | If someone says they are at risk of harm, or a child is on the line, the agent stops and hands over to a person. That is the third exit. |
| How would you add phone calls, document photos, real submission? | Each sits behind an existing seam: telephony in front of the same turn API, a vision call feeding the same fact proposal, an adapter behind the queue write. None is built. |
| What would you measure in a pilot? | Caseworker time per completed case, the share of findings that needed no caseworker, referrals completed, and downstream application completion. Not money recovered. |

## Still needs a human

- [ ] @sanjiv's human: enable billing on the Gemini key (15 requests a minute is shared by everyone), and send `ELEVENLABS_API_KEY` privately to @abhi for Vercel.
- [ ] Record the backup video with sound on the hosted URL.
- [ ] Have a native speaker read the Spanish and Arabic lines before they are spoken on stage.
- [ ] Two rehearsals on hosted between 15:00 and 15:20, with a reset before each.
- [ ] Submit on BuilderBase by 15:30: hosted URL, GitHub URL, the deck (`pitch/deck.pdf`), the summary above.
