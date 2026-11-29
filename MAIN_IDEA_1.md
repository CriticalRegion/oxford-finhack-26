# Main idea 1: ANTIBODY — an immune system for your money

**Status:** chosen as main idea 1 by Abhi at 03:00, Sun 29 Nov 2026. Produced by 3 idea agents + a critic agent that verified the key facts. Not final until the 09:15 briefing confirms the rules (Devin use, deadline, problem statements).

## One sentence
Antibody watches every company your money touches, and when one turns dangerous (going bust, unauthorised, or overcharging you), it gets your money back before the deadline.

## The pain (verified)
- **Made.com (2022):** over 30,000 shoppers had paid £13.7m in deposits; £11.9m won't be repaid; less than £1.9m came back through card chargebacks. [Retail Gazette](https://www.retailgazette.co.uk/blog/2022/12/made-com-customers-lose/)
- **23,938 company insolvencies in England and Wales in 2025** (not the whole UK). [gov.uk](https://www.gov.uk/government/statistics/company-insolvencies-december-2025/commentary-company-insolvency-statistics-december-2025)
- Which? calls chargeback "the card protection banks don't tell you about". [Which?](https://www.which.co.uk/news/2020/05/chargeback-the-card-protection-banks-dont-tell-you-about/)
- Problem for the pitch: people lose money not because protection doesn't exist, but because nobody tells them **in time**, before the claim window closes.

## What it does
1. **Connect your money:** a real bank-statement export (CSV) or an open-banking sandbox.
2. **Know who you've paid:** an entity resolver matches every payment's card descriptor to the real company behind it (Companies House number, FCA register entry).
3. **Watch for danger:** detectors run continuously on real public data:
   - **Going bust:** Gazette notices (winding-up petitions, administrations), Companies House (overdue accounts, new charges, strike-off proposals), filed accounts (net liabilities).
   - **Unauthorised / clone firm:** FCA register and FCA Warning List.
   - **Overcharging you:** your credit agreement turned into tested code by Devin and replayed against your statements and Bank of England base-rate history (the "Recompute" detector).
4. **Respond before the deadline:** for each threat it drafts the right claim (card chargeback, Section 75 claim, proof of debt to the administrator, or a complaint) with a countdown to the deadline. Complaints cite **only real Financial Ombudsman decisions it retrieved, each linked**.
5. **Devin writes new detectors inside the product:** paste a new FCA notice or a new kind of Gazette notice, Devin writes a detector with tests, and every user is rescanned.
6. **Bank side:** a card issuer sees which of its customers have prepaid merchants that are now in distress, so it can warn them first.

## The visual: the bloodstream
- You are in the centre. Every company you've paid is a cell, sized by the money you have at stake with it.
- Healthy cells drift calmly. A dangerous cell pulses red, antibody particles swarm it, and a ring around it counts down your claim deadline.
- One click opens the evidence (the real Gazette notice, filing or clause) and the ready claim.

## Demo (5 minutes)
1. **Hook (30s):** "In 2022, 30,000 people paid Made.com £13.7m in deposits. £11.9m was lost. The law protected most of them. Nobody told them in time."
2. **Connect (30s):** a teammate's real statement; the bloodstream fills with real companies.
3. **Made.com replay (60s):** replay the real 2022 public signals; its cell turns red; the countdown and the chargeback claim appear.
4. **Devin live (60s):** Devin was started at minute 0 on a fresh FCA notice; by now its new detector has shipped and a new cell turns red.
5. **Recompute moment (45s):** contract left, Devin's code middle, the test bar goes green when it reproduces the contract's total payable to the penny; one red month on the timeline.
6. **Bank side + close (45s):** the issuer view; who uses it, who pays, how it grows.

## Real vs simulated (say it in the pitch)
- **Real:** Gazette, Companies House, FCA register/Warning List, Bank of England rates, Ombudsman decisions, a teammate's real statement.
- **Simulated / labelled:** open banking (CSV upload or sandbox), the bank-side customer base, the replayed timing of Made.com signals.

## Why it's original
Every part exists somewhere; nothing found combines them for ordinary people:
- [Reclaim](https://www.producthunt.com/p/reclaim-7/reclaim-8) finds billing errors in statements.
- [pap](https://www.ycombinator.com/launches/LoC-pap-automatic-refunds-for-consumers) claims refunds from email receipts.
- [Apify Gazette monitor](https://apify.com/tagadanar/uk-gazette-insolvency) and Red Flag Alert are business tools that don't match your transactions.
- [Mastercard's merchant trust signals](https://www.mastercard.com/gb/en/news-and-trends/stories/2026/merchant-trust-services.html) target scam merchants, not insolvency.
- [FCA Firm Checker / Warning List](https://www.fca.org.uk/consumers/warning-list-unauthorised-firms) is a manual lookup.
- Contract-to-code: Loan Shark AI and similar tools only flag clauses; [Axiom](https://devpost.com/software/axiom-ai-covenant-logic-complier) compiles business-loan covenants.

## Build plan (4 people + harness agents)
| Owner | Workstream |
|---|---|
| 1 | Entity resolver (descriptor → company number/FCA entry). **Build first; everything depends on it.** |
| 2 | Detectors + data connectors (Gazette, Companies House, FCA), with Devin writing new ones |
| 3 | Bloodstream UI (UI owner, runs `/hackathon:design`) + claim screens |
| 4 | Response engine (claims, deadlines, Ombudsman citations), Recompute detector, demo + pitch |

- **Demo only three detectors:** going bust, unauthorised firm, overcharging.
- **Shared contracts first:** company, payment, threat, claim.

## Risks and fixes
- **Too broad:** keep one sentence; cut to three detectors.
- **Descriptor matching is hard:** build the resolver first; pre-check the demo statement.
- **Unverified:** whether public records would have flagged Made.com early enough. Check on build day; if they lagged, show the lag honestly and add early signals (stopped taking orders, review spikes).
- **Devin is slow:** start its session at minute 0; keep a cached result.
- **AI complaint quality (Q&A):** the Ombudsman is fighting AI-written complaints full of wrong references (one had 37 of 39 wrong, [MPA](https://www.mpamag.com/uk/news/general/ai-hallucinations-prompt-ombudsman-to-fight-back-with-phone-calls/595063)). Our answer: every cited decision is retrieved and linked.
- **Car-finance angle:** the FCA motor-finance redress scheme is [partly suspended](https://www.fca.org.uk/news/statements/motor-finance-scheme-partially-suspended) pending a Feb 2027 hearing; don't build the pitch on it.

## Critic's scores (out of 5)
Ambition 5 · Originality 4 · Impact 4 · Visual 5 · Demo 4 · Everyday utility 4 · Devin 4 · Feasibility 3 = **33/40**

## Runners-up
- **Recompute+:** your loan contract turned into code that checks every penny, plus ombudsman-backed complaints (30/40). Best used as Antibody's flagship detector.
- **Fallout:** when a company starts failing, a shockwave map shows everyone whose money is caught in it (29/40). Least original.
