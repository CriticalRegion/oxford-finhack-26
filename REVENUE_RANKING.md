# Frontline revenue ranking after debate

As of 2026-11-29. Four analysts debated 20 revenue ideas over two rounds. The top pick is an independent rule-assurance product, backed by the core council licence and a funder-backed evaluation. Nothing here is priced or verified against councils yet.

## Ranked shortlist

The top pick is independent rule assurance. The core licence and evaluation grant follow. Prices are unknown for all six.

| Rank | Idea | Payer and mechanism | Why it ranks here |
| --- | --- | --- | --- |
| 1 | Independent rule assurance: signed rule-version attestation per April rule pack, plus audit trail | Council, flat annual fee to an independent verifier | Endorsed by all four lenses. Frontline cannot certify its own output. |
| 2 | Core council licence: screening, caseworker console, audit trail | Council, flat annual fee by size or seats | Recurring and compounds with councils. April rules-reset, onboarding and language report fold in. Never priced on cases or recovery. |
| 3 | Independent evaluation grant: pre-registered accuracy and false-negative tests across English, Spanish and Arabic | Trust or foundation, multi-year grant to an evaluator who is not Frontline | Pre-contract evidence. Publishes regardless of result. |
| 4 | Shared rule-module library: open-licence membership for advice agencies | Councils and agencies, per module | Scales once rules stabilise. Uses the same assets as rank 1. |
| 5 | Crisis and Resilience Fund milestone contract | Council, from its CRF allocation | A bridge, not margin. Milestones on audit and quality only. CRF eligibility unverified. |
| 6 | StepChange flat-fee handover | Debt charity, flat fee | Conditional. Disclose and get FCA review. Councils reject it. |

## Rejected ideas

- **Reseller channel to a LIFT-style partner.** A reseller with a margin has a stake in which residents get routed. Rejected by council, scaling and ethics analysts.
- **Affordable-credit signposting grant.** Conflicts with the no-high-cost-credit rule and risks FCA credit-broking treatment. Rejected by all four.
- **Per-referral or outcome-linked payments, including the quality-outcome fund as drafted.** These drift toward volume or recovery. Only service-quality metrics with no recovery link are acceptable.
- **Standalone data-protection licence.** Near cost, so it will not clear a budget line. Fold into the core fee.
- **Accreditation membership for advice partners.** Councils will not pay for it, and it drifts toward referral economics.
- **Rules-to-code onboarding as a standalone fee.** Capped by coding throughput. Keep it as year-one of the core licence.

## Feature review (nothing removed)

Candidates that look unnecessary for a CTR pilot, based on how the code is wired:

- **Café app** (`src/app/cafe/`) and its `creditor-response` route. The pitch cut these scenes, but the code still ships them.
- **City map and simulation** (`src/app/console/map/`, `sim/`, `MapLayer.tsx`). Demo theatre for the pitch, not product.
- **Duplicate speech stacks.** `useSpeech` (resident app) and `useVoice` (voice component) overlap. Keep one.
- **Pension-credit check skill.** Outside the CTR pilot scope.
- **`/api/reset`.** Demo tooling. Keep, but gate it to non-production.

Core and worth keeping: the CTR skills, consent and receipts, caseworker queue, audit trail, rule-version display, and resident chat.

## Open questions and unverified facts

- [ ] Council willingness to pay: no price points verified.
- [ ] CRF eligibility: can Crisis and Resilience Fund money pay for software?
- [ ] LIFT's reach (100+ councils is a vendor claim) and whether it has lender links.
- [ ] Whether the StepChange handover fee needs FCA review.
- [ ] The 62% take-up figure is Policy in Practice modelling, not official.
- [ ] The £7.4bn arrears figure is a CSJ estimate for 2025/26.
- [ ] The LGA £2bn gap and the prevention cost figure are not verified.
