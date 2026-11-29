# Frontline: the AI caseworker (agent-first version)

> **Planning document from the morning of 29 Nov 2026, kept for the record.** It was written before the build and parts of it were later changed or cut (for example the Cambridge case and the café pitch). See [`README.md`](README.md) for what was built and what is simulated.

**Status:** draft for team review, written 10:47 on Sun 29 Nov 2026 (Om). It responds to Abhi's [`MAIN_IDEA_3.md`](https://github.com/CriticalRegion/oxford-finhack-26/blob/main/MAIN_IDEA_3.md) and Sanjiv's `FRONTLINE_MARKET_PITCH.md` (PR #2). Not agreed yet. Abhi makes the final call.

**What this file does not change:** the case model, statuses, audit rules, honest outcome labels and seeded café figures in [`FRONTLINE_PRODUCT_SPEC.md`](FRONTLINE_PRODUCT_SPEC.md). Nothing is built yet, so everything below is the build target, not a description of working software.

## One sentence

Frontline is an AI caseworker for money emergencies: it works out what has happened to a household or small business, finds every route of help that applies, does the legwork, and hands a human a package to approve.

## Why this version

| Version | Direction | What it gets right | What it costs |
|---|---|---|---|
| MAIN_IDEA_3 (Abhi) | Bigger: one collapse, twelve layers | A live moment, the room takes part, real breadth | Twelve separate features, several unverified beats, no single buyer |
| Market pitch (Sanjiv) | Narrower: one council, one benefit | One buyer, honest claims, positioned against LIFT | The AI only asks four closed questions, which a web form could do |
| **This file** | One agent, many skills | Keeps the breadth as skills of one agent, keeps one buyer, and makes the AI the product | A free-form agent is less predictable on stage (see fallbacks) |

The household, the café and the insolvency claim stop being separate features. They are situations the same agent meets, and each kind of help is a skill it can use. Skills are independent, so the team builds them in parallel and cuts them from the bottom of the list.

## The problem and the insight

- **The money exists and isn't reaching people.** An estimated £24.1bn of income-related benefits and social tariffs goes unclaimed in Great Britain in 2025/26, across more than 7 million households. Council Tax Support is among the largest by both amount and number of missed claims. [Policy in Practice, Missing Out 2025](https://policyinpractice.co.uk/publication/missing-out-2025)
- **The bottleneck is expertise, not information.** The rules are public, but there are dozens of schemes and they differ by council. Knowing which ones fit a particular person is an adviser's job, and advisers are scarce.
- **Local rules really do differ.** In Oxford, a Universal Credit claimant "still need[s] to claim Council Tax Reduction from Oxford City Council". In Cambridge, a Universal Credit claimant "usually [doesn't] need to do a separate Council Tax Reduction claim" because DWP passes the details on, and should contact the council after six weeks of silence. [Oxford](https://www.oxford.gov.uk/benefits-support/who-can-claim) · [Cambridge](https://www.cambridge.gov.uk/council-tax-reduction)
- **Delay costs money.** Oxford says a claim normally starts "the Monday after we receive your submitted form" and to "claim as soon as possible or you may lose the benefit". So the right response to a missed payment is a claim within days, not a reminder letter. [Oxford application process](https://www.oxford.gov.uk/benefits-support/apply-housing-benefit-council-tax-reduction)
- **Scale of the arrears side:** £7.4bn of council tax was outstanding in England at 31 March 2026 (carried over from our earlier research, not re-checked today). [MHCLG](https://www.gov.uk/government/statistics/collection-rates-for-council-tax-and-non-domestic-rates-in-england-2025-to-2026/collection-rates-for-council-tax-and-non-domestic-rates-in-england-2025-to-2026)

**The insight in one line:** the households in arrears and the households missing support are often the same people, and what stands between them is an adviser's time.

## How it answers the organisers' five questions

| Deck question | Answer |
|---|---|
| 1. What problem are you solving? | People and small businesses in money trouble don't get help they qualify for, because working out what applies takes expertise nobody has time to give them. |
| 2. Who has this problem? | Households behind on council tax, small businesses behind on rates or payroll, and the council revenues and benefits team that has to chase them. |
| 3. Why is it painful enough to solve? | £24.1bn unclaimed, £7.4bn of council tax outstanding, and every week of delay loses support. |
| 4. Why does AI make the solution significantly better? | The agent supplies the adviser's breadth to every flagged case at once, in the person's language, and adapts to whatever they say. A form or a reminder call can't do that. |
| 5. Why could this become a real product? | A named buyer that already runs outreach, a measurable pilot, and a skill library that grows council by council. |

On the deck's opportunity map this is **expensive expertise**, **not personalised** and **broken workflows**.

## What the AI actually does

### The loop

The agent runs one loop per case. It is a language model with a small set of tools; it cannot change a case except through those tools, and the server checks every call.

1. **Understand.** It talks with the person by voice or text, in their language. From free speech it proposes structured facts, each tied to the words the person used, and reads them back for confirmation.
2. **Find.** It checks every skill that could apply to this kind of case. Each skill answers one of four ways: applies, does not apply, needs one more fact, or needs a human.
3. **Ask.** When skills need more facts, the agent picks the question that unlocks the most skills and asks it in conversation. This is how it stays short: it never walks a fixed questionnaire.
4. **Act.** For each skill that applies, it drafts the action: a referral, a discount request, a payment arrangement request, a creditor message, a claim draft.
5. **Explain and get consent.** It tells the person what it found, why, and exactly what will be shared, with the source. Nothing is sent without their agreement.
6. **Hand over.** It queues the package for the caseworker with a plain-English summary, whatever language the conversation was in.
7. **Log the gaps.** Anything it could not help with is recorded as a skill gap. That list is Devin's backlog.

### A worked example (synthetic, illustrative)

A demo household misses a council tax instalment. The resident chooses Arabic and says, shown here in English:

> "I missed it because my hours were cut and I started Universal Credit last month. My husband moved out in September."

| Step | What the agent does |
|---|---|
| Understand | Proposes three facts: receives Universal Credit (started last month), income dropped, one adult in the home since September. The resident confirms. |
| Find | Council Tax Reduction: needs two more facts. Single-person discount: applies. Payment arrangement: applies. Debt adviser handoff: does not apply, no other debts mentioned. |
| Ask | Two short questions: "Is the council tax bill in your name?" and "Are you under State Pension age?" Nothing else is asked. |
| Act | Drafts a Council Tax Reduction referral, a single-person discount request from September, and a request to spread the missed instalment. |
| Explain | "I found three things that may help. Here is what I would send to the council and why." Shows each with its source. The resident agrees. |
| Hand over | The caseworker sees one case with three items, in English, each with the confirmed facts, the rule version and the source link. Status: **Referral received**. |

A form built for Council Tax Reduction would never have found the single-person discount, because nobody asked about it. The resident mentioned it in passing and the agent recognised it mattered.

### What the agent can do

| Capability | What it means | Build target |
|---|---|---|
| Talk in the person's language | Voice or text. English, Spanish and Arabic are the candidates; advertise only the ones rehearsed. | Today |
| Understand free speech | Several facts in one sentence, in any order, with corrections. | Today |
| Plan its own questions | Chooses the next question from what the skills still need. | Today |
| Find help across schemes | Checks every relevant skill, not just the one that triggered the case. | Today |
| Notice what a form wouldn't | Picks up side remarks (a partner moved out, hours were cut) and tests them against skills. | Today |
| Know when it doesn't know | An unclear or conflicting answer gets one follow-up, then goes to a human with the open question recorded. | Today |
| Explain with sources | Every finding shows the rule, the version and the public source. | Today |
| Draft the paperwork | Referral, discount request, arrangement request, creditor message, claim draft. | Today |
| Brief the caseworker | An English summary of the case and what needs deciding. | Today |
| Handle a different kind of case | The same loop for a small business: reads the ledger, runs the forecast, drafts a deferral request. | Today, second priority |
| Work from different triggers | A missed payment, a forecast shortfall, an insolvency notice. | Missed payment today; others as skills land |
| Report what it couldn't do | A skill-gap list per council. | Today (a simple log) |
| Phone the person | Outbound calls through a telephony adapter. | Later |
| Read documents | A photographed bill or letter becomes facts. | Later |
| Follow up | Re-contacts after a set time if an application stalls. | Later |
| Talk to creditors by voice | Presents an owner-approved request to a landlord or supplier. | Later |

### What the agent cannot do

These limits are what make an open-ended agent safe to put in front of a council, and they are the answer to most Q&A.

- **It never decides eligibility.** Skills are reviewed code with tests. The model chooses which skills to check and what to ask; the code gives the answer.
- **It never makes an award or a promise.** A benefit decision belongs to the council; a deferral belongs to the creditor.
- **It never sends anything without consent**, and consequential actions wait for a caseworker.
- **It never gives debt advice.** Breathing Space has to go through a debt adviser, so the agent offers a handoff instead. [GOV.UK](https://www.gov.uk/options-for-dealing-with-your-debts/breathing-space)
- **It never asks for a password, a code or a payment.**
- **It never invents a figure.** Every amount on screen comes from a rule or the forecast engine.

### Model versus code

| Work | Done by |
|---|---|
| Conversation, language, wording | Model |
| Turning speech into proposed facts | Model, confirmed by the person |
| Choosing which skills to check and what to ask next | Model, from the skills' own replies |
| Whether a skill applies | Reviewed, tested code |
| Cash-flow arithmetic | Deterministic forecast engine |
| Writing to the case, queue and audit log | Server, after checking consent, role and scope |
| Approving a referral, discount or arrangement | Caseworker |
| Enabling a new skill | Human reviewer |

### The agent's tools

| Tool | What it does |
|---|---|
| `get_case` | Returns the signal, known facts and history for this case only. |
| `propose_facts` | Records proposed facts with the person's own words as evidence; the person confirms or corrects. |
| `list_skills` | Lists the skills enabled for this council and case type, with the facts each needs. |
| `check_skill` | Runs one skill against the confirmed facts and returns its result. |
| `run_forecast` | Runs the cash forecast for a business case, with or without a proposed change. |
| `draft_action` | Prepares a referral, request or claim draft from a skill's result. |
| `request_consent` | Shows the person exactly what would be shared and records their answer. |
| `submit_for_review` | Writes the consented action to the caseworker queue. The server refuses it without consent. |
| `note_for_caseworker` | Adds context that isn't a fact or an action. |
| `handoff_to_human` | Stops and routes the case to a person, with the reason. |
| `log_skill_gap` | Records a need no skill covers. |

### Skill interface

Every skill has the same shape, which is what lets four people (and Devin) build them in parallel.

```ts
type SkillResult =
  | { status: "applies"; action: ActionDraft; why: string }
  | { status: "does_not_apply"; why: string }
  | { status: "needs_fact"; fact: FactKey; hint: string }
  | { status: "needs_review"; why: string };

interface Skill {
  id: string;
  version: string;
  sourceUrl: string;                 // the public page the rule comes from
  councils: string[] | "any";
  subject: "household" | "business";
  requiredFacts: FactKey[];
  check(facts: Facts): SkillResult;  // pure, deterministic, unit-tested
}
```

### Skills, in build order

| Priority | Skill | Applies when | Output | Source |
|---|---|---|---|---|
| 1 | Council Tax Reduction, Oxford | Oxford bill, liable, working age, on Universal Credit | Referral to the benefits team | [Oxford](https://www.oxford.gov.uk/benefits-support/who-can-claim) |
| 1 | Single-person discount | The payer lives alone, or everyone else is disregarded | 25% discount request; a separate process from Council Tax Reduction | [GOV.UK](https://www.gov.uk/council-tax/who-has-to-pay) |
| 1 | Payment arrangement | An instalment has been missed | Request to spread the amount; the officer decides | None; officer discretion, no public eligibility rule |
| 2 | Café cash forecast and deferral | A payroll shortfall inside 14 days | Forecast, one deferral request, replay after the answer | Spec section 5 |
| 2 | Council Tax Reduction, Cambridge (built by Devin) | Cambridge bill, working age, on Universal Credit | Usually no separate claim; a chase if six weeks have passed | [Cambridge](https://www.cambridge.gov.uk/council-tax-reduction) |
| 3 | Deposit-at-risk claim draft | A saved Gazette notice matches a payment in the seeded ledger | A draft claim for a reviewer | Spec section 11 |
| 4 | Debt adviser handoff | The person mentions other debts | Offer of a debt adviser; never advice | [GOV.UK](https://www.gov.uk/options-for-dealing-with-your-debts/breathing-space) |
| 4 | Broadband social tariff signpost | On Universal Credit | A signpost only | Our earlier research; not re-checked today |

**Roadmap, not built:** scam alerts, debt loops between businesses, loan recomputation, live onboarding of any council a judge names.

**The café and the council buyer.** Sanjiv's objection is that business finance isn't the council's job. Councils do collect business rates and can reduce a bill through hardship relief, so a café behind on rates is a revenues-team case too. [GOV.UK](https://www.gov.uk/business-rates-relief/hardship-relief) The arithmetic in the spec stays as it is; whether the deferred obligation is labelled rent (a landlord answers) or a rates instalment (the revenues officer answers) is a team decision.

## What Devin does

Devin is how the agent learns. A new council or scheme is a new skill, and a skill is small, sourced and testable, which is the kind of task Devin does well.

1. A reviewer picks an official source and a skill gap the agent has logged.
2. Devin writes the skill against the interface above, plus known-answer tests, on a branch.
3. The team checks the expected outcomes against the source independently.
4. A reviewer enables the version. Earlier cases keep the version that decided them.

**The demo proof:** before the Cambridge skill exists, a Cambridge resident gets "no skill for this council, sent for review". After it is enabled, the same resident gets Cambridge's route, which genuinely differs from Oxford's. Keep a labelled pre-run; a live run started at 0:00 is a bonus.

## Five-minute demo

| Time | What happens | What the judges see |
|---|---|---|
| 0:00 | Hook: £24.1bn unclaimed, and the Oxford rule that makes delay costly. Start the Devin run. | The problem and who has it. |
| 0:30 | A judge scans a QR code and speaks to the agent in their own language, as a demo resident. | The agent's working panel on the big screen: facts appearing in English, skills being checked, one question asked. |
| 1:45 | The judge adds something unscripted, for example "my partner moved out". | A new skill lights up: single-person discount. |
| 2:15 | The resident consents. The caseworker opens the package and approves. | **Referral received**, with evidence, rule version and source. |
| 2:45 | A different case: the café owner says payroll is short. The same agent runs the forecast and drafts the deferral; the approver answers. | £1,200 short becomes £400 at payday, with the later shortfall still shown. |
| 3:30 | Devin: the Cambridge resident, before and after the new skill. | The diff, the passing tests, and a different route for the same person. |
| 4:15 | Close: the buyer, the pilot measures, the skill library growing. | The approval queue as the final screen. |

**Fallbacks.** Seeded personas with known answers. Text if voice fails. A teammate if the judge's phone won't join. A scripted curveball if the judge's own is out of scope, in which case the agent logs a skill gap, which is itself worth showing. Browser only; no calls to judges' phones.

## Real and simulated

- **Real:** the conversation and languages, fact extraction, the agent's choice of questions and skills, the rules as tested code from public sources, the forecast arithmetic, the writes to the review queue, Devin's code and tests.
- **Simulated and labelled:** the households, the café and its ledger, the missed-payment signals, the council identity ("Demo Council", no real logos), the creditor role.

## Buyer, alternatives and pilot

**Buyer:** a council revenues and benefits team. The same team collects council tax and business rates.

| Alternative | What it does (from their published pages only) | Where Frontline differs |
|---|---|---|
| Policy in Practice LIFT | Identifies struggling households and contacts them by letter, email or SMS at scale. [Case study](https://policyinpractice.co.uk/case-study/eroy) | Frontline holds the conversation and prepares the case. It would use a list like LIFT's as its input. |
| Voicescape | Automated outbound calls and SMS to residents in arrears, triaging those who want to talk through to an officer. [Nottingham case study](https://voicescape.com/how-nottingham-city-council-reduced-in-year-arrears-with-voicescape-collections) | Frontline does the conversation the officer would have had, in the resident's language, and looks for support rather than payment. |
| Benefits calculators | A person enters savings, income and outgoings and gets an estimate. [GOV.UK](https://www.gov.uk/benefits-calculators) | The person has to find the calculator and have the paperwork. Frontline comes to them when a warning fires and completes the handoff. |

Voicescape's case studies are also evidence that councils pay for outreach of this kind. The overlap with all three has only been read from their marketing pages; say "from what they publish" on stage.

**Pilot:** one council, one flagged cohort, measured against current outreach. Measures: referrals completed, applications completed within 30 days, staff time per completed case. Never claim money saved or homelessness prevented from the demo.

**Pricing:** not set, and no number to quote. The hypothesis to test is an annual licence per council plus a fee per completed case.

**Growth:** each new council is a set of skills. The same agent then serves housing associations (rent arrears) and utilities (social tariffs).

## Against the judging criteria

| Criterion | Weight | What carries it |
|---|---|---|
| Problem & Insight | 25% | Arrears and unclaimed support are the same households; expertise is the bottleneck; two councils' rules differ in a sourced way. |
| Application of AI | 20% | The agent is the product: free speech in any language, its own question plan, help found that nobody asked about, and clear limits. |
| Prototype & Execution | 20% | A live conversation, a real queue write, real rule checks with tests, a forecast that replays. |
| Commercial Potential | 20% | A named buyer, a pilot with measures, evidence councils already buy outreach, a skill library that compounds. |
| Pitch & Clarity | 15% | One sentence, one agent, two situations, one curveball. |

## Build plan

| Lane | Owns | First checkpoint |
|---|---|---|
| Agent | The loop, the tools, the conversation (text first, then voice) | A text conversation ends in confirmed facts and a list of skill results |
| Skills and Devin | The skill interface, Oxford, single-person discount, payment arrangement, Cambridge via Devin, tests | Three skills return correct results for the seeded personas |
| Command centre | Case list, agent working panel, caseworker queue, audit, hosting and database | A referral written by the agent appears in the queue on the hosted URL |
| Café and delivery | Forecast skill and deferral flow, then the deck, backup video and submission | The spec's seeded balances reproduce exactly |

| Time | Target |
|---|---|
| 11:15 | Direction agreed; skill interface and case contract committed; host and database chosen |
| 12:30 | Core path by text: conversation, Oxford skill, consent, referral in the queue |
| 13:30 | Two more household skills, voice, the café; first full rehearsal and a backup recording with sound |
| 14:00 | Feature stop |
| 15:30 | Submitted on BuilderBase (official close 16:00) |

**Cut order:** priority 4 skills, then priority 3, then the café, then voice (keep text). The agent loop, the Oxford skill and the queue always stay.

**Decide now:** the host. SQLite on a serverless host such as Vercel or Netlify does not persist between requests, so pick a host with a disk or a hosted database before anyone builds on it.

## Q&A

| Question | Answer |
|---|---|
| Isn't this a chatbot? | A chatbot answers questions. This works a case: it gathers facts, checks rules, drafts the paperwork and puts it in front of the person who can approve it. |
| What if the AI is wrong? | It can't be wrong about eligibility, because code decides that. If it mishears, the person corrects the facts before anything is sent. If it is unsure, a human gets the case. |
| How is this different from a benefits calculator? | A calculator waits to be found and needs the person's paperwork. Frontline starts from the council's own warning and finishes the handoff. |
| Doesn't LIFT or Voicescape do this? | From what they publish, they find people and get them on the phone. Frontline is the conversation and the case file that follow. |
| Who is accountable? | The caseworker approves every referral, and every decision shows the rule version and source. |
| Could it be mistaken for a scam? | It never asks for money, codes or passwords, and in a pilot the council would host and brand it and publish a callback route. |
| What did Devin do? | It wrote the Cambridge skill and its tests from the council's public page. A reviewer checked both before it went live. |
| How does it scale? | One skill at a time. The agent's own gap log says which skill to build next. |
| What is real in the demo? | The conversation, the rules, the forecast and the queue. The people, the café and the council are synthetic and labelled. |

## Open items

- [ ] Abhi and Sanjiv agree or amend this direction.
- [ ] Café obligation: rent with a landlord, or a rates instalment with the revenues officer.
- [ ] Organisers: may a judge use their own phone in the browser?
- [ ] Voice provider and which languages actually work on a phone.
- [ ] Devin access for the Cambridge skill; save a labelled pre-run.
- [ ] Re-check the £7.4bn figure before it goes on a slide.
- [ ] Read the LIFT and Voicescape product pages properly before naming them on stage.
