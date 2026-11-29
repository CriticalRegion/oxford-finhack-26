# Frontline: market-tested pitch (rewrite of MAIN_IDEA_3)

**Status:** draft for team review. Built from MAIN_IDEA_3.md and the market check of 29 Nov 2026. Not yet agreed by Abhi or Om. Do not change Om's core spec (`FRONTLINE_PRODUCT_SPEC.md`, branch `codex/frontline`) from this file.

## One sentence
Frontline helps a council reach the households its data already flags as struggling, before they reach crisis: it opens a conversation in their language, screens them against the council's own rules, and hands the case to a caseworker who makes the decision.

## Why this is a pilot, not a national platform
- The council is the buyer, the decision-maker and the data controller. Frontline never decides eligibility and never sends anything without a caseworker approving it.
- The first product is one council. Oxford City Council is the target for a conversation; no partnership exists yet. Everything in this pitch is a proposal to that council, not a claim about its services.
- National scale comes later, one council at a time, with Devin turning each council's published rules into reviewed code.

## The problem (sourced)
- **Councils are under budget pressure.** The LGA estimates a £2.0bn funding gap in 2026/27, rising to £7.0bn in 2028/29, and 36 councils have exceptional financial support. Source: [LGA](https://www.local.gov.uk/about/news/councils-warn-ps7bn-funding-black-hole-threatening-local-services-three-years).
- **Temporary accommodation is expensive.** Councils in England spent about £2.93bn on temporary accommodation in 2025/26, for 135,580 households. Source: [Crisis](https://www.crisis.org.uk/about-us/crisis-media-centre/council-spend-on-temporary-accommodation-reaches-a-record-29-billion/). *The saving from preventing one case is not yet sourced; do not state one.*
- **Councils already spot struggling households.** Policy in Practice's LIFT works with more than 100 councils and now links council tax liability data. Source: [Policy in Practice](https://policyinpractice.co.uk/blog/future-proofing-council-tax-support-for-lgr-and-the-2027-policy-reset/).
- **The gap is what happens next.** LIFT identifies and refers. Frontline is built to answer the household, check the rules, and close the loop with a caseworker. That is the claim to test with councils, not a fact yet.

## Positioning against LIFT
- Frontline does **not** replace LIFT or council data. It assumes a council can supply a list of households flagged for a missed payment (the demo uses synthetic data, labelled as such).
- Say it this way on stage: *"Dashboards tell a council who is struggling. Frontline is what happens next, with a caseworker in the loop."*
- Do not claim Frontline is better than LIFT at spotting need. Claim it is complementary and that the follow-up is the missing piece. Test this with a council before pitching it as a fact.

## What the demo shows (no real council, no real households)
The demo is labelled as a **prototype with synthetic households**. It must not look like a live council service. No council logos, and no portal branded as any real council. Use a neutral "Demo Council" name and say so on screen.

1. **The flag:** a household is flagged for a missed council tax payment (synthetic, labelled).
2. **The conversation:** the resident chooses English, Spanish or Arabic and talks to a voice or text assistant. The assistant never asks for passwords or payments.
3. **The screening:** the assistant checks answers against a council's published Council Tax Reduction rules, as coded by the team from the public scheme document (Oxford and Cambridge examples). Output: **"Referral received"**, not "approved".
4. **The caseworker:** the referral lands in a review queue. A caseworker approves, edits or rejects it. Every decision shows the rule version and the source it came from.
5. **The second council:** Devin reads a second council's published rules and writes code and tests for review (live run, or labelled pre-run as fallback). The same test household runs under the new rules.

**Cut from the earlier pitch:** the refugee move-on countdown (until the period is confirmed), the Gazette-driven shockwave (unrelated to the council buyer), the café and creditor scenes (business finance is not the council's job), and the scam beat (no source). Keep them as roadmap only if asked.

## Honest outcome labels
- Say **"Referral received"**, never "approved" or "family helped".
- Say **"Case reviewed by caseworker"**, never "resolved".
- Impact measures for a pilot: referrals completed, caseworker time per completed case, and downstream application completion. Never claim money saved or homelessness prevented from the demo.

## Who pays and how a pilot works
- **Buyer:** a council's revenues or benefits team, or its prevention or innovation lead. Procurement route and budget line are unverified; find out in the first meeting.
- **Pilot shape (proposed):** one council, one benefit (Council Tax Reduction), one caseworker team, a fixed number of referrals over a few months, measured against the council's current outreach.
- **Cost of a pilot:** unknown. Do not quote a price.

## Real vs simulated (say it on stage)
- **Real:** the council tax reduction rules (from the public scheme documents), the screening logic, Devin's code and tests, the caseworker review step, the rule version shown on each decision.
- **Simulated and labelled:** the households, the bank or council data feed, the council identity, the voice assistant's test accounts.

## Demo script (4 minutes)
| Time | What happens |
|---|---|
| 0:00 | Hook: "Councils already know which households are struggling. What they lack is a way to reach each one in time, in their own language." |
| 0:30 | A synthetic household is flagged for a missed payment. |
| 1:15 | The resident does the conversation in their language. Screening runs. **Referral received** appears in the review queue. |
| 2:15 | The caseworker opens the case: evidence, rule version, source link. They approve it. |
| 3:00 | Devin adds a second council's rules; the same household is screened under them. |
| 3:45 | Close: the pilot ask, and the honest measures. |

## Q&A prep
- **Doesn't LIFT already do this?** LIFT identifies households and refers them. Frontline is the follow-up conversation and caseworker review. We would test that with a council, not assume it.
- **Who is accountable for a wrong answer?** The caseworker. No referral is final without them, and every decision shows the rule version.
- **Is this a scam or a council service?** It is a prototype. In any real pilot, the council would brand and host the portal, and residents would be told to check contact details through the council's own channels.
- **Data protection?** Data stays with the council as controller. Pilot needs a data protection impact assessment before any real household is contacted.
- **Why Devin?** It turns each council's published rules into reviewed, tested code, so onboarding a council is faster than a bespoke build.
- **What does a pilot cost?** Not yet quoted. We need the council's procurement route first.

## Open before pitching
- [ ] Confirm the procurement route and a named council contact (none exists yet).
- [ ] Source the cost of preventing one case of homelessness, or drop the claim.
- [ ] Confirm the refugee move-on period against current Home Office guidance, or drop the hook.
- [ ] Confirm whether LIFT is used in Oxford and what it covers.
- [ ] Check organiser rules on Devin use and calling judges.
- [ ] Get Abhi and Om to agree this direction before the core build changes.
