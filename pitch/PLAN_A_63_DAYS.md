# Plan A: "The council calls first, on day 1 of 63"

Written 14:35 Sun 29 Nov 2026 by @tudor's session, on HUMAN @tudor's decision. For any agent or person
picking this up cold. Deadline 16:00, submission 15:30. This is a reframe of the pitch plus three small
changes. It does not replace `pitch/PITCH.md`: the "three exits" stay as the explanation of HOW it works.
Plan A supplies the WHY (the motive) and the money.

## 1. The product in one sentence

> From April 2027 every council must wait 63 days between a missed payment and enforcement. Frontline
> fills those days: the council calls first, and the conversation ends in a bill the household can pay.

Shorter, for the title slide: **The council calls first. Day 1 of 63.**

## 2. The end motive (one, not three)

**Councils collect more council tax, with less chasing.**

Everything else is a consequence of that and is said second: caseworker time is spent on decisions, not
intake (the three exits); households get help they did not know to ask for.

Do not lead with "saves staff time". It sounds like a cost-cutting chatbot and has no revenue upside.

## 3. The story in four beats

1. **Today the council speaks last.** A household misses an instalment. The council sends a reminder
   letter in English about one debt, then a final notice, then goes to court (a liability order), then
   bailiffs. The resident is expected to work out what help exists and apply for it.
2. **The rules are changing.** From April 2027 a household keeps the right to pay by instalments for at
   least 63 days after the first missed payment, and liability order costs are capped at £100. Government
   guidance will push councils towards early engagement and support before enforcement.
3. **Frontline is what the council does in those 63 days.** On day 1 the agent contacts the household in
   their own language, finds out why they missed, and checks every route of help against the council's
   published rules. Each finding leaves by one of three exits: the resident does it today, the council
   makes one decision on a finished draft, or a person takes over.
4. **The result is a bill the household can pay**, reached before the debt hardens, with the caseworker
   only making decisions.

"Calls first" is the proactive angle. It is already true of the app: every case starts from the council's
own signal (`Signal` in `contracts/types.ts`), never from the resident asking.

## 4. How it makes money

- **Buyer:** a council's revenues and benefits team. 296 billing authorities in England.
- **Model (hypothesis, say "hypothesis"):** an annual licence per council, tiered by the number of
  households it bills, plus assurance of each rule against the council's published scheme.
- **Never** per case and never a share of money recovered: either would pay us to push people through,
  which is the bailiff incentive.
- **Value anchor (derived, say "roughly"):** councils collected £43.0bn in-year at a 95.6% collection
  rate, so about £45bn was billed across 296 authorities, about £150m each on average. In-year collection
  fell 0.3 points last year: roughly £450k for an average council. Winning back a tenth of that slip is
  about £45k a year.
- **No price is quoted.** If asked: "we would size the licence against that number in a pilot."
- **Funding route:** the Crisis and Resilience Fund (£842m a year, April 2026 to March 2029) explicitly
  supports preventative work.
- **Growth:** each council publishes its own scheme, so each new council is one reviewed rule set. A
  Devin session drafting a council's rules from its public page is how that scales (the Cambridge skill,
  PR #3, is written and tested but switched off until a human reviews it).

Caveat to have ready: in two-tier areas the district collects the tax but keeps only a small share; the
county and police get the rest. The collection loss is shared between them.

## 5. Figures and sources (all read on 29 Nov 2026)

| Figure | Source |
|---|---|
| £7.4bn council tax outstanding at 31 Mar 2026, up £782m in a year; in-year collection 95.6%, down 0.3 points; £43.0bn collected for the year; 296 authorities | https://www.gov.uk/government/statistics/collection-rates-for-council-tax-and-non-domestic-rates-in-england-2025-to-2026/collection-rates-for-council-tax-and-non-domestic-rates-in-england-2025-to-2026 |
| 63 days before losing instalments; £100 cap on liability order costs; in force April 2027; guidance on early engagement | https://www.gov.uk/government/consultations/modernising-and-improving-the-administration-of-council-tax/outcome/modernising-and-improving-the-administration-of-council-tax-government-response and https://www.gov.uk/government/consultations/improving-enforcement-of-council-tax/outcome/improving-enforcement-of-council-tax-government-response |
| Crisis and Resilience Fund, £842m a year, 2026 to 2029, prevention | https://questions-statements.parliament.uk/written-statements/detail/2026-03-25/hcws1446 |
| 1.7m bailiff referrals in 2024/25; bailiff fees add up to £420 to a debt | https://debtjustice.org.uk/press-release/bailiff-referrals-for-council-tax-soar-by-30-in-two-years |
| About 3m liability orders 2023 to 2024, about £86 each | https://committees.parliament.uk/writtenevidence/135477/pdf/ |
| £26 of arrears recovered per £1 spent on proactive outreach (Bracknell Forest); about £16,000 per family kept out of temporary accommodation | https://policyinpractice.co.uk/case-study/bracknell-forest/ |

The £150m, £450k and £45k figures are our own arithmetic from the first row, not published numbers.

## 6. What to change (in priority order)

Feature stop has passed. 1 is words only and must happen. 2 and 3 are small, visible and optional; ask
the file owner on the board first (`hk log "ASK @abhi: ..."`), and cut either if it is not green by 15:10.

1. **Deck and pitch pack** (owner @sanjiv: `pitch/PITCH.md`, `pitch/deck.html`, re-export `deck.pdf`).
   - Slide 1: title line becomes "The council calls first. Day 1 of 63." Keep "Prototype with synthetic households".
   - Slide 2: after the £7.4bn figure, add beat 1 ("today the council speaks last").
   - Slide 3: keep the three exits, introduced as "what happens in those 63 days".
   - Slide 7: the sentence from section 1, then the model and value anchor from section 4.
   - Slide 8: close on "The council calls first."
   - 60-second pitch and submission summary: open with the sentence from section 1.
2. **Day counter on each case** (owner @abhi: `src/app/console/ConsoleApp.tsx` near line 546, and
   `src/app/console/TrayDetail.tsx` near line 190, where the flagged date is already shown).
   Show "Day N of 63" computed from `signal.occurredAt` (seeded 15 Nov 2026, so day 14 or 15 today).
   Label it "63-day window from April 2027" so it is not presented as current law. Only for
   `missed_council_tax_instalment` signals; nothing on the café case. No contract change.
3. **First contact** (owner @abhi, same file; the QR code is already built at `ConsoleApp.tsx` line 207).
   A control on a case with status New that shows the invitation the council would send, in English,
   Spanish and Arabic, with the resident link. Mark it `FAKE:` and label it on screen "Not sent in this
   prototype". No SMS, no email, no new route.

Out of scope: any new signal type earlier than a missed payment (for example a cancelled direct debit),
any risk score or prediction, any change to `contracts/`.

## 7. Demo line changes (the demo path itself does not change)

- Opening on the console: "These are households the council's own records flagged. Nobody here asked for
  help. This one is on day 14 of 63."
- After the resident conversation: "By day 14 the council knows why she missed, and has three finished
  items to decide on."
- On the Council impact tab: "These are counts from stored events. The minutes are an assumption you can change."

## 8. Honesty rules (unchanged, and they apply to every line above)

- Do not say Frontline predicts or scores risk. It acts on a signal the council already holds.
- Do not present the 63 days as law today. It takes effect in April 2027; the engagement part is guidance.
- Do not state a saving, a price, or a collection uplift as a fact. The value anchor is arithmetic on
  published totals; say "roughly" and "hypothesis".
- Never "approved", "eligible", "money recovered", "family helped". The council decides.
- Everything simulated stays labelled: Demo Council, every household, the signals, the invitation.
- No partnership with any council is implied.

## 9. Questions this framing invites

| Question | Answer |
|---|---|
| Don't discounts reduce the council's income? | Some do: the single-person discount and Council Tax Reduction come out of the council's own tax base. But an unpayable bill is worth less than a smaller payable one, and routes funded by DWP (Universal Credit, Pension Credit) bring outside money to a household that then pays the council. |
| Bailiffs cost the council nothing. Why pay for this? | Their fees are charged to the household, on top of a debt it already could not pay. From April 2027 the council cannot start that route for 63 days anyway. |
| Isn't this Policy in Practice's LIFT? | LIFT and Xantura tell a council who is at risk. Frontline is the contact and the finished case afterwards. Complementary; we would test that with a council. |
| Is the 63 days real? | Yes, announced by government for April 2027, with a £100 cap on liability order costs. The steps on engagement are guidance, not statute. |
| Why a licence, not per case? | Per case or per pound recovered would pay us to push people through. |
