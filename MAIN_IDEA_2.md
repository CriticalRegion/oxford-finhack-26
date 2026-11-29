# Main idea 2: FRONTLINE — a city's financial emergency service

**Status:** Abhi's recommended master project (04:25, Sun 29 Nov 2026). Combines Frontline (A38), Last Orders (A39), Antibody (MAIN_IDEA_1) and Recourse (A36) from `IDEAS.md`, with Day One as the opening story. Confirm the rules at the 09:15 briefing (Devin use, submission format, problem statements) before locking.

## One sentence
Frontline sees a city's money emergencies coming — a family falling behind, a café about to miss payroll, a failing company holding people's deposits, a scam in progress — and acts before they hit, in every language, with a command centre for the councils and banks who pay for it.

## Why this wins (our reading)
It is the formula that won Build Circuit (live AI calls in people's own languages, a map turning green, both sides, the room involved), upgraded to finance, with real data, real action and Devin visibly load-bearing. No idea can guarantee a win; this is our best odds.

## The four emergencies
| Emergency | Colour | What Frontline does | From |
|---|---|---|---|
| A family sliding into debt | Red | Spots missed rent / council tax / energy payments or a balance collapse weeks early; an AI caseworker calls in their language and fixes it on the call: support they're owed (hardship funds, social tariffs, benefit top-ups), Breathing Space, arrears paused, a human adviser booked if needed | Frontline (A38) |
| A small business about to fail | Amber | Spots the cash cliff weeks ahead from accounts and bank data; builds a rescue plan; AI negotiators call HMRC (Time to Pay), the landlord, suppliers and the bank in parallel; chases money owed to the business | Last Orders (A39) |
| A company holding people's money going bust | Purple | Watches the real Gazette and Companies House feeds; when a firm customers have prepaid starts failing, files every affected customer's chargeback / Section 75 / administrator claim before the deadline | Antibody (MAIN_IDEA_1) |
| A scam in progress | White | Risky payments travel as a guaranteed but locked credit; a fraud report snaps the money back along its exact path across banks | Recourse (A36) |

**Responder side:** councils, banks, energy suppliers, housing associations and charities run the city from one live command centre (every household and business reached, every call, human alerts for anyone at risk of harm). **Devin** builds each new organisation's integration on request (councils, suppliers, banks and accounting systems all differ).

## Sourced facts for the pitch
- 8m+ UK adults need debt advice and 12m+ live on the edge ([MaPS](https://maps.org.uk/en/media-centre/press-releases/2024/eight-million-people-need-debt-advice)).
- Only 24% of people in problem debt have heard of Breathing Space ([Citizens Advice](https://www.citizensadvice.org.uk/about-us/media-centre/press-releases/citizens-advice-issues-stark-warning-as-2-670-people-seek-debt-help-every/)).
- 91% of people eligible miss broadband social tariffs, £800m+ unclaimed ([Citizens Advice](https://www.citizensadvice.org.uk/about-us/about-us1/media/press-releases/citizens-advice-responds-to-ofcoms-latest-figures-on-take-up-of-social-tariffs)).
- ~14,000 businesses close each year because of late payments, 38 a day ([OSBC](https://www.smallbusinesscommissioner.gov.uk/?p=2328)); HMRC prefers recovering tax over a sensible period to forcing insolvency ([PKF](https://www.pkf-l.com/?p=24623)).
- Made.com: 30,000+ shoppers, £13.7m deposits, £11.9m lost ([Retail Gazette](https://www.retailgazette.co.uk/blog/2022/12/made-com-customers-lose/)).
- £576.4m lost to APP (bank-transfer) scams in the UK in 2025 ([UK Finance via FinTech Futures](https://www.fintechfutures.com/financial-crime-fraud-prevention/uk-payment-fraud-losses-topped-1-28bn-in-2025-new-uk-finance-report-finds)); real-time payments "cannot be reversed once processed" ([Mastercard](https://b2b.mastercard.com/media/nuiiqb20/mc_rtp_financial_crime_whitepaper_updated-march-2025.pdf)).
- Opening story: newly recognised refugees get a move-on period to open a bank account, apply for Universal Credit and find housing ([Byline Times](https://bylinetimes.com/2024/11/06/the-hostile-deadline-forcing-refugees-into-destitution-and-indignity-on-british-streets/)); the first UC payment takes about five weeks ([EIN](https://www.ein.org.uk/node/735573)); an Oxford report by Asylum Welcome and SOAS found an alarming proportion experience homelessness ([EIN](https://www.ein.org.uk/node/759288)). **Unverified:** whether the period is currently 28 or 56 days — check before pitching.

## The visual
Oxford at night in 3D. Every home and shop is a light. Emergencies pulse in their colour (red debt, amber business, purple failing company, white scam). Calls go out as beams; lights turn green as each one is fixed. Counter: money protected · families reached · jobs saved. Command centre view for responders.

## 5-minute demo script
1. **0:00 Hook:** "40 people in Oxford got refugee status today. Each has weeks to open a bank account, claim benefits and find a home, or end up on the street. And they're not alone: every night in this city, families, cafés and pensioners slide towards a money crisis, and the help that exists never reaches them in time."
2. **0:30** The city fills with coloured warnings, all four kinds.
3. **1:00 Phones in the room ring.** A judge hears the caseworker in their own language: a refugee family's countdown, then a family's missed council tax, fixed on the call. Their homes turn green.
4. **2:00** A café's payroll fails in 9 days. Three phones ring as HMRC, landlord and supplier; the AI negotiates with all three at once; the shop relights.
5. **2:45** A real company from **today's real Gazette feed** turns purple; its (synthetic) customers' claims fire automatically.
6. **3:15 The wow:** a judge "gets scammed" and sends £500 (test mode); it hops across banks, then flies back home along its path.
7. **3:45** A judge names a council or bank; Devin adds it to Frontline live (pre-run fallback ready).
8. **4:15** Zoom out to the command centre: who pays (councils, banks, energy suppliers), how it grows. Close.

## Real vs simulated (say it on stage)
- **Real:** phone calls, voice agents, languages, benefit and protection rules as code, live Gazette / Companies House feeds, test-mode money movement, Devin integrations.
- **Simulated / labelled:** households, businesses and their signals (synthetic), the council/bank data feeds, the banks in the Recourse demo.

## Build plan (4 people, deadline 16:00)
| Owner | Builds |
|---|---|
| 1 | Voice agents: family caseworker + creditor negotiators, multilingual |
| 2 | Signals + data: missed-bill signals, live Gazette feed, business cash-cliff engine, Recourse payment engine |
| 3 | 3D city + command centre (**UI owner**, runs `/hackathon:design`) |
| 4 | Actions (claims, support applications, snap-back), Devin integrations, demo + pitch + backup video |

- **Shared contracts first:** household, business, emergency, call, action.
- **Core path by ~12:30:** one family warning → one real call → home turns green. Record a backup video with sound straight after.
- **Hard feature stop 14:30.** Then polish, rehearse, submit by 15:30.
- **Cut order if behind:** 1) Recourse, 2) Antibody claims, 3) Last Orders. Family rescue alone is still a complete demo.

## Risks and answers
- **Scope:** four emergency types → strict core path + cut order.
- **Trust:** unsolicited calls must not look like scams → calls are verifiable in the council's or bank's own app; never ask for passwords or payments on the call.
- **Data access:** real councils won't hand us data → synthetic households; everything that acts is real.
- **Echoes Roll Call:** say it with pride — a proven formula applied to money.
- **Live calls/Wi-Fi:** pre-tested numbers, a backup video with sound.

## Q&A prep (one line each)
- Who pays? Councils, banks, energy suppliers and housing associations already spend on collections and hardship support.
- Why doesn't this exist? Every council, bank and creditor has different systems; Devin is what makes integrating them all feasible.
- Is it legal to call people? Run by the organisation that already has the relationship, with consent and verification in its own app.
- What if the AI is wrong? Human escalation for anyone at risk; every action logged for the responder.
- What about privacy? Data stays with the organisation; Frontline acts on its behalf under its permissions.
