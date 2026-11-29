# Frontline: pitch pack (t5-pitch)

Draft by @sanjiv's session, 12:00 Sun 29 Nov 2026. Built from `.hackathon/PLAN.md`, `MASTER_PROMPT.md`, the board log and `FRONTLINE_MARKET_PITCH.md`. Lines marked **[verify]** or **[if built]** must be checked or cut before anyone says them on stage.

Format on the day: 5 minutes to pitch, 3 minutes of questions. Judges: a startup founder and two investors. Criteria: Problem & Insight 25%, Application of AI 20%, Prototype & Execution 20%, Commercial Potential 20%, Pitch & Clarity 15%.

## Tagline (10 words or fewer)

**Councils flag who is struggling. Frontline handles what happens next.**

Alternative: One missed payment. One conversation. Every route of help, reviewed.

## Submission summary (2-3 sentences, for BuilderBase)

Frontline is an AI caseworker for money emergencies. When a council flags a missed council-tax payment, one agent talks to the household in their own language, checks every route of help the council's published rules allow, drafts the paperwork and hands a caseworker a package to review; nothing is sent without the resident's consent and nothing is decided without a person. Devin turns a second council's published rules into tested code for human review, which is how the product reaches the next council.

## 60-second pitch

**Problem.** Council tax arrears in England are at a record £6 billion. Councils already know which households have missed a payment. What they send next is a reminder letter, in English, about one debt. The household's real situation, hours cut, a new Universal Credit claim, a partner who moved out, never reaches anyone who could act on it.

**Solution.** Frontline is the conversation that follows the missed payment. One agent talks to the resident in their own language, turns what they say into facts tied to their own words, and checks every help route the council publishes, not only the one that triggered the case. It asks only the questions that unlock a route, drafts each request, and shows the resident exactly what would be shared.

**Demo moment.** A resident says, in Arabic, that her husband moved out in September. A form about Council Tax Reduction would never ask. Frontline finds the single-person discount next to it, and the caseworker receives one case with three drafted items, each with its rule version and its public source, or "officer discretion" where no published rule exists. The screen says "Referral received", because the council decides.

**Why now.** Models can now hold this conversation in any language, but they must not decide who gets help. So the rules are reviewed, tested code, and Devin writes that code from a council's public scheme page for a person to review. Adding a council becomes a pull request.

## Description (under 250 words)

Frontline is an AI caseworker for money emergencies, built for a council's revenues and benefits team.

When the council flags a missed council-tax instalment, one agent opens a conversation with the household in English, Spanish or Arabic. It proposes structured facts, each tied to the person's own words, and checks every enabled skill for that council: Council Tax Reduction, the single-person discount, a payment arrangement. It asks only the questions that unlock a skill, one at a time, then shows the resident what it understood and exactly what would be sent. With consent, the package goes to a caseworker queue in English, each item carrying its rule version and its public source where one exists. A caseworker reviews every item.

The limits are enforced in code, not in the prompt. Skills are reviewed, tested, pure functions that decide whether a rule applies; the model never decides eligibility and never writes an amount. Nothing reaches the queue without recorded consent. Anything the agent cannot help with is logged as a skill gap.

Devin closes that gap. For a second council, Devin read the published scheme page and wrote the skill and its tests on a branch; a teammate reviewed the pull request before it could be enabled **[if built: confirm the Cambridge run is on main with a named reviewer]**.

This is a prototype. The council ("Demo Council"), households, signals and ledger are synthetic and labelled on screen. The rules are real: they come from Oxford City Council's, Cambridge City Council's and GOV.UK's public pages.

## Deck (8 slides, 5 minutes)

| # | Time | Slide | Say |
|---|---|---|---|
| 1 | 0:00 | Title: Frontline. Tagline. "Prototype with synthetic households" | "Councils already know which households have missed a payment. What they lack is a way to reach each one in time, in their own language." |
| 2 | 0:25 | The problem, two numbers with sources | Council tax arrears in England: a record £6bn, up from £3.5bn before the pandemic. Councils spent £2.9bn on temporary accommodation in 2025/26, with 135,580 households in it. A missed instalment is the earliest signal a council gets; today it triggers a letter about one debt. |
| 3 | 1:00 | The insight | The help exists and the rules are public. The failure is the step between "flagged" and "a caseworker has a complete case". That step is a conversation, and it is where things a form never asks about come out. |
| 4 | 1:20 | Live demo (2 minutes): console and a phone | Signal on the console. Resident speaks on the phone in Arabic or Spanish. Facts appear in English with her words as evidence. Skills flip one by one; the single-person discount appears from a side remark. One question, then consent. Caseworker tray: three items, each with its rule version and source link (the payment arrangement says officer discretion). "Referral received", then "reviewed by caseworker". |
| 5 | 3:20 | Devin: the second council **[if built]** | Same agent, a Cambridge resident: "no skill for this council", logged as a gap. Devin's run: the source page, the diff, the passing tests, the pull request, the reviewer's name. Enable. The same resident now gets Cambridge's route, which differs from Oxford's. If not built: show the skill-gap log and say this is the queue Devin works from. |
| 6 | 3:55 | What the AI does and does not do | Does: understand free speech in three languages, pick what to check and what to ask, draft the hand-over. Does not: decide eligibility, write an amount, send anything without consent. Those are refusals in code, with tests. |
| 7 | 4:20 | Who buys it and the pilot | Buyer: a council's revenues and benefits team. Pilot: one council, one benefit, one caseworker team, a fixed number of referrals, measured against the council's current outreach on referrals completed and caseworker time per case. No price yet; we need the procurement route first. |
| 8 | 4:45 | What is real, what is simulated, the ask | Real: the published rules, the tested skills, the agent loop and its refusals, consent, the caseworker queue, Devin's code and tests. Simulated and labelled: the council, the households, the data feed. Ask: one conversation with a council revenues team. |

Sources for slide 2 (put the links on the slide):
- £6bn arrears, up from £3.5bn: Policy in Practice, 4 Mar 2026, citing the government's council tax collection statistics. https://policyinpractice.co.uk/blog/future-proofing-council-tax-support-for-lgr-and-the-2027-policy-reset/ (page read 29 Nov 2026)
- £2.9bn on temporary accommodation April 2025 to March 2026, and 135,580 households: Crisis, 17 Sep 2026. https://www.crisis.org.uk/about-us/crisis-media-centre/council-spend-on-temporary-accommodation-reaches-a-record-29-billion/ (page read 29 Nov 2026)
- **[verify]** LGA funding gap of £2.0bn in 2026/27 rising to £7.0bn in 2028/29: the LGA page refused an automated read today. Open it in a browser before using the figure, or leave it out. https://www.local.gov.uk/about/news/councils-warn-ps7bn-funding-black-hole-threatening-local-services-three-years
- **[verify]** "LIFT works with more than 100 councils": not found on the page read today. Check Policy in Practice's own site before saying a number.

Do not say: any saving per case, any number of households helped, any price, "approved", "eligible", "family helped", "money recovered". Do not imply a partnership with Oxford or Cambridge councils; the demo applies their public rules under a fictional "Demo Council".

## Demo runbook (for the presenter)

1. Before going on: `POST /api/reset` on the hosted URL (or `BASE_URL=<hosted> npm run smoke`, which ends with a reset). Console open at `/console` on the projector, the resident page on the phone.
2. Speak or type Amina's first line in the rehearsed language. Let the console's paced events play; do not talk over the single-person discount appearing.
3. Answer the one or two questions, press Send on the consent screen, then review the three items on the console.
4. If the live model stalls, the turn falls back to scripted mode. **[if built: the console's "Scripted mode" badge is not on main at 12:00]** Say so either way: "that turn ran on our deterministic fallback".
5. If the venue network fails: play the backup video. To re-record it: `BASE_URL=<url> node scripts/autoplay.mjs --lang ar --pause 2500` with the console on screen.

## Q&A sheet

| Question | Answer |
|---|---|
| Who buys this? | A council's revenues and benefits team, or its prevention lead. The procurement route and budget line are not confirmed; that is the first thing to learn in a first meeting. |
| What here is real? | The rules (public pages, linked on every item), the skills and their tests, the agent loop, the server-side refusals, consent, the queue, the Devin-written code and tests. Simulated and labelled: the council, households, signals, and the data feed. There is no login; the role is a URL parameter. A referral is a write to our own queue, not a submission to a council system. |
| Doesn't Policy in Practice's LIFT do this? | LIFT helps councils identify households from their data. Frontline is the follow-up conversation and the caseworker hand-over. We see it as complementary and would test that with a council rather than assume it. |
| What if the model gets it wrong? | It cannot decide anything. A skill, which is reviewed code with tests, decides whether a rule applies; where a case falls outside a skill it returns "needs review" for a caseworker. The model cannot write a title, a body or an amount, and a caseworker reviews every item. |
| Who is accountable for a wrong answer? | The council's caseworker. Every item shows the rule version and source it came from. |
| Why would a resident trust it? | In a pilot the council would brand and host it, and tell residents to check contact through the council's own channels. It never asks for a password, a code or a payment. |
| Data protection? | The council is the controller. A pilot needs a data protection impact assessment before any real household is contacted. Today there is no real personal data in the system. |
| Why Devin? | Every council publishes its own scheme. Devin reads the public page and writes the skill and tests; a person reviews the pull request and only then can it be enabled. The agent's own skill-gap log tells us which rules to write next. |
| How does it scale to the next council? | One reviewed skill per rule. The agent, console and queue do not change. |
| What does it cost? | Not quoted. Running cost per conversation is a few small-model calls; we have not measured it today. |
| Why not just a better form? | A form asks about the debt that triggered it. The single-person discount in the demo came from a remark no Council Tax Reduction form asks for. |
| What happens in a crisis? | If someone says they are at risk of harm, the agent stops and hands off to a person. |
| How would you add voice calls, document photos, real submission? | Each sits behind an existing seam: telephony in front of the same turn API, a vision call feeding the same fact proposal, an adapter behind the queue write. None is built. |
| What would you measure in a pilot? | Referrals completed, caseworker time per completed case, and downstream application completion. Not money saved; we cannot claim that from a demo. |

## Still needs a human

- [ ] Build the slides from the table above (8 slides) and export a PDF.
- [ ] Record the backup video with sound by 14:45, on the hosted URL once it exists.
- [ ] Have a native speaker read the Spanish and Arabic lines before they are spoken on stage.
- [ ] Check the two **[verify]** figures or cut them.
- [ ] Submit on BuilderBase by 15:30: hosted URL, GitHub URL, deck, the summary above.
