# Frontline: 5-minute script for four speakers

Written 15:47 Sun 29 Nov 2026 by @tudor's session. About 650 spoken words; the demo carries the rest.
Speakers are a suggestion, swap freely: **SANJIV** (problem, close), **ABHI** (console), **OM** (phone, AI),
**TUDOR** (how it works, business model). Figures and sources: `pitch/STATS.md`.

Judging criteria and where each is answered:

| Criterion | Weight | Where |
|---|---|---|
| Problem & Insight | 25% | 0:00 to 1:00 |
| Application of AI | 20% | 1:00 to 1:20, and 3:05 to 3:30 |
| Prototype & Execution | 20% | 1:20 to 3:05 (live demo), 3:30 to 3:50 |
| Commercial Potential | 20% | 3:50 to 4:40 |
| Pitch & Clarity | 15% | one sentence at the start, repeated at the end |

Before going on: `POST /api/reset`, load the console once, console on the projector, phone in OM's hand.

---

## 0:00 Slide 1. The sentence (SANJIV)

"From April 2027, every council in England must wait sixty-three days after a missed council tax payment
before it can take away a household's right to pay by instalments.

Frontline is what the council does with those sixty-three days. The council calls first, and the
conversation ends in a bill the household can pay."

## 0:20 Slide 2. Problem and insight (SANJIV)

"Households owe their councils seven point four billion pounds in council tax. That grew by seven hundred
and eighty-two million in one year.

Here is what we learned. People do ask for help. In a StepChange survey, eighty-six per cent of their
clients in arrears had contacted their council. But in their latest survey, only one in twenty said the
council considered their situation.

Councils send every household the same demand, because the rules push them to, and a small revenues team
cannot assess each case. Then it goes to court and to bailiffs, who on Citizens Advice's figures recover
about thirty pence in the pound. Meanwhile three point three billion pounds of Council Tax Support goes
unclaimed. The help exists. Nobody has the time to match it to the household."

## 1:00 Slide 3. How it works (TUDOR)

"Frontline gives every household the individual assessment the council cannot staff.

One AI agent talks to the resident in their own language. The council's published rules sit behind it as
reviewed, tested code. And every finding leaves by one of three exits: the resident does it themselves
today, the council makes one decision on a finished draft, or a person takes over."

## 1:20 Slide 4. Live demo (ABHI on the console, OM on the phone)

**ABHI:** "This is the duty desk for Demo Council. Everything on it is synthetic. These households were
flagged by the council's own records. Nobody here asked for help. I send today's reminders."
*(Messages, send due reminders. Select CTR-001.)*

**OM:** "I am Amina. The council's message arrives on my phone, and I answer in my own language."
*(Send the first demo line in Arabic or Spanish.)* "I said: my hours were cut, I started Universal Credit,
and my husband moved out in September."

**ABHI:** "On the desk her words become facts in English, each with her own quote as evidence. Watch the
last one. No Council Tax Reduction form asks whether your husband moved out. The single-person discount
has just lit up next to it."
*(Stay silent while it appears.)*

**OM:** "It only asks what it still needs: is the bill in my name, and my age." *(Answer both.)* "Then it
shows me exactly what would be sent, and nothing goes unless I agree." *(Agree.)* "My phone ends on Your
plan: cheaper broadband I can sort out myself today, and what has gone to the council."

**ABHI:** "The caseworker opens one case with three finished items, each with its rule version and public
source. One key each." *(A, A, A.)* "Reviewed. The broadband step never reached this desk."

## 3:05 Slide 6. What the AI does, and cannot do (OM)

"The model does the listening. It understands a resident in three languages, chooses what to ask, and
drafts the hand-over.

It cannot decide who gets help, it cannot write an amount, and it cannot send anything without consent.
Those are refusals in code, with tests. The council decides.

And each council's rules are a small tested function. A Devin session wrote a second council's rules
from its public page today. It stays switched off until a person has reviewed it."

*(If the console shows "Scripted mode", say: "Today's turns are running on our deterministic fallback; the
live model was measured on this hosted app earlier today.")*

## 3:30 Slide 5. What the council gets (ABHI)

*(Press W.)* "Council impact is counted from stored events: conversations held, decisions made, steps
residents took themselves. The staff time is the council's own assumption. At a thousand missed payments
a month and twenty minutes of intake each, that is four thousand officer hours a year spent on decisions
instead."

## 3:50 Slide 7. Who pays, and how we make money (TUDOR)

"Our customer is a council's revenues and benefits team. There are two hundred and ninety-six billing
authorities in England.

Our pricing hypothesis is an annual licence per council, sized by the number of households it bills, plus
a fee to keep each rule assured against that council's published scheme.

We will never charge per case, and never take a share of money recovered. That is the bailiff's
incentive, and it would pay us to push people through.

Why would a council pay? By our own arithmetic, an average council bills about a hundred and fifty
million pounds a year. Last year's fall in collection, nought point three of a point, is roughly four
hundred and fifty thousand pounds for that council. Winning back a tenth of it covers a licence.

The budget exists: the Crisis and Resilience Fund puts eight hundred and forty-two million pounds a year
into prevention. And every council writes its own scheme, so every new council is one rule set, drafted
by Devin and reviewed by a person. That is how this scales."

## 4:40 Slide 8. Real, simulated, the ask (SANJIV)

"What is real: the published rules, the tested skills, the agent and its refusals, consent, and the
caseworker queue. What is simulated, and labelled on screen: the council, every household, and message
delivery.

Our ask is one conversation with a council revenues team.

Today the council speaks last. With Frontline, the council calls first."

---

## If you are running long, cut in this order

1. ABHI's Council impact section (3:30): keep only the first sentence.
2. TUDOR's "the budget exists" sentence.
3. OM's Devin paragraph (keep it if a Cognition judge is in the room).

## Do not say

A saving, a price or a collection uplift as a fact. "Eligible", "approved", "money recovered". That it
predicts risk, or that a text or email is sent. That the 63 days is law today.
