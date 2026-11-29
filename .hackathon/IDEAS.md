# Ideas (from /hackathon:kickoff; /hackathon:pivot reads the runners-up)

Event: Devin Hackathon: Oxford FinHack, 29 Nov 2026. Sponsor Cognition (Devin). Theme: FinTech built with Devin.
Real judging criteria are unknown. Scores use assumed weights: Impact 25, Innovation 25, Technical 20, Devin use 15, Demo 15.
Each criterion is scored 1-5, and /10 is the weighted average doubled. Feasibility (1-5) assumes 4 people and about 7 hours, and isn't part of /10.

**CHOSEN: Frontline, agent-first (FRONTLINE_AGENT.md)** — Om's agent-first version, `.hackathon/ref/FRONTLINE_AGENT.md` (branch `codex/frontline`), building on `.hackathon/ref/FRONTLINE_PRODUCT_SPEC.md` and `MAIN_IDEA_3.md`. Plan is in `.hackathon/PLAN.md`. Devin is load-bearing: it writes the Cambridge Council Tax Reduction skill + tests from the council's public page, and the demo shows the same resident before and after that skill is enabled.

The ideas below were the pre-event shortlist and stay as runners-up for `/hackathon:pivot`.

## Shortlist (scored by the judge agent)

| # | Idea | Imp | Inn | Tech | Devin | Demo | /10 | Feas | Verdict |
|---|---|---|---|---|---|---|---|---|---|
| 3 | Sheet2Service | 4 | 4 | 4 | 4 | 5 | **8.3** | 3.5 | Go, if the detection method changes (see below) |
| 1 | RegPR | 4 | 3.5 | 4 | 5 | 4 | **8.0** | 4 | Go |
| 2 | Perimeter | 3 | 4.5 | 3.5 | 4.5 | 3.5 | **7.6** | 3.5 | Weak on its own; strong combined with 1 |
| 6 | Thesis2Backtest | 2.5 | 2 | 3.5 | 4 | 3.5 | 5.9 | 4 | No-go |
| 4 | ScamPause | 4 | 2 | 3 | 1.5 | 3.5 | 5.7 | 4.5 | No-go on its own; good demo content for 1 |
| 5 | Graduation Cliff | 3 | 2 | 2.5 | 1.5 | 2.5 | 4.7 | 5 | No-go |

**Best combination: 1+2 (likely >8).** One engine handles both: regulatory text or guidance goes in, and a Devin PR with a clause-to-code trace comes out. Perimeter becomes the second demo case. **1+4** is also good: ScamPause's payment flow serves as the mock bank for RegPR, so the PSR APP-fraud rules (£85k cap, optional £100 excess) produce a concrete PR.

### 3. Sheet2Service: Devin as the bank's model-risk engineer
An analyst uploads an Excel model. Devin rebuilds it as a tested Python service and flags formulas that don't do what the model says it does. "Why now": the PRA's model risk rule, SS1/23.
- **Fix needed:** testing a faithful port against Excel's outputs cannot catch the London Whale bug, because the port copies the bug. Devin has to rebuild the model on its own from the labels or a short spec ("VaR = average of ..."), and/or flag cells where the label and the formula disagree.
- **Demo moment:** a red cell: "Excel says X, intended model says Y, 2x understatement", next to the original formula. Uses a recreation of the London Whale VaR error (divides by a sum instead of an average).
- **Risk:** parsing arbitrary Excel files is a deep hole. Use 1-2 prepared workbooks only.
- **Fake:** pre-run the Devin sessions and use a fixed workbook. The live part re-runs the tests.

### 1. RegPR: regulation in, pull request out
Paste an FCA/PSR rule change. Devin, through its API, opens a PR against a mock bank's codebase that implements the change, with a table tracing each clause to lines of code, plus tests.
- **Already done elsewhere:** "Amend" (IBM Bob hackathon) does regulatory redlines to PRs, so other teams may build "Devin for compliance" too. What sets ours apart is a credible clause-to-code trace on a real UK rule (PSR APP-fraud reimbursement).
- **Demo moment:** a judge picks a rule, a GitHub PR appears with the trace table, and the tests go green.
- **Risk:** Devin sessions take 10+ minutes, so a fully live run won't finish during the pitch.
- **Fake:** pre-run PRs for the 3-4 rules a judge can pick from. Start one session live, but show the cached PR.

### 2. Perimeter: is your AI agent doing regulated finance?
Scans an AI agent's tool definitions and code, flags tools that perform activities the FCA already regulates (moving money, lending, advice), and has Devin open a PR that adds guardrails: human approval, limits, an audit log.
- **Careful with the premise:** no FCA document was found saying agents "need authorisation". The FCA's Oct 2026 good/poor practice guidance sets no new rules, and the live policy work is HM Treasury's payments consultation and the Mills Review's "agentic finance" recommendation. Pitch it as "your agent's tools perform activities that are already regulated".
- **Demo moment:** `transfer_funds()` lights up red, and a Devin PR adds the guardrails.
- **Risk:** too abstract for business judges, and the scanning step is mostly LLM labelling.
- **Fake:** one prepared example agent repo.

### 6. Thesis2Backtest (no-go)
A plain-English trading thesis goes in; Devin builds and runs a backtest. Crowded: QuantConnect's AI assistant and Composer already do this. Judges will ask about look-ahead bias.

### 4. ScamPause (no-go on its own)
A UK APP-fraud check before a payment, scored against scam typologies, that pings a trusted contact. The problem is real but the space is crowded, banks already ask "why are you paying?", and Devin is only the build tool here.

### 5. Graduation Cliff (no-go)
Forecasts when a student's interest-free overdraft ends after graduation. A budgeting calculator: low novelty and no reason for Devin to be in the product.

## Apply to any Devin idea
- At kickoff, find out the Devin ACU/session quota and the real submission deadline.
- Pre-run the Devin sessions. A live session is a bonus on top of a cached result, never the demo itself.

## Sources
- Event: https://www.chch.ox.ac.uk/events/devin-hackathon-oxford-finhack
- Devin API: https://docs.devin.ai/api-reference/overview
- Amend (prior art for 1): https://lablab.ai/ai-hackathons/ibm-bob-2-hackathon/diff-and-conquer/amend-regulatory-redlines-in-verified-prs-out
- FCA agentic finance (Freshfields, Oct 2026): https://www.freshfields.com/our-thinking/briefings/2026/10/ai-in-financial-services-fca-good-and-poor-practice-and-the-road-to-agentic-finance
- Excel to Python model risk (arXiv): https://arxiv.org/pdf/1801.09771.pdf
