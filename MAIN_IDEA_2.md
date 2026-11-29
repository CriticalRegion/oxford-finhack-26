# Main idea 2: FRONTLINE — a city's financial emergency service

**Status:** recommended master project (updated 04:55, Sun 29 Nov 2026), aligned with Om's product spec and **awaiting Om's review**.
- **How to build it:** Om's [`FRONTLINE_PRODUCT_SPEC.md`](https://github.com/CriticalRegion/oxford-finhack-26/blob/codex/frontline/FRONTLINE_PRODUCT_SPEC.md) on branch `codex/frontline` is the engineering source of truth (scope, statuses, data model, acceptance tests).
- **How to pitch it:** this file. It adds the "wow" layers on top of Om's scope, in a fixed order, without breaking his core.
- Confirm the rules at the 09:15 briefing (Devin use, submission format, problem statements, whether we may call or text judges) before locking. No idea can guarantee a win; this is our best odds.

## One sentence
Frontline sees a city's money emergencies coming — a family falling behind, a café about to miss payroll — and acts before they hit, in people's own languages, with a command centre for the councils and advisers who pay for it.

## The story: "One street, one night"
One real Oxford street at night. Many homes glow in the background (synthetic, ambient). Two are live cases:
- **No. 12:** a household that has just missed a council-tax instalment. In the pitch, they're a newly recognised refugee family with days left on their move-on countdown (illustrative).
- **No. 21:** a café whose payroll fails in 9 days.

By the end of the pitch, both lights are green, each labelled with the confirmed action that turned it green.

## Core (Om's first release, must work by ~12:30)
1. **No. 12, household:** missed-payment signal → case opens → resident verifies the session in a council-branded portal, picks English, Spanish or Arabic → voice or text session → screening against **Oxford's real Council Tax Reduction route** → **Referral received** in the review queue → caseworker reviews.
2. **No. 21, café:** cash forecast shows payroll £1,200 short → adviser proposes moving rent from day 4 to day 12 → owner approves → landlord accepts via a scoped link → forecast replays: **Payroll covered in forecast, later shortfall remains** (£400 at payday, −£1,200 later).
3. **Devin adds a second council:** Cambridge's real published Council Tax Reduction guidance → Devin prepares the policy mapping, code and tests on a branch → human review → the same household answers run under Cambridge's rules. A labelled pre-run version is ready; a live run starts at minute 0 as extra proof.
4. **Command centre:** the street, a case list, case detail with evidence, and honest statuses.

## The "wow" layers (manageable, add in this order after the core passes)
| # | Wow | Why it's manageable | Cost |
|---|---|---|---|
| W1 | **Human opening:** start on the family's story, not the interface | Script only | Free |
| W2 | **A judge does No. 12 on their own phone, in their language.** They scan a QR code, the council-branded portal opens on their phone, the verification reference matches the operator screen, and they talk to the caseworker by voice in Spanish, Arabic or English. Their home turns green on the big screen | Uses Om's browser voice flow on the judge's phone; no telephony needed. **Optional upgrade:** a real outbound phone call via the phone adapter, only if organisers approve | Low |
| W3 | **Three creditors at once for No. 21:** landlord (rent deferral), supplier (later payment), HMRC (Time to Pay request). Three people in the room get scoped links on their phones and respond at the same time; the forecast replays after each answer | The same proposal-and-response mechanism Om already specifies, repeated for 3 obligations | Medium |
| W4 | **A living street:** dozens of ambient homes glowing and dimming; the two live cases stand out; the "time to help" counter beside each green light | Visual only | Low |
| W5 | **Real public data beat (Om's stretch No. 30):** a real Gazette insolvency notice (replayed, labelled) → payments to that company flagged in a synthetic bank ledger → one evidence-backed draft claim for a claims reviewer (this is Om's O1 Recall) | Om's section 11, unchanged | Medium |
| W6 | **3D street** instead of the 2D illustration, only if it keeps the same interaction and runs smoothly on the presentation laptop | Om's rule | Medium |

**Not in this release:** the stolen-money snap-back (Recourse). It needs a separate payment mechanism and partner agreements (Om's section 11). Mention it only as roadmap in Q&A.

**Cut order if behind:** W6 → W5 → W3 (fall back to Om's single rent deferral) → W2's phone upgrade. W1, W2 (browser voice on a judge's phone) and W4 stay; they cost almost nothing.

## Honest outcome labels (Om's rule; use them in the pitch too)
- Say **"Referral received"**, not "approved" or "family saved".
- Say **"Payroll covered in forecast"**, not "business saved".
- Counters: **time to help** (first signal → first confirmed action) and **referrals completed / forecasts fixed**.
- Never claim evictions prevented, money recovered or jobs saved from the demo. These are pilot measurements: completed referrals, downstream application completion and staff time per completed case.

## Sourced facts for the pitch
- 8m+ UK adults need debt advice and 12m+ live on the edge ([MaPS](https://maps.org.uk/en/media-centre/press-releases/2024/eight-million-people-need-debt-advice)).
- Only 24% of people in problem debt have heard of Breathing Space ([Citizens Advice](https://www.citizensadvice.org.uk/about-us/media-centre/press-releases/citizens-advice-issues-stark-warning-as-2-670-people-seek-debt-help-every/)).
- 91% of people eligible miss broadband social tariffs, £800m+ unclaimed ([Citizens Advice](https://www.citizensadvice.org.uk/about-us/about-us1/media/press-releases/citizens-advice-responds-to-ofcoms-latest-figures-on-take-up-of-social-tariffs)).
- ~14,000 businesses close each year because of late payments, 38 a day ([OSBC](https://www.smallbusinesscommissioner.gov.uk/?p=2328)); HMRC prefers recovering tax over a sensible period to forcing insolvency ([PKF](https://www.pkf-l.com/?p=24623)); owners delay until it's urgent ([Caithness Business](https://caithness-business.co.uk/article/31288)).
- Made.com: 30,000+ shoppers, £13.7m deposits, £11.9m lost (for W5) ([Retail Gazette](https://www.retailgazette.co.uk/blog/2022/12/made-com-customers-lose/)).
- Refugee move-on: newly recognised refugees must open a bank account, apply for Universal Credit and find housing within the move-on period ([Byline Times](https://bylinetimes.com/2024/11/06/the-hostile-deadline-forcing-refugees-into-destitution-and-indignity-on-british-streets/)); the first UC payment takes about five weeks ([EIN](https://www.ein.org.uk/node/735573)); an Oxford report by Asylum Welcome and SOAS found an alarming proportion experience homelessness ([EIN](https://www.ein.org.uk/node/759288)). **Unverified:** whether the period is currently 28 or 56 days.
- Real policies used: [Oxford Council Tax Reduction eligibility](https://www.oxford.gov.uk/benefits-support/who-can-claim), [Cambridge Council Tax Reduction](https://www.cambridge.gov.uk/council-tax-reduction).

## 5-minute demo script
| Time | What happens |
|---|---|
| 0:00 | **Hook (W1):** "A family on this street was granted refugee status this month. They have weeks to open a bank account, claim benefits and find a home, and they've just missed their first council-tax payment. Nobody will call them in time. We do." Start the live Devin run. A judge scans the QR code (W2). |
| 0:30 | The street at night (W4). No. 12 pulses. The judge's phone opens the council-branded portal; the reference matches the screen; they choose their language and talk to the caseworker. |
| 1:30 | The screening runs against Oxford's real rules; **Referral received** appears in the review queue; No. 12 turns green with "time to help" beside it. Open the case: evidence, policy version, source link. |
| 2:00 | No. 21: payroll £1,200 short in 9 days. Three phones in the room get creditor links (W3): landlord, supplier, HMRC. Their answers arrive; the forecast replays after each; **Payroll covered in forecast**, with the later shortfall shown honestly. |
| 3:10 | **Devin:** "Which council next?" Cambridge's real guidance → Devin's code and tests (live run or labelled pre-run) → reviewer approves → the same household answers run under Cambridge's rules. Line: *"Frontline doesn't need a sales team to reach 300 councils. Devin builds each one."* |
| 3:50 | Optional W5: a real Gazette notice → flagged payments → a draft claim for the claims team. |
| 4:15 | Command centre: both cases with confirmed outcomes. Who pays (council revenues and benefits teams, advice services, then banks and energy suppliers) and the pilot measures. Close: "Every city has a street like this one. Tonight, both lights went green, and we can prove exactly why." |

## Real vs simulated (say it on stage)
- **Real:** the voice session and languages, the verification flow, Oxford's and Cambridge's real published rules as tested code, Devin's code and tests, the forecast maths, the creditor responses from people in the room, the Gazette notice (replayed, labelled).
- **Simulated / labelled:** the households, the café, its ledger, the signals, the bank ledger in W5.

## Build plan (follows Om's section 9; deadline 16:00)
| Owner | Owns |
|---|---|
| Voice and resident flow | Portal, verification, languages, voice/text session (+ W2 QR on a judge's phone) |
| Household rules and Devin | Policy schema, Oxford + Cambridge rules, fixtures, referral and review |
| Business finance | Ledger, forecast, proposals and creditor responses (+ W3 three creditors) |
| Command centre and integration | API contract, database, street, case detail, deployment, rehearsal (+ W4 living street; **UI owner**, runs `/hackathon:design`) |

- Contracts and seed fixtures first.
- **Core by ~12:30**, then record a backup video with sound.
- Add W2 → W3 → W4 → W5 → W6 only after Om's acceptance checks pass.
- Rehearse by 13:30. **Feature stop 14:00.** Submit by 15:30.

## Before 10:00 (prep checklist)
- [ ] Ask organisers: Devin rules, submission format, judging criteria, whether judges may use their phones / be called.
- [ ] Voice API working in English, Spanish and Arabic on a phone browser; QR → portal tested on iPhone and Android.
- [ ] Devin access tested; Cambridge pre-run saved and labelled.
- [ ] Gazette notice for W5 saved (replay).
- [ ] Confirm the move-on period (28 vs 56 days) or keep the hook illustrative.

## Q&A prep (one line each)
- **Who pays?** Council revenues and benefits teams and council-funded advice services first; banks and energy suppliers next.
- **How do you measure impact?** Completed referrals, downstream application completion and staff time per completed case, compared with existing outreach in a pilot.
- **Why doesn't this exist?** Every council publishes different rules and runs different systems; Devin turns each council's published guidance into reviewed, tested code.
- **Won't people think it's a scam?** The session is opened from a council-branded portal with a matching reference; it never asks for passwords or payments, and anyone unsure can use the council's published contact route.
- **What if the AI is wrong?** Missing or conflicting answers go to human review; no policy goes live without a reviewer; every action is logged.
- **Privacy?** Data stays with the organisation; transcripts aren't kept by default; scoped links expire.
- **What about scams / stolen money?** Roadmap: a recoverable-payment mechanism needs partner banks, so it's out of this release.
