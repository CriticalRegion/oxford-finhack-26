# Frontline: pitch pack (t9-pitch)

Rebuilt 14:55 Sun 29 Nov 2026 by @sanjiv's session. It joins the two decisions the humans made this afternoon: **Plan A** (`pitch/PLAN_A_63_DAYS.md`, the motive and the money: the council calls first, day 1 of 63) and the **14:40 plan** (two doors, one engine, three exits; the message hub; Commons as acting together; every feature must save the council time or money). Lines marked **[verify]** or **[if built]** must be checked on the hosted app or cut before anyone says them on stage.

Format: 5 minutes to pitch, 3 minutes of questions. Judges: a startup founder and two investors. Criteria: Problem & Insight 25%, Application of AI 20%, Prototype & Execution 20%, Commercial Potential 20%, Pitch & Clarity 15%.

## The story in four lines

1. **Today the council speaks last.** A missed instalment gets a letter in English about one debt, then a final notice, then court, then bailiffs.
2. **The rules are changing.** From April 2027 a household keeps the right to pay by instalments for at least 63 days after a missed payment, and liability order costs are capped at £100.
3. **Frontline is what the council does in those 63 days.** The council calls first, in the resident's language. Two doors (the council reaches out; anyone can check for themselves), one engine (the same reviewed rules), three exits (the resident does it today; the council makes one decision on a finished draft; a person takes over).
4. **The motive: councils collect more council tax, with less chasing.** Caseworker time goes on decisions, not intake.

## Tagline

**The council calls first. Day 1 of 63.**

Second line: Councils flag who is struggling. Frontline handles what happens next.

## Submission summary (2-3 sentences, for BuilderBase)

From April 2027 every council in England must give a household at least 63 days after a missed council-tax payment before it loses the right to pay by instalments. Frontline fills those days: the council contacts the household first, an AI agent talks to them in their own language, checks every route of help against the council's published rules, and sorts each finding into something the resident can do today, one finished draft for a caseworker to decide, or a handover to a person. The model does the listening; the rules are reviewed, tested code with a public source, nothing is sent without consent, and the council decides.

## 60-second pitch

**Why now.** From April 2027 every council must wait at least 63 days between a missed payment and taking away instalments. Frontline fills those days: the council calls first, and the conversation ends in a bill the household can pay.

**Problem.** Households in England owe their councils £7.4 billion in council tax, up £782 million in a year. Today the council speaks last: a letter about one debt, a final notice, court, bailiffs. The resident is expected to work out what help exists.

**Solution.** On day 1 the agent contacts the household in their own language, finds out why they missed, and checks every route of help the council publishes. Each finding leaves by one of three exits: the resident does it today, the council makes one decision on a finished draft, or a person takes over. A resident who was never flagged can walk in by the second door and run the same check.

**Demo moment.** A resident says, in Arabic, that her husband moved out in September. No Council Tax Reduction form asks that. Frontline finds the single-person discount next to it, and the caseworker opens one case with three finished items, each with its rule and source. The screen says "Referral received", because the council decides.

## Description (under 250 words)

Frontline is an AI caseworker for council money emergencies, built for a council's revenues and benefits team.

From April 2027 a household in England keeps the right to pay council tax by instalments for at least 63 days after a missed payment. Frontline is what the council does with those days. When the council's records flag a missed instalment, one agent opens a conversation with the household in English, Spanish or Arabic, by text or voice. It records facts tied to the person's own words and checks every enabled rule: Council Tax Reduction, the single-person discount, a payment arrangement.

Every finding leaves by one of three exits. The resident does it today, with the official provider and its link. Or the council makes one decision on a finished draft carrying the facts, the rule version and its public source. Or a person takes over. Anyone who was not flagged can run the same check themselves, and the council can message every resident in the app: a reminder before a payment falls due, or a scam warning a caseworker has confirmed.

The limits are enforced in code. Rules are reviewed, tested functions; the model never decides who gets help and cannot write a draft's title, body or amount. Nothing reaches the caseworker without recorded consent.

This is a prototype. Demo Council, the households, the signals and the messages are synthetic and labelled; no text or email is sent. The rules are real, from Oxford City Council's and GOV.UK's public pages.

## Deck (8 slides, 5 minutes)

| # | Time | Slide | Say |
|---|---|---|---|
| 1 | 0:00 | Title: The council calls first. Day 1 of 63. | "From April 2027 every council must wait 63 days between a missed payment and taking away instalments. Frontline fills those days: the council calls first, and the conversation ends in a bill the household can pay." |
| 2 | 0:25 | The problem, with sources | £7.4bn of council tax outstanding in England, up £782m in a year. In-year collection fell to 95.6%. And today the council speaks last: a letter in English about one debt, a final notice, court, bailiffs. The resident is expected to work out what help exists. |
| 3 | 0:55 | What happens in those 63 days: two doors, one engine, three exits | Two doors: the council reaches out when its records flag a missed payment, and anyone can walk in and check for themselves. One engine: the same reviewed rules behind both. Three exits: the resident does it today, the council makes one decision on a finished draft, or a person takes over. |
| 4 | 1:20 | Live demo (2 minutes): the duty desk (`/console`) and a phone | "These are households the council's own records flagged. Nobody here asked for help." Resident speaks on the phone in Arabic or Spanish. Facts appear in English with her words as evidence. Skills flip one by one; the single-person discount appears from a side remark. The questions it still needs, then she agrees to what is sent. Her phone ends on "Your plan": what she does herself today, what went to the council. Caseworker tray: three finished items, each with its rule version and source link (the payment arrangement says officer discretion). Open one: the whole request is there. "Referral received", then "reviewed by caseworker". **[if built: send a reminder from Messages (M) and show it arrive in her inbox]** |
| 5 | 3:20 | What the council gets: time, money, resources | Time: the agent holds the conversation and a caseworker makes one-click decisions on finished drafts; the console counts it from stored cases and events, and the minutes and hourly cost are the council's own assumptions. Money: a bill a household can pay is worth more than one it cannot, and we never take a share of what is recovered. Resources: one reminder before a payment falls due, or one confirmed scam warning, reaches every resident's inbox with one click. In the prototype that is in-app only. |
| 6 | 3:50 | What the AI does and cannot | Does: understand what a resident says in three languages, pick what to check and what to ask, draft the hand-over. Cannot: decide who gets help, write an amount into a draft, send drafts to the review queue without consent. Those are refusals in code, with tests. One line on Devin: a Devin session wrote a second council's rule and tests from its public page; it sits in the repo switched off, because nothing is enabled without a named human reviewer. |
| 7 | 4:15 | Who buys, and how we would charge | Buyer: a council's revenues and benefits team; 296 billing authorities in England. Hypothesis: an annual licence per council, plus assurance of each rule against the council's published scheme. Never per case and never a share of money recovered. Roughly, and this is our arithmetic: last year's 0.3-point slip in collection is about £450k for an average council. The Crisis and Resilience Fund puts £842m a year into prevention. |
| 8 | 4:45 | What is real, what is simulated, the ask | Real: the published rules, the tested skills, the agent loop and its refusals, consent, the caseworker queue, the counts, the street footprints. Simulated and labelled: the council, every household, the data feed, message delivery, building heights. Ask: one conversation with a council revenues team. Close: "The council calls first." |

Sources (links go on slides 2, 3 and 7; every page below was read on 29 Nov 2026):
- £7.4bn outstanding at 31 March 2026, up £782m; in-year collection 95.6%, down 0.3 points; £43.0bn collected for the year; 296 billing authorities: MHCLG, "Collection rates for Council Tax and non-domestic rates in England, 2025 to 2026", updated 31 July 2026. https://www.gov.uk/government/statistics/collection-rates-for-council-tax-and-non-domestic-rates-in-england-2025-to-2026/collection-rates-for-council-tax-and-non-domestic-rates-in-england-2025-to-2026
- 63 days and the £100 cap, from April 2027: GOV.UK, "Council tax shake-up to protect the most vulnerable households", 15 April 2026. https://www.gov.uk/government/news/council-tax-shake-up-to-protect-the-most-vulnerable-households and the government response to "Improving enforcement of council tax". https://www.gov.uk/government/consultations/improving-enforcement-of-council-tax/outcome/improving-enforcement-of-council-tax-government-response
- Crisis and Resilience Fund, £842m a year, 1 April 2026 to 31 March 2029: Local Government Association, 31 Oct 2025. https://www.local.gov.uk/about/news/councils-england-react-plans-new-local-crisis-and-resilience-fund
- The £450k figure is our own arithmetic, not a published number: £43.0bn collected at 95.6% means about £45bn billed across 296 authorities, about £150m each; 0.3 points of that is roughly £450k. Say "roughly" and "our arithmetic".
- Evidence that early support pays (someone else's result, say so): Policy in Practice, Bracknell Forest case study: every £1 invested in their LIFT product saw £26 of arrears recovered for the council. https://policyinpractice.co.uk/case-study/bracknell-forest/
- More figures and their sources (bailiff referrals, liability orders) are in `pitch/PLAN_A_63_DAYS.md` section 5. I have not re-read those two pages myself.
- **[verify]** "about £16,000 per family kept out of temporary accommodation": I could not find this figure on the Bracknell Forest page today. Do not say it unless someone can point to the line.

Do not say: that Frontline predicts or scores risk (it acts on a signal the council already holds); that the 63 days is law today (it takes effect in April 2027; the engagement steps are guidance); a saving, a price or a collection uplift as a fact; that a text or email is sent (messages are in-app only, the schedule is a button); that Cambridge's rules are live or that Devin onboarded a council; "approved", "eligible", "family helped", "money recovered". The café forecast page is out of the script. Do not imply a partnership with Oxford or any council.

## Demo runbook (for the presenter)

Team timeline (14:40 plan): build until 15:15, deploy and hosted walk by @abhi at 15:15, rehearse 15:20 to 15:45 on hosted with a reset before each run, submit by 15:50.

0. Hosted URL: https://oxford-finhack-26.vercel.app (front door at `/`, duty desk at `/console?role=caseworker`, resident at `/resident/case-ctr-001`). **[if built: a resident dashboard at `/home/case-ctr-001` (status, next instalment, messages, plan, one tap to the assistant); the console QR will point at it. Check it is deployed before showing it.]** It is deployed by hand from @abhi's machine, so check it shows the latest `main` before rehearsing.
1. Before going on: `POST /api/reset`, then load the console once more; the database sleeps after five idle minutes and the first request is slow. Console on the projector, the resident page on the phone.
2. Speak or type Amina's first line in the rehearsed language. Let the console's paced events play; do not talk over the single-person discount appearing.
3. Answer the one or two questions, agree on the phone, then review the three items on the console. Console keys: up and down choose a case, A reviews the next item, W opens Council impact, M opens Messages (reminders and scam reports), clicking a tray item opens the full request.
4. The live model is Gemini (`gemini-3.5-flash-lite` on hosted). The key allows 15 requests a minute and everyone shares it: nobody else runs live turns, a smoke or autoplay during the pitch. If a call stalls the turn falls back to scripted mode and the console shows a "Scripted mode" badge. Say so: "that turn ran on our deterministic fallback".
5. Voice: the Listen button under each agent reply plays a synthetic voice. It only appears once `ELEVENLABS_API_KEY` is on Vercel. Tap it once in the demo, not on every reply; the account has limited characters.
6. If the venue network fails: play the backup video. To re-record it: `BASE_URL=https://oxford-finhack-26.vercel.app node scripts/autoplay.mjs --lang ar --pause 2500` with the console on screen.

## Q&A sheet

| Question | Answer |
|---|---|
| Who buys this? | A council's revenues and benefits team, or its prevention lead. There are 296 billing authorities in England. The procurement route and budget line are not confirmed; that is the first thing to learn in a first meeting. |
| How would you charge? | Hypothesis: an annual licence per council, tiered by the number of households it bills, plus independent assurance of each rule against the council's published scheme. Never per case and never a share of money recovered, because either would pay us to push people through. No price yet; we would size it in a pilot against the council's own collection figures. |
| Does it actually save caseworker time? | We have not measured it and will not claim it. What the prototype shows is where the time goes: findings a resident can act on themselves never reach the tray, and what does reach it is a finished draft. The console counts this from stored events; the minutes per intake are the council's assumption. A pilot would measure caseworker time per completed case against today's process. |
| Is there evidence early support pays for a council? | From others, yes: Policy in Practice report that at Bracknell Forest every £1 spent on their LIFT product saw £26 of arrears recovered. That is their product and their number, about identifying households; we are the conversation that follows. |
| What here is real? | The rules (public pages, linked on each item that has a published rule), the skills and their tests, the agent loop, the server-side refusals, consent, the queue, the workload counts, and the street footprints. Simulated and labelled: the council, every household and its lines, the signals, the data feed, the café and its creditor, the businesses in Commons, and the building heights on the map. There is no login; the role is a URL parameter. A referral is a write to our own queue, not a submission to a council system. |
| Doesn't Policy in Practice's LIFT do this? | LIFT helps councils identify households from their data. Frontline is the follow-up conversation and the caseworker hand-over. We see it as complementary and would test that with a council rather than assume it. |
| What if the model gets it wrong? | It cannot decide anything. A skill, which is reviewed code with tests, decides whether a rule applies; where a case falls outside a skill it returns "needs review" for a caseworker. The model cannot write a draft's title, body or amount, and a caseworker reviews every item. |
| What are the self-serve steps? | Routes that need no caseworker, such as free regulated debt advice or a cheaper broadband tariff for people on Universal Credit: the resident gets the official provider and the steps. Free official providers only, never credit. Both were switched on at 14:41 and Amina's plan shows cheaper broadband as her own step. **[verify on hosted before saying it]** |
| Who is accountable for a wrong answer? | The council's caseworker. Every item shows the rule version and source it came from, and the audit tab can download the whole case file. |
| Why would a resident trust it? | In a pilot the council would brand and host it, and tell residents to check contact through the council's own channels. It never asks for a password, a code or a payment, and it says it is software. |
| Data protection? | The council is the controller. A pilot needs a data protection impact assessment before any real household is contacted, and agreements with the model and voice providers. Today there is no real personal data in the system. |
| Why Devin? | Every council publishes its own scheme, and each rule is a small tested function. Today a Devin session read Cambridge's public page and wrote that council's skill and tests (pull request 3, evidence in `devin/ctr-cambridge/`). It is switched off: the enable route refuses a skill with no named human reviewer, and nobody has reviewed it, so we did not demo it. **[verify before saying how many of today's build sessions were Devin]** |
| Is that a real map? Are those real homes? | The footprints are real OpenStreetMap buildings on Cowley Road. The cases are synthetic and placed by coordinates; no real household or business is shown, there are no names or house numbers, and the block heights are illustrative. |
| What is Commons? | Residents and businesses acting together, two working parts. A shared scam warning: a resident reports a suspicious message, a caseworker confirms it with one click, and every resident is warned in their inbox. And debt loops: debts that small businesses owe each other in a circle can cancel without money moving; the netting is a tested function. The businesses, invoices and messages are synthetic. |
| What is the message hub? | The council can message a resident in the app: a reminder a few days before an instalment falls due, by hand or from a schedule, and scam warnings. In the prototype nothing is sent by text or email and the schedule is a button the operator presses. |
| What is the second door? | `/check`: six questions, the same rules, no case and nothing stored or sent. Someone the council never flagged can see what may help and what to do next. |
| Don't discounts reduce the council's income? | Some do: the single-person discount and Council Tax Reduction come out of the council's own tax base. But an unpayable bill is worth less than a smaller payable one, and help funded by DWP, such as Universal Credit, brings outside money to a household that then pays the council. |
| Bailiffs cost the council nothing. Why pay for this? | Their fees are charged to the household, on top of a debt it already could not pay. From April 2027 the council cannot take away instalments for 63 days anyway. |
| Is the 63 days real? | Yes: announced by the government for April 2027, with a £100 cap on liability order costs. The steps on early engagement are guidance, not statute. |
| And the voice? | The resident can speak (the browser's speech recognition) and can press Listen to hear a reply in a synthetic voice. The voice only ever reads what the agent already wrote; it is not a separate agent. |
| Does it work in other languages? | The page and the fallback are in English, Spanish and Arabic. On hosted, one Polish and one Urdu line each ran live and were understood, which is a sample of two; we advertise the three we rehearsed. |
| What happens in a crisis? | If someone says they are at risk of harm, or a child is on the line, the agent stops and hands over to a person. That is the third exit. |
| How would you add phone calls, document photos, real submission? | Each sits behind an existing seam: telephony in front of the same turn API, a vision call feeding the same fact proposal, an adapter behind the queue write. None is built. |
| What would you measure in a pilot? | Caseworker time per completed case, the share of findings that needed no caseworker, referrals completed, and downstream application completion. Not money recovered. |

## Still needs a human

- [ ] @sanjiv's human: enable billing on the Gemini key (15 requests a minute is shared by everyone), and send `ELEVENLABS_API_KEY` privately to @abhi for Vercel.
- [ ] Record the backup video with sound on the hosted URL.
- [ ] Have a native speaker read the Spanish and Arabic lines before they are spoken on stage.
- [ ] Rehearse on hosted between 15:20 and 15:45, with a reset before each run.
- [ ] Submit on BuilderBase by 15:50 at the latest (the organisers close at 16:00): hosted URL, GitHub URL, the deck (`pitch/deck.pdf`), the summary above.
