# Idea generation criteria: Devin Oxford FinHack (Sun 29 Nov 2026)

**Read the whole file before generating anything. Paste-in prompt for your AI is in section 1.**

Goal: **at least 3 incredibly strong ideas** as a team. The test for the shortlist:

> **Would we bet on this beating every other team in the room?**

No idea can guarantee a win. If the answer is "probably not", keep working or drop it.

---

## Contents
0. Rules of parallel generation
1. Paste-in prompt for your AI
2. Event facts and unknowns
3. How strict to be
4. Must-haves
5. Scored strengths
6. Bonuses
7. What won last time, and the quality bar
8. How to generate
9. Originality check
10. Ambition
11. Buildability
12. Demo design
13. Pitch
14. Q&A stress test
15. Honesty, safety and finance rules
16. Devin
17. Red team: try to kill your own idea
18. Scoring
19. Idea card template
20. Merging the team's ideas
21. Final checklist

---

## 0. Rules of parallel generation

1. `git pull` first.
2. Write **only in your own section** of [`IDEAS.md`](IDEAS.md). Never edit someone else's.
3. IDs: Abhi `A1, A2…`, Om `O1…`, Sanjiv `S1…`, Tudor `T1…`.
4. **Generate your own ideas before reading other people's** (including `.hackathon/IDEAS.md`). Reading first anchors you, and we get four copies of one idea. Compare afterwards.
5. **Don't use `/hackathon:kickoff` for this round.** It writes to the shared `.hackathon/IDEAS.md` and `.hackathon/PLAN.md`, so four people running it would collide. Use the prompt in section 1.
6. Commit only your section, then rebase and push:
   ```bash
   git add IDEAS.md
   git commit -m "ideas: <your name>"
   git pull --rebase
   git push
   ```
7. If there is a conflict, **keep both sides**. Never delete a teammate's idea.
8. **Ideas only. No project code before hacking starts.** We don't know yet whether pre-written code is allowed.
9. **Don't lock an idea before the briefing.** Problem statements may be released then.
10. **Abhi makes the final idea choice.** AI never picks.

---

## 1. Paste-in prompt for your AI

Open your AI in this repo and paste:

```
Read IDEA_CRITERIA.md in full before doing anything. Do not read other people's
sections of IDEAS.md or .hackathon/IDEAS.md yet.

We are generating ideas for the Devin Oxford FinHack. Follow IDEA_CRITERIA.md exactly:
1. Diverge: at least 15 one-line ideas, using different areas and lenses from section 8.
2. Cut to the 5 strongest. Be harsh but flexible (section 3).
3. For each of the 5, web-search for existing products, past hackathon winners and
   open-source projects (section 9). Cite links. Never claim "nobody has done this";
   say what you searched and what you found.
4. Red-team each one (section 17). Fix what can be fixed.
5. Score them (section 18) and fill in the idea card (section 19).
6. Show me the top 3, with one recommended. Do not pick for me.
7. Only after I agree, write them into MY section of IDEAS.md. Do not edit anything else.

Never invent statistics, facts, quotes or user stories. Write "unverified" or "unknown".
No project code.
My name is: <Abhi / Om / Sanjiv / Tudor>
```

---

## 2. Event facts and unknowns

### Facts we have
- **Devin Oxford FinHack 2026**, Sunday 29 Nov 2026, Oxford Edge, 37 St Giles', Oxford OX1 3LD.
- One-day FinTech hackathon: build **working financial products in a day**, "using Devin" (Cognition's AI software engineer).
- No coding experience required. Teams of 2 to 4. Our team: Abhi (`abhit-7`), Om (`Infosuii`), Sanjiv (`CriticalRegion`), Tudor (`tizzy1`).
- Audience includes students, finance professionals, entrepreneurs and engineers.
- Judges listed on Builderbase: Hoh Jia Da and Maria Luque Anguita. The organiser mentions VCs.
- Demos: **5 minutes** per team. We don't know if that includes Q&A.
- Prizes (Luma email): Devin credits, USD 200 to 500 per member for the top 3 teams.
- Hacking starts **10:00**. Lunch 13:00. Demos 16:30. Awards 18:00 (see conflicts).

### Areas the organisers name (not exclusive: "any corner of finance")
| Area | Their examples |
|---|---|
| AI financial agents | research, reconcile, advise |
| Investment platforms | build, track, explain portfolios |
| Trading tools | signals, dashboards, workflows |
| Digital banking | accounts, onboarding, money management |
| Payments and lending | pay faster, borrow, assess credit |
| Personal finance | budgeting, saving, planning people stick with |

### The sources disagree
| | Builderbase | Luma email | Christ Church page |
|---|---|---|---|
| Hours | 09:00 start | 09:00 to 18:00 | 08:30 to 18:30 |
| Submission deadline | **15:30** | **16:00** | not stated |
| Finalists | 5 teams | 10 teams | not stated |

`.hackathon/PLAN.md` currently has **16:30 marked as a guess**. **Plan around 15:30** until an organiser confirms.

### Unknown: ask at 09:15
1. Is Devin mandatory? Can we also use Claude Code or our own tools? Do judges score visible Devin use?
2. Is the submission deadline 15:30 or 16:00, and what exactly must we submit?
3. What are the judging criteria and weights?
4. Are there set problem statements, and must we pick one?
5. Are there 5 or 10 finalist teams?
6. Can we arrive with a chosen idea or code, or must everything be built from scratch?
7. What is our Devin quota (sessions / ACUs), and is API access included?
8. Does the 5-minute demo include Q&A?

### Because problem statements are unknown
- The team shortlist should cover **at least 3 different areas of finance**.
- Each idea card says **how it could bend** to fit a different brief.

---

## 3. How strict to be

**Be harsh on weak ideas. Be flexible enough that we don't lose a great one.**

- A great idea with a **fixable** flaw stays. Write the flaw **and the fix**.
- A **clear** failure of a must-have that **cannot** be fixed means it's out.
- **Strengths can offset each other.** An outstanding idea can be weaker in one area.
- **Missing a bonus never kills an idea.** Example: if it's incredibly strong, the judge doesn't need to take part.
- Scores are a thinking aid, not a machine. If your judgement disagrees with the total, say why in one line.
- Don't reject an idea for being **too ambitious** until you've tried to find a smaller core path that keeps the ambition.

---

## 4. Must-haves

### M1. Ambition
**Definition:** a whole system with several parts working together, big enough that people think "you built that in a day?"

Tests:
- Does it have at least **3 meaningful parts** that depend on each other (for example: something that senses, something that decides or acts, something that shows)?
- Is there something technically hard or surprising in it?
- Could "a 5 year old" or one prompt to a chatbot produce most of it? If so, **fail**.
- Does it use the fact that we have 4 people, the harness and AI agents?

| Weak | Strong |
|---|---|
| Upload a file, get a summary | A system that detects, acts, and shows the result changing live |
| Chatbot with a finance prompt | Agents with different jobs working on one shared live state |
| One dashboard of charts | Two sides of a real process connected end to end |

**If it fails:** combine it with another strong idea (only if one sentence still explains it), add the other side of the process, or make it act rather than only report.

### M2. Originality
**Definition:** the product, or the combination and twist, is something we can't find already shipped. **Originality comes first.**

Tests:
- Passes the search procedure in section 9.
- Isn't something we expect several teams here to build.
- The twist is **core**. Removing it changes what the product is. "X but with AI", "X but with voice" or a nicer UI is not a twist.

**Flex:** parts can exist already. A new combination counts when it creates something people couldn't do before.

**Avoid unless there is a truly new twist:** budgeting apps, spending categorisers, "chat with your bank statement", stock-picking chatbots, plain-English backtesters, portfolio explainers, receipt scanners, bill splitters, generic scam-message checkers, generic credit-score explainers, sentiment-based trading signals, generic KYC onboarding.

### M3. A real problem with a one-line pain point
Format:
> **[Specific people]** lose / can't / are exposed to **[concrete harm]** because **[cause]**.

Tests:
- You can name **who** has it, **when** it happens and **what** it costs them.
- You can explain **why now** (a new rule, a new technology, a new kind of threat).
- A stranger understands it from that one line.
- Any number you quote has a **real source link**. Otherwise leave the number out.

Fail: "People find finance confusing."

### M4. Force for good
**Definition:** it feels important, and the world is clearly better if it works at scale.

In finance, look at:
- **Harm:** scams, fraud, coercion, financial abuse, predatory lending.
- **Exclusion:** people who can't get an account, credit or insurance, or pay more because they're poor.
- **Understanding:** people making serious decisions about money they can't understand.
- **Vulnerability:** debt spirals, bereavement, illness, cognitive decline, language barriers.
- **Fairness and trust:** unfair automated decisions, no route to appeal.
- **Systemic risk:** errors or failures that hurt many people at once.

Tests:
- Would the room care even if they'd never invest in it?
- Is the scale real and believable?
- Does the product **actually reduce the harm**, or only describe it?

**Flex:** this doesn't have to be a disaster or charity project. Don't copy any one earlier example (for example, hunger). We want the **feel**: real stakes, real people.

### M5. Fits fintech
- A judge would call it a financial product without being persuaded.
- "A social app with a payment button" is a fail.
- Note which area(s) from section 2 it falls under.

### M6. Buildable today
- **One end-to-end core path** can work live by about **12:30**.
- All features stop at **14:00**. That's about **4 hours** of feature building from 10:00.
- Nothing on the core path needs approval, partnership or access we can't get today (see S8).
- 4 people can build in parallel once the shared data formats are agreed.
- There is a **cut list**: what we remove if we're behind, while the idea still stands.

**Flex:** the full vision can be far bigger than the build. The **core path** must be real.

### M7. Honest about what's fake
- Every idea lists **REAL** vs **SIMULATED**.
- The wow moment shouldn't be pure theatre. **At least one hard, central thing must really work live.**
- Mocks are fine for banks, payments, identity checks, market feeds and slow third parties. Label them in the demo and README.
- Never claim a simulated feature is real.

---

## 5. Scored strengths

Score each **1 to 5**. For all of them: **3 = fine, but forgettable**.

### Tier A: most important (weight ×3)

#### S1. Impact and viability
- 1: trivial annoyance, or the product wouldn't change anything.
- 3: real problem, modest effect, or unclear who adopts it.
- 5: serious harm at large scale, a believable user **and** a believable payer or deployer.
- Ask: who uses it on Monday? Who pays? What stops it?
- At Build Circuit, our team's reading is that impact on a viable problem beat raw technical skill. We have **no judge quotes** confirming it.

#### S2. Wow factor
- 1: forms and text.
- 3: a nice dashboard.
- 5: **one striking visual** that changes live in a way the room instantly understands.
- Ask: what is the single screenshot? What moves, turns red, counts down, lights up or connects?
- At Build Circuit, a live map counting unaccounted people down was that visual. Don't copy it; find the finance idea's own.

### Tier B: high (weight ×2)

#### S3. Clarity in 10 seconds
- 5: a non-technical judge gets the problem and the product from one sentence and one screen.
- Test: say the one-liner to someone. Can they repeat it back?

#### S4. Emotional hook
- 5: we can open with a person's situation and the room leans in.
- **Label it illustrative** unless it's a real, sourced story. Never invent a "real" victim.

#### S5. One clear focus
- 5: however big the system, **one sentence explains it and every feature serves that sentence**.
- Test: for each feature, finish "this is needed because…". If you can't tie it to the sentence, cut it.

#### S6. Room to grow
- 5: obvious next steps, more users or markets, and a reason it becomes more valuable over time.
- This was one of the three official judging points at Build Circuit. Oxford's criteria are unknown.

#### S7. Survives Q&A
- 5: strong honest answers to section 14.

#### S8. No access blockers
- 5: runs with synthetic data and easy-to-get keys.
- 3: one risky dependency with a good mock.
- 1: needs real bank access, regulatory approval, a partner, paid data we don't have, or real users' data.

### Tier C: also scored (weight ×1)

#### S9. Live demo moment
- 5: one moment the audience remembers an hour later, triggered live.

#### S10. Pitch potential
- 5: a natural story: person → problem → live proof → why it matters → what's next.

#### S11. Devin fit
- 1: no meaningful role.
- 3: Devin visibly helps build it.
- 5: Devin is **essential inside the product**, and it would be much weaker without it.
- Keep this flexible until we know how Devin must be used (section 16). If organisers say Devin-in-product matters, **move this to Tier A or make it a must-have**.

#### S12. Demo safety
- 5: works with poor Wi-Fi and slow APIs, has mocks, cached results and a backup video.
- 1: one live call to a slow service decides the whole demo.

#### S13. Splits 4 ways
- 5: four clear areas with agreed contracts and little waiting on each other.

---

## 6. Bonuses

Add **+0.1 each** to the final score. **Absence never counts against an idea.**

- **B1. A judge takes part:** chooses an input, triggers an event, plays a role. It must be safe if they do something unexpected, and must not collect their real personal or financial data.
- **B2. Both sides:** the person in need **and** the responder (bank fraud team, adviser, lender, charity, family member). Only if it's cheap and serves the one sentence.

---

## 7. What won last time, and the quality bar

On 28 Nov we won the voice + video track at Build Circuit with an emergency relief system: AI voice agents calling residents in their own language after a simulated quake, a live map counting down the unaccounted, per-block instruction videos, and both a resident side and a responder side.

**Our team's reading of why it won (not judge feedback):**
- An emotionally strong, force-for-good problem.
- An original **combination** of features in one product.
- Sponsor tech that was deeply used and necessary.
- A pitch that opened on an emotional note and involved the audience.
- Both sides of the product.
- Visible passion.

**What cost us:**
- 76 minutes choosing the idea.
- Demo and pitch preparation took far longer than planned.
- Keys, database and login blocked work.
- One shared live database for rehearsal and testing.
- The feature freeze was overridden, and the backup ended up with no sound.

**The pattern in ideas we liked:** a real crisis or harm, system scale, a live moment, one striking visual, sponsor tech built in.

**Why ideas got rejected:** too small, too generic, not original, not enough force for good, or something anyone could build.

**Copy the pattern, not the content.** An emergency-relief idea with a bank logo on it is not a new idea.

Also see `.hackathon/playbook/WINNING.md` in the harness (version 4.4.2) if your install has it.

---

## 8. How to generate

### Step 1: diverge (at least 15 one-liners, no judging yet)
Use **at least 8 different** starting points.

**By who is hurt:** older people · young people and students · migrants and people sending money home · people with no or thin credit history · gig and cash-flow workers · carers and bereaved families · victims of financial abuse or coercion · disabled or neurodivergent people · people in problem debt · small business owners · charities and mutual aid · fraud and compliance staff · whole communities.

**By moment:** just before an irreversible payment · when refused credit or an account · when an account is frozen · after a death · after being scammed · job loss · first payslip · moving country · a rule change · a market or system failure · a disaster that cuts payments.

**By angle:**
- **Newest capability first:** what became possible this year, including autonomous AI engineers and agents?
- **Flip the side:** give the weaker party the tools institutions already have.
- **New threats:** what harm now exists because of AI itself (voice cloning, deepfakes, agents spending money)?
- **Hidden infrastructure:** what broken process behind the scenes hurts millions?
- **Collective power:** what becomes possible when many people's signals combine, with privacy kept?
- **Proof and appeal:** can someone prove something, or challenge a decision, that they couldn't before?
- **Simulation:** can we show a system failing and being saved, live?
- **Wild card:** at least 2 ideas that sound too ambitious.

These are prompts to think with, not ideas.

### Step 2: sharpen
For each promising one-liner:
- What's the **twist**?
- What's the **one visual**?
- What **really happens live**?

### Step 3: combine
Merge ideas only if one sentence still explains the result. A pile of features is not a system.

### Step 4: cut to 5, search, red-team, score, keep your best 3.

---

## 9. Originality check

Do this for **every** idea you keep. Spend about 5 to 10 minutes each.

Search with several wordings:
1. Plain description of what it does.
2. Problem + "startup".
3. Problem + "app" or "platform".
4. Mechanism + "fintech".
5. Idea + "hackathon winner", "devpost", "lablab".
6. Idea + "github".
7. What big banks, payment networks and regulators already do about this problem.
8. Idea + "Devin".

For each close match, record: **name, link, what it does, how ours differs**.

| Verdict | Meaning | Action |
|---|---|---|
| Clear | no close match found in these searches | keep |
| Adjacent | similar parts exist, our core differs | keep, state the difference |
| Crowded | many similar products | needs a much stronger twist |
| Exists | someone ships the same core | drop or rethink |

**Never write "nobody has done this."** Write "we found no close match in these searches".

---

## 10. Ambition

Aim high, then protect the core.

Use layers:
| Layer | Meaning | When |
|---|---|---|
| **Core** | the one path that proves the idea, truly working | live by ~12:30 |
| **Power** | the parts that make it a system | ~12:30 to 13:30 |
| **Wow** | the striking visual and live moment | started early, polished by 14:00 |
| **Vision** | what we pitch but don't build | Q&A sheet |

Rules:
- If Core fails, nothing else matters.
- Each Power part must be **removable** without breaking Core.
- The Wow visual is designed from the start, not added at the end.

---

## 11. Buildability

### Timeline (safe version, assumes a 15:30 deadline)
| Time | What |
|---|---|
| 09:15 | ask the organiser questions |
| by 10:15 | idea locked |
| by 10:45 | shared contracts committed; design locked early, before screens |
| ~12:30 | first full working run, then **record a backup video with sound** |
| **14:00** | **hard feature stop** |
| 14:00 to 15:30 | fix, polish, re-record backup, README with FAKE list, submit, rehearse |
| before 15:30 | **submitted** |
| until demos | rehearse the 5 minutes |

### Typical 4-way split
1. AI / agent / backend.
2. UI and design (**one UI owner**; only they change the theme).
3. Shared data formats and integrations.
4. Demo, pitch, Q&A, backup video, testing.

### Before kickoff
- Keys, database and deploy access sorted.
- Testers use a **separate database** from the demo.
- Pick the stack **once**. No rewrites mid-event.

### Complexity warnings
- Parsing arbitrary files or any website → use a few prepared inputs.
- Real banking or payment rails → mock them.
- Training a model → use an existing one or clear rules.
- Waiting minutes on a live job → pre-run it and show it honestly.
- Real-time data from a paid or approval-gated source → replay labelled data.

---

## 12. Demo design

Write the demo **before** accepting the idea.

- **3 to 5 steps** a judge will see.
- First 30 seconds: the room knows who is hurt and why.
- The wow moment arrives **early enough** that a cut-off pitch still shows it.
- Something **visibly changes** because of what the product did.
- Every step has a fallback.
- No live typing of long text, no logins on stage.

Questions:
- What is on screen at the wow moment?
- What is really computed live?
- What happens if the Wi-Fi dies?
- What does the audience say to each other afterwards?

---

## 13. Pitch (5 minutes, confirm whether Q&A is included)

| Part | Rough time |
|---|---|
| Human opening (emotional; involve the audience) | 30 to 40s |
| Problem in one line | 20s |
| **Live demo** | 2 to 2.5 min |
| Why it's different | 30s |
| Who uses it, who pays, how it grows | 40s |
| Close | 15s |

If Q&A is inside the 5 minutes, shorten to about 3.5 minutes of pitch.

Show passion. Rehearse with a timer.

---

## 14. Q&A stress test

Each idea needs a one or two line **honest** answer to:
1. Why doesn't a bank (or existing company) already do this?
2. How is this different from the closest thing you found?
3. Who pays, or who funds it?
4. Is this legal? Which rules touch it? (Say "unverified" if you haven't checked.)
5. Where does the data come from? What about privacy and consent?
6. What if the AI is wrong? Who's accountable?
7. How could a criminal or bad actor abuse it?
8. What about false positives and false negatives?
9. Is it unfair to any group?
10. What is real in this demo?
11. How did you use Devin?
12. How would you add **[obvious missing feature]**? (list the likely ones)
13. What's the first real step to get it into the world?
14. Why you, and why now?

---

## 15. Honesty, safety and finance rules (strict)

- **No personalised investment advice.** Explaining or showing information is different from telling a person what to buy, sell or borrow. Design carefully around this.
- **No invented statistics, quotes, partners, users or testimonials.** Every number has a source link, or it goes.
- **Synthetic data only**, clearly labelled. No real people's financial or personal data.
- **Fictional brands** for mock banks. No look-alike bank logins, websites or messages that could fool someone.
- Nothing that helps carry out a scam, fraud or attack. Scam-defence demos use obviously fake, contained examples.
- No real money moves. No real trades.
- Don't claim regulatory compliance, approval or accuracy we haven't verified.
- Check legal and regulatory claims against **official sources** before saying them on stage.
- Think about bias in anything that scores or decides about people.

---

## 16. Devin

**Open risk:** the event is built around Devin and both event pages say you build "using Devin". Our harness runs on Claude Code. **We don't know if Claude Code is allowed or whether judges expect Devin visibly in the build.**

For every idea, say which level it reaches:
| Level | Meaning |
|---|---|
| 0 | no Devin role |
| 1 | Devin writes some of our code, and we can show it |
| 2 | Devin does a visible, important part of the build |
| 3 | Devin is **inside the product**, doing work users need (for example, changing and testing code on demand) |

- Don't force Devin into a product where it makes no sense. A forced fit looks fake.
- Ask whether a normal AI model call could do the same job. If yes, it isn't really level 3.
- Devin API docs: https://docs.devin.ai/api-reference/overview. **Check access and quota at the event**; don't assume we have them.
- Treat Devin sessions as **possibly slow**. Don't make the demo wait for one. Pre-run results, label them, and treat a live run as a bonus.

---

## 17. Red team: try to kill your own idea

Ask your AI to argue **against** the idea as a strict judge, then answer.

- Is this just a chatbot or a dashboard?
- Would another team here build it?
- Does it already exist? Search once more with new wording.
- Is the problem real, or does it only sound good?
- Does the product really reduce the harm?
- Would the affected person actually use it, at that moment, on that device?
- Who has to cooperate for it to work, and why would they?
- Is the wow moment faked?
- If we remove the AI, what's left? If we remove the twist, what's left?
- What's the most embarrassing judge question?
- What breaks on stage?
- Can we explain it after one hour of building has gone wrong?

For every hit: **fixable** (write the fix) or **fatal** (drop, with one line why).

---

## 18. Scoring

### Step 1: must-haves
Mark M1 to M7: ✅ pass · 🔧 fixable (write the fix) · ❌ clear, unfixable fail.
Any ❌ means out.

### Step 2: strengths
| Tier | Criteria | Weight |
|---|---|---|
| A | S1 Impact, S2 Wow | ×3 each |
| B | S3 Clarity, S4 Hook, S5 Focus, S6 Growth, S7 Q&A, S8 No blockers | ×2 each |
| C | S9 Demo moment, S10 Pitch, S11 Devin, S12 Safety, S13 Split | ×1 each |

**Score = sum of (score × weight) ÷ 23**, giving a result out of 5. Then add +0.1 per bonus.

These weights are **ours**, not the organisers'. If official criteria are announced, **those come first**: re-score.

Also record separately (not in the total):
- **Originality, 1 to 5** (from section 9).
- **Ambition, 1 to 5**.
- **Feasibility, 1 to 5**, for 4 people in this window.
- **Biggest risk**.
- **Go / no-go**.

### Step 3: shortlist bar
Aim for **at least 4/5 on originality, impact and wow**, survives the red team, and passes the bet test. These are targets: if an idea narrowly misses one but is otherwise outstanding, keep it and say why.

### Be a strict scorer
- A 5 should be rare.
- Don't score your own idea higher because it's yours.
- Have a second person or a fresh AI session score the finalists blind.

---

## 19. Idea card template

Copy into your section of `IDEAS.md`:

```markdown
### [ID]. [Name]
- **One sentence:** 
- **Pain point:** [who] ... [harm] ... because [cause]
- **Why now:** 
- **Finance area(s):** 
- **How it works (system parts):** 
- **The twist:** 
- **Force for good / scale:** 
- **Striking visual:** 
- **Demo path (3-5 steps):** 
- **Live demo moment:** 
- **Opening hook (say if illustrative):** 
- **REAL:** 
- **SIMULATED:** 
- **Core path (by ~12:30):** 
- **Power / wow layers:** 
- **Cut list:** 
- **4-way split:** 
- **Access / keys needed:** 
- **Devin level (0-3) and role:** 
- **Both sides? Judge takes part?** 
- **Originality search:** searched ... / closest: [name](link), how we differ / verdict: Clear, Adjacent, Crowded or Exists
- **Sources for any facts or numbers:** 
- **Toughest 3 judge questions + answers:** 
- **Who uses it, who pays, how it grows:** 
- **If the brief is different, it bends to:** 
- **Biggest risk + fix:** 
- **Must-haves:** M1 _ M2 _ M3 _ M4 _ M5 _ M6 _ M7 _
- **Strengths:** S1 _ S2 _ | S3 _ S4 _ S5 _ S6 _ S7 _ S8 _ | S9 _ S10 _ S11 _ S12 _ S13 _
- **Score:** _ /5 (+bonus _) · Originality _ · Ambition _ · Feasibility _ · Go/No-go
- **Would we bet on it beating every team in the room?** yes / no, because ...
```

---

## 20. Merging the team's ideas

1. Everyone pushes their best 3.
2. `git pull`. Now read all sections, plus the earlier shortlist in `.hackathon/IDEAS.md` (scored with different, assumed weights, so **re-score** any of those we keep).
3. Group duplicates. Two people reaching the same idea may also mean **other teams will too**.
4. Look for strong combinations (one sentence must still work).
5. Re-score the top 6 using this file.
6. Red-team the top 4 again.
7. Fill in the **Team top 3** table in `IDEAS.md`: different finance areas, one recommended. One person edits that table.
8. **Abhi makes the final choice** after the briefing.
9. Then run `/hackathon:kickoff` **once, on one machine**, with the chosen idea.

---

## 21. Final checklist per idea

- [ ] Ambitious: a system, not a wrapper
- [ ] Original: searched, links recorded
- [ ] One-line pain point a stranger understands
- [ ] Force for good that the product really delivers
- [ ] Clearly fintech
- [ ] Core path works live by ~12:30; features stop 14:00
- [ ] REAL vs SIMULATED listed
- [ ] One striking visual
- [ ] Demo moment written step by step
- [ ] One sentence covers every feature
- [ ] Honest answers to the Q&A questions
- [ ] No blocker we can't mock
- [ ] Devin level stated
- [ ] Splits 4 ways
- [ ] Survived the red team
- [ ] Passes the bet test
