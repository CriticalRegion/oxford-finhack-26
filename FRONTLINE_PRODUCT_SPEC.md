# Frontline product specification

> **Planning document from the morning of 29 Nov 2026, kept for the record.** It was written before the build and parts of it were later changed or cut (for example the Cambridge case and the café pitch). See [`README.md`](README.md) for what was built and what is simulated.

Frontline is an early-intervention platform for organisations that help people and businesses in financial difficulty. It receives a warning, opens a case, uses the organisation’s policy to identify the next action, and helps the affected person take that action. It records the outcome and hands the case to a human wherever judgment or authority is required.

The first release handles two problems through the same case system. A council can reach a household after a missed payment and prepare a support referral. A business adviser can act on an approaching payroll shortfall and see how a creditor’s response changes the forecast. The Oxford street view is the way an operator follows these cases and the way the team shows the product in five minutes.

[Original Frontline proposal](MAIN_IDEA_2.md) · [Team selection criteria](IDEA_CRITERIA.md)

## 1. Users, buyers and outcomes

| Role | What they need from Frontline |
| --- | --- |
| Resident | Verify who is contacting them, continue in a supported language, understand what they are agreeing to, and see what happens next. |
| Business owner | See when cash will run short, understand which obligations contribute to the gap, and approve a proposal before it goes to a creditor. |
| Caseworker or adviser | See the evidence behind a suggested action, correct a mistake, review a referral, and hand off a case with its history intact. |
| Creditor | Receive one specific request, see the payment and date involved, and accept or decline it within the authority of their role. |
| Organisation administrator | Configure the intake source and supported policies, assign reviewer access, approve policy changes, and review outcomes and failures. |

The first buyer is a council’s revenues and benefits service or a council-funded advice team. The household workflow is the first pilot. The café workflow proves that the same case system can also support a business adviser. A pilot compares completed referrals, downstream application completion where observable, and staff time per completed case against the team’s existing outreach. Housing costs and avoided arrears are longer-term measurements. A completed referral alone generates no estimate of prevented evictions, money recovered, or jobs saved.

## 2. Release scope

| Capability | First release | Later rollout |
| --- | --- | --- |
| Intake | Manual entry and a documented authenticated API for missed-payment events and dated business cash records. Repeat submissions are safe. | Adapters for authorised council, accounting and banking sources. |
| Household support | One Oxford Council Tax Reduction screening path, verified multilingual contact, a referral review queue, and a record the resident can see. | Additional policies, partner referral APIs and broader outreach channels. |
| Business support | Cash-flow forecast, one rent-deferral proposal per case, recorded owner approval, creditor acceptance or decline, and a recalculated forecast. | Multiple creditors, partial offers and additional recovery actions. |
| Council onboarding | Import one reviewed second council policy through the same rule interface. Devin prepares the candidate policy change and tests. | More schemes and adapters approved by each participating organisation. |
| Public insolvency signals | Optional No. 30 case after the two release workflows pass acceptance. See section 11. | Issuer-side integration for reviewing and submitting claims. |

The launch data is fictional. A pilot can receive real alerts after the participating organisation approves the data, contact process and integrations it will use. All case statuses describe actions Frontline can verify. A queued referral, an approved application and a completed payment are distinct events.

## 3. Shared case workflow

1. **Receive a signal.** The source supplies an organisation, an external event ID, a subject reference, the event type and the time it occurred. Frontline validates and stores the signal. The same source and event ID return the existing case on retry. A genuinely new signal for an open case is added to its evidence instead of opening another case for the same subject and workflow.
2. **Prepare an action.** Household cases run a pinned policy version against the facts available. Business cases run a pinned forecast against dated cash events. The result identifies the next action and the evidence that led to it.
3. **Get the required approval.** A resident confirms the information and consents to sending a referral. A business owner approves a creditor proposal. The authorised creditor or reviewer makes their own decision where the workflow requires it.
4. **Record the outcome.** An action succeeds when the destination records it. A referral must exist in the review queue. A deferral must have an authoritative acceptance recorded before it changes the live ledger. A proposed deferral can be previewed as a scenario at any time.
5. **Handle an exception.** A missed call, withdrawal of consent, uncertain policy result, declined proposal or failed handoff creates a visible next step. An operator can close or escalate the case with a reason. A failed action retains its last confirmed state, evidence and retry history.

| Status | Meaning | Allowed next step |
| --- | --- | --- |
| New | Valid warning received. | Begin assessment or close with a reason. |
| Assessing | Facts are being collected or a forecast is being calculated. | Prepare an action or refer to a reviewer. |
| Awaiting response | A resident, owner or creditor needs to respond. | Record the response, retry contact, escalate or close. |
| Needs review | An authorised human has a decision to make. | Accept, return for more information or close with a reason. |
| Action recorded | Frontline has evidence that the action reached its intended destination. | Follow up, record a downstream outcome or close. |
| Closed | The most recent confirmed outcome and closure reason are recorded. | Reopen with a reason if new evidence arrives. |

Store actions and case events separately from case status. For instance, the household workflow moves to **Needs review** when the referral arrives. The street can still show the outreach goal was achieved, labelled **Referral received**. **Approved** is reserved for a later reviewer decision. For the café show **Payroll covered in forecast** only when the selected scenario can cover payroll on its due date. Keep later alerts visible.

## 4. Household support

### Entry and contact

The first trigger is one missed council-tax instalment from a council source. The alert opens a case with a council reference and missed-payment date. A missed payment starts outreach and does not determine support entitlement.

The resident opens a case-scoped invitation through a council-branded portal. They confirm their contact preference, choose English, Spanish or Arabic, and consent to begin. The portal shows which organisation is making the call and a short-lived reference that matches the assisted voice session. The voice session never asks them to read a verification reference aloud, provide credentials, or make a payment. A resident who is unsure can leave the session and contact the council through its published contact route.

The first release uses a live browser voice session with the same questions available as text. An outbound phone adapter can be connected behind the same contact flow where the organisers or partner approve it. Text remains available if microphone access fails, speech is unclear, or a language is unavailable on the device. An unanswered contact remains in the queue for follow-up. The app avoids disclosing case details in voicemail or any unauthenticated notification.

### Screening and handoff

The first policy is a narrow Oxford Council Tax Reduction screening route for a working-age resident who reports a council-tax liability and receives Universal Credit. The aim is to establish whether the case is ready for the appropriate review or application route. The required screening facts are council named on the bill, liability for the bill, working-age or pension-age category, and Universal Credit status. A Council Tax reference and available evidence may be recorded for the reviewer. The screening result has three possibilities:

- **Ready to refer.** All four required facts are confirmed and match the supported route. Show the resident what will be sent, then write the confirmed referral to the review queue.
- **Outside the supported route.** The required facts are complete and at least one puts the case outside this policy’s scope. Show the appropriate council’s official support route if known, otherwise offer a caseworker handoff. Keep the outcome distinct from a refusal of support.
- **Needs human review.** Any required fact is missing, uncertain or conflicts with another record. Check for this outcome before applying the scope check. Record what needs clarification and route it to a caseworker with the resident’s agreement.

The referral includes the case reference, confirmed facts, consent timestamp, language, policy version, source URL, proposed next step and any unresolved questions. The resident sees **Referral received** when the queue write succeeds. Reviewers can assign the case, ask for more information, record a decision and close it with a reason. A completed call without a successful handoff stays actionable in the operator view. The referral is an internal workflow record. Any external submission requires an integration and an authorised reviewer.

[Oxford eligibility guidance](https://www.oxford.gov.uk/benefits-support/who-can-claim) · [Oxford application process](https://www.oxford.gov.uk/benefits-support/apply-housing-benefit-council-tax-reduction)

## 5. Small-business cash intervention

### Inputs and forecast

The owner or adviser supplies a starting cash balance and dated cash events such as confirmed revenue, expected invoice receipts, rent and payroll. Each event has a type, direction, amount, currency, due time, confidence and source reference. The first release supports GBP and integer pence. Use the input’s explicit time zone and order events by timestamp. If an incoming payment and an obligation share a timestamp, apply the obligation first unless cleared funds are explicitly confirmed. A forecast shows the running balance and flags each obligation that available cash cannot cover.

The case opens when an unpaid payroll event falls short within the 14-day forecast. The baseline is saved with the case. An unconfirmed receipt is visible as an assumption and does not fund the confirmed-cash view. A separate scenario can include expected receipts with their labels intact.

### Proposal, response and replay

The adviser selects the rent obligation and proposes a specific new due date. The system previews the revised timeline and the owner approves what may be shared. An authorised creditor can accept or decline the proposed change through a case-scoped link. Acceptance records the creditor, original and revised dates, timestamp and amount. The same rent event moves to the new date and remains payable. Decline preserves the original date. The system reruns the forecast from the same data and shows the first remaining shortfall if the proposal is insufficient.

| No. 21 seed data | Amount or result |
| --- | ---: |
| Opening cash | £5,100 |
| Day 4 rent | £1,600 out |
| Day 9 payroll | £4,700 out |
| Baseline cash after payroll | −£1,200 |
| Accepted proposal | Move £1,600 rent from day 4 to day 12 |
| Cash after payroll with accepted proposal | £400 |
| Cash after deferred rent without new receipts | −£1,200 |

The result is **Payroll covered in forecast, later shortfall remains**. This demonstrates a specific intervention and preserves the remaining risk. The Oxford showcase uses a participant acting as a fictional landlord. A pilot can use a real creditor’s authorised decision. The product records agreements and recommendations and leaves payment execution to the parties’ existing systems.

## 6. Council onboarding through Devin

Oxford is the first published policy. Cambridge is the second release fixture and uses the same policy interface. Its published guidance describes a separate working-age scheme for Universal Credit recipients. Limit the implementation to the screening and referral route for the agreed case types. Policy scope and the effective version appear in the operator view. [Cambridge Council Tax Reduction guidance](https://www.cambridge.gov.uk/council-tax-reduction)

An administrator selects an official council source and a supported policy family. Devin prepares the mapping from published guidance to the existing policy interface, a source-to-rule summary, and the proposed code and tests on an isolated branch. The product records the session link and version when available. Fixtures with independently checked expected outcomes cover a case inside the supported path, a case outside it, and a case with insufficient information. A human reviewer checks the official source, effective date, scope and tests before enabling the policy. A policy run stores the exact version used. A revision applies to new assessments after approval and a reviewer can explicitly re-evaluate an existing case.

For the showcase, have a labelled pre-run Cambridge version available. Start any live Devin run at the opening and use it as an additional proof point. The release remains usable with reviewed policies if Devin session access is delayed. Council onboarding in this release means adding a reviewed policy and routing configuration. Operational onboarding also requires the council’s approval, source access and reviewer setup. [Devin session API](https://docs.devin.ai/api-reference/v3/sessions/post-organizations-sessions)

## 7. Screens

| Screen | Required information and actions |
| --- | --- |
| Command centre | Oxford street and a keyboard-accessible case list. Show warnings, actions waiting for a response, open reviews and outcomes. Select an address or filter by status to open the corresponding case. Use visible text with every colour status. |
| Case detail | Source and time of the warning, facts used, call or contact status, policy or forecast explanation, proposed action, outcome and chronological history. Actions shown depend on the operator’s role. |
| Resident portal | Case reference, organisation and verification status, language choice, consent, voice or text session, referral summary and next step. The scoped link grants access to this case only. |
| Café and creditor views | Baseline and revised cash timelines, proposed payment date and amount, owner approval, creditor response and remaining risks. A creditor sees only the proposal they are authorised to respond to. |
| Policy review | Organisation, council, source, effective date, version, tests, reviewer decision and Devin session link when available. |

Use one command-centre shell and one case inspector for both workflows. The first visual milestone is a readable street with two interactive properties and a corresponding case list. A 3D view can replace the street illustration once it preserves the same interaction and stays smooth on the presentation device. Time to help runs from the first signal to the first confirmed action, with the action named next to the elapsed time.

## 8. Data and implementation decisions

The first release is one TypeScript web application with a React UI, a Node.js API, and SQLite for a single deployment. The database is the authority for cases and decisions. A seed command loads a fictional organisation, two cases, their policies and the café ledger. Use a clean-checkout start command and a separate seed reset confined to fixture data. Keep provider credentials server-side and expose provider availability separately from service health. Voice and Devin adapters have credential-free local paths. Durable storage allows the product to restart with case state intact.

| Record | Required fields and relationships |
| --- | --- |
| Organisation and membership | Organisation ID, enabled sources, policy versions, user IDs and roles. Every case belongs to exactly one organisation. |
| Signal | Organisation ID, source, external ID, subject reference, event type, occurrence time and validated evidence. Unique across organisation, source and external ID. |
| Case | ID, organisation, workflow, subject reference, current status, owner, opening time, latest outcome and version for concurrent updates. |
| Contact session | Case, channel, locale, consent and contact outcome. Store the structured answers needed for review and suppress transcript retention by default. |
| Policy version and assessment | Council, programme, source URL, effective date, supported scope, version, reviewer and decision. Assessment stores the version and facts used. |
| Ledger event and forecast | Case, baseline version, dated events, calculation inputs and resulting payment shortfalls. Forecast separates confirmed inputs from scenario assumptions. |
| Action | Case, type, author, approval, operational mode, destination, status, result and idempotency key. A referral and a creditor proposal use different payloads. |
| Case event | Case, actor, event type, timestamp, referenced records and reason where applicable. Append an event whenever a state or consent decision changes. |

The API accepts authenticated signals, exposes case lists and detail to members of the owning organisation, and accepts explicit actions for contact consent, referral submission, review, owner approval and creditor response. Each mutation checks the actor’s role and case scope. Repeat mutations with the same idempotency key return the original outcome. Updates based on an obsolete case version ask the operator to refresh. Store the durable action and audit entry in the same database transaction. The UI renders the committed server state so a retry or refresh cannot create a second referral or duplicate approval.

In local fixture mode, operators use named synthetic accounts. A pilot uses authenticated organisation accounts and case-scoped resident or creditor links that expire and can be revoked. An operator can see only the organisation they belong to. The demo street uses fictional case-to-address assignments. Pilot maps show aggregates or anonymised locations to viewers without record access. Approved hosting, access rules, contact permissions and data retention are pilot deployment gates. [ICO data-sharing guidance](https://ico.org.uk/for-organisations/uk-gdpr-guidance-and-resources/data-sharing/data-sharing-a-code-of-practice/lawful-basis-for-sharing-personal-data/)

## 9. Four-person build order

| Owner | Owns | First integration checkpoint |
| --- | --- | --- |
| Voice and resident flow | Portal, contact choice, session verification, supported languages and answers. | An invited participant completes the questionnaire through voice or text and sends a confirmed answer record. |
| Household rules and Devin | Policy schema, Oxford and Cambridge rules, accepted fixtures, referral creation and review. | The same answers run under two reviewed policies and a referral reaches the queue. |
| Business finance | Ledger, payroll trigger, proposal, scoped creditor response and forecast replay. | No. 21 shows the exact seeded figures for baseline, accepted and declined scenarios. |
| Command centre and integration | Shared API contract, database, roles, street and case detail, deployment and rehearsal. | Both case types render from persisted records and update after the relevant action. |

Start with the case and action contracts, schema migrations and seed fixtures. The voice and café workstreams can then use the same action format while the shared UI is built. By 12:30, aim for both cases completing their core flows from prepared inputs. Rehearse by 13:30 with credentials available and with the voice or Devin fallback. Record one complete run with sound. Stop feature work at 14:00 and use the remaining time for fixes and submission. Aim to submit by 15:30, subject to any updated event instructions.

## 10. Release acceptance and five-minute walkthrough

The release is ready when the following checks pass from a clean checkout with seeded data:

1. A duplicate missed-payment signal returns the same case and produces one open referral after repeated submission attempts. The case and its history survive a restart.
2. A resident can choose a supported language, verify the session and complete it through voice or text. Withdrawing before submission leaves no queued referral. A confirmed submission produces a queue entry with the same facts and source the resident saw.
3. Incomplete or conflicting answers route to human review. The resident and reviewer views agree on the status. The public policy link and exact policy version are visible to the reviewer.
4. The Oxford and Cambridge policies pass independent examples for the supported, outside-scope and incomplete outcomes. An unreviewed policy cannot become active or change earlier decisions.
5. The café baseline is £1,200 short at payday. A declined proposal preserves it. An accepted day-12 deferral leaves £400 at payday and exposes the £1,200 later shortfall. A duplicate response cannot move the rent twice.
6. A resident or creditor link cannot view another case. An operator from another organisation cannot see or change either case. An expired link and unreachable provider have readable recovery paths.
7. The map and case list reflect committed outcomes. Every green property displays the confirmed action or the scoped forecast result that caused the change.

| Time | Walkthrough |
| --- | --- |
| 0:00 | Introduce the shared street and start a Devin session if available. |
| 0:30 | Open No. 12, complete one short call, and inspect the actual referral in the review queue. |
| 1:50 | Open No. 21, show the baseline, choose the creditor response and replay the forecast. Point out the later rent obligation. |
| 3:10 | Run the same household screening inputs with the second council policy. Show the source, rule change and test results. |
| 4:15 | Open both cases in the command centre and show the confirmed outcomes. Close with the pilot measures of completed applications and staff time per completed case. |

## 11. Stretch and production boundary

Build No. 30 only after the two case flows, policy review and fallbacks work. A public Gazette insolvency notice supplies a company and date. A seeded issuer ledger contains explicit merchant identifiers linked to the affected company. Frontline flags payments for review and prepares one evidence-backed draft claim in the existing queue. Label saved notices as replayed and issuer transactions as synthetic. The output is a draft for a claims reviewer. Keep transfer reversal and cross-bank recovery outside the first release because they require a separate payment mechanism and partner agreements. [The Gazette insolvency notices](https://www.thegazette.co.uk/insolvency)

A live pilot requires an accountable organisation, an approved support pathway, access to an authorised intake source, staff who receive escalations, verified contact channels, and reviewed data handling. Those are deployment prerequisites. The first release proves the product behaviour with synthetic inputs and working internal actions. The organisation can then validate whether the workflow improves outcomes on its own cases.
