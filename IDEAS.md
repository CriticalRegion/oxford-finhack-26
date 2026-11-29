# Team ideas

**Read [`IDEA_CRITERIA.md`](IDEA_CRITERIA.md) first.**

- Edit **only your own section**.
- Generate your own ideas **before** reading anyone else's.
- Use the idea card in section 19 of the criteria.
- Push: `git add IDEAS.md && git commit -m "ideas: <name>" && git pull --rebase && git push`
- This file is separate from `.hackathon/IDEAS.md`, which the harness writes to.

---

## Abhi (A1, A2, A3…)

Status (04:25): **Recommended master project: [`MAIN_IDEA_2.md`](MAIN_IDEA_2.md) — FRONTLINE** (combines A38 Frontline, A39 Last Orders, MAIN_IDEA_1 Antibody, A36 Recourse). `MAIN_IDEA_1.md` (Antibody) is the fallback.

Status (10:17): **Abhi chose [`MAIN_IDEA_3.md`](MAIN_IDEA_3.md)**, Frontline as one collapse across a council area (builds on MAIN_IDEA_2; core stays Om's spec).

### A1. Blackout: money that keeps working when everything goes dark ⭐ lead
- **One sentence:** Phones pay each other with no signal at all, safely, and everything settles with the bank when the network returns.
- **Pain point:** When power or the internet fails, card payments and ATMs stop and people can't buy food or essentials.
- **Why now / evidence:**
  - 28 Apr 2025 Iberian blackout: shops went cash-only as card payments and ATMs failed; power returned after about 10 hours. Sources: [WSWS](https://www.wsws.org/en/articles/2025/04/29/dwpq-a29.html), [NCR Atleos](https://www.ncratleos.com/insights/cash-in-crisis), [Banco de España report](https://www.bde.es/f/webbe/GAP/Secciones/Publicaciones/InformesBoletinesRevistas/RevistaEstabilidadFinanciera/25/3_FSR49_Apagon.pdf).
  - A Federal Reserve paper says there is no end-to-end offline digital payment system in production: [Fed paper](https://www.federalreserve.gov/econres/feds/files/2025105pap.pdf).
  - The digital euro plans offline payments: [FAQ](https://arxiv.org/pdf/2601.18644).
- **Finance area:** payments, digital banking.
- **System parts:**
  1. Offline phone wallet: a PWA cached for offline use; payments are signed and hash-chained; transfer by QR code, and by sound only if it works in a noisy room.
  2. Double-spend defence: spending limits while offline, history shared when phones meet, full check on reconnect.
  3. Shop / aid-agency side.
  4. Bank settlement + fraud engine that rebuilds the offline economy.
  5. Control-room screen, plus a national simulation (see A2).
- **Twist:** the audience is the demo: a real offline economy built live by the room.
- **Demo path:**
  1. The room scans a QR code and gets a wallet with demo credit.
  2. "Airplane mode on."
  3. For 60 seconds, the room pays each other offline; one of us secretly double-spends.
  4. "Wi-Fi on": the big screen fills with the room's payment network and the double-spender lights up red, caught.
  5. Zoom out to a million simulated households in a national blackout.
- **REAL:** cryptographic signing, offline wallets on real phones, settlement, double-spend detection.
- **SIMULATED:** demo money, the bank, the national blackout (labelled).
- **Core path:** two phones pay offline, then settle on reconnect.
- **4-way split:** offline wallet · settlement + fraud engine · control room + simulation · demo/pitch + audience onboarding.
- **Devin level:** 1-2 (helps build; not the product). **Weakness if Devin must be in the product.**
- **Both sides / judge takes part:** yes / the entire room.
- **Originality: CORRECTED (01:00). Largely EXISTS.** India's [UPI Lite X](https://www.npci.org.in/what-we-do/upi-lite/upi-lite-x/faqs) (NPCI, launched 2023) already does phone-to-phone offline payments over NFC (Rs 500 per payment, Rs 2,000 wallet). Our only differences: works on iPhone (QR/sound), the UK setting, the settlement/double-spend screen and the audience demo. Verdict: **Exists**. Keep only as a fallback, or for its audience demo idea.
- **Toughest questions:**
  - Security without secure hardware? Spending limits + detection make it risk-limited, not risk-free; production would use secure elements.
  - Why not just cash? ATMs failed too, and cash use is shrinking.
  - Who pays? Banks, payment schemes, aid agencies, central banks.
- **Biggest risks:**
  - Dozens of phones / iPhone camera permissions / venue Wi-Fi for loading.
  - It only matters during outages (Abhi's concern: limited everyday use).
  - Echoes Roll Call's crisis theme.
- **Est. score:** high on wow, impact and originality; weak on Devin. Not formally scored yet.

### A2. Mirror: a wind tunnel for financial help (banked, "half decent")
- **One sentence:** A living copy of a city's money: a million simulated households where Devin builds and tests financial help before it touches real people.
- **Demo:**
  1. A judge triggers a shock (rate rise, energy spike, outage, scam wave), and streets go red.
  2. The judge types a fix in plain English.
  3. Devin writes it as code, it's deployed to every household, and the counter shows households kept out of arrears.
- **Devin level:** 3. **Originality:** research only (digital economic twins, agent-based models); no live product found where AI builds the interventions.
- **Risks:** "how realistic are your households?" (be honest: illustrative); Devin speed (pre-run 3 fixes).
- **Fits inside A1** as its national simulation.

### A3. Bank Zero: the bank for the rejected (banked, "half decent")
- **One sentence:** A whole bank, built in a day, for people banks turn away (no fixed address, no ID, recently released from prison). Every department is an AI agent, and Devin is its engineering team.
- **Demo:** a control room shows every department working live, and a judge's feature request is shipped by Devin before the pitch ends.
- **Originality risk:** several AI-bank hackathon projects exist (mostly banks *for AI agents*), e.g. [RSoft Agentic Bank](https://lablab.ai/ai-hackathons/openclaw-surge-hackathon/rsoft-latam/rsoft-clawbank), which won a previous hackathon. Could feel like a pile of features.

### A38. Frontline: the city's financial emergency service that reaches families before they fall (04:18; Abhi: "I quite like this") ⭐
- **One sentence:** With consent, councils, energy suppliers, housing associations and banks spot households sliding into money crisis weeks early; an AI caseworker calls each family in their own language and fixes it on the call (entitled support, social tariffs, Breathing Space, arrears pauses, a human adviser when needed), while responders watch a live command centre.
- **Problem (sourced):** 8m+ UK adults need debt advice and 12m+ live on the edge ([MaPS](https://maps.org.uk/en/media-centre/press-releases/2024/eight-million-people-need-debt-advice)); only 24% in problem debt have heard of Breathing Space ([Citizens Advice](https://www.citizensadvice.org.uk/about-us/media-centre/press-releases/citizens-advice-issues-stark-warning-as-2-670-people-seek-debt-help-every/)); 91% of those eligible miss broadband social tariffs, £800m+ unclaimed ([Citizens Advice](https://www.citizensadvice.org.uk/about-us/about-us1/media/press-releases/citizens-advice-responds-to-ofcoms-latest-figures-on-take-up-of-social-tariffs)).
- **Steps:** early-warning signals (missed rent/council tax/energy, balance collapse); multilingual AI caseworker calls; fixes on the call; responder command centre with human alerts for anyone at risk; Devin builds each council/supplier/bank integration and local benefit rules.
- **UI:** a 3D city at night; homes sliding into crisis pulse red; beams go out as calls are made; homes turn green; counter of £ unlocked, evictions prevented, families reached.
- **Live moment:** phones in the room ring; judges hear an AI caseworker in their own language fix their (fictional) missed council tax; their homes turn green.
- **Gate (original combination):** pieces exist (AI collections calls, eligibility tools); this combination for money crises not found.
- **Risks:** deliberately echoes Roll Call (proven formula); households are synthetic (calls, rules, actions real); calls must be verifiable via the council/bank app so they don't look like scams.

### A39. Last Orders: rescuing small businesses before they die (04:22)
- **One sentence:** Spots a small business's cash cliff weeks ahead, builds the rescue plan, and AI negotiators call every creditor in parallel (HMRC Time to Pay, landlord rent deferral, supplier terms, a bank bridge loan) while chasing the money the business is owed.
- **Problem (sourced):** ~14,000 UK businesses close each year because of late payments, 38 a day ([OSBC](https://www.smallbusinesscommissioner.gov.uk/?p=2328)); HMRC prefers recovering tax over a sensible period to forcing insolvency ([PKF](https://www.pkf-l.com/?p=24623)); owners feel intimidated and delay until it's urgent ([Caithness Business](https://caithness-business.co.uk/article/31288)).
- **Creditor side:** HMRC, landlords and suppliers get a clear, verified case they can accept quickly because it recovers more than a collapse would.
- **Devin:** builds each accounting system and lender integration.
- **UI:** a high street at night; shopfronts flicker as cash runs out; negotiation calls go out as beams; each agreement relights a shop; counters for jobs saved and debts rescheduled.
- **Live moment:** a café's payroll fails in 9 days; phones in the room ring as HMRC, landlord and supplier; judges hear the AI negotiate with all three at once; the café relights.
- **Gate (original combination):** done by hand today by insolvency firms and accountants; no AI system negotiating with all creditors in parallel found.

### A36. Recourse: money that can't be stolen from you (04:04)
- **One sentence:** A new kind of bank transfer: instant for honest people, but recoverable for fraud within a short window, even after the money has hopped across several accounts.
- **How:** risky payments (new payee, unusual amount) travel as a guaranteed but locked credit the receiver can't move on until the window closes; a fraud report snaps it back along its exact path; a shared guarantee fund protects honest receivers; AI decides disputes in minutes; Devin connects each bank.
- **Demo:** a judge "gets scammed" and sends £500; it hops across three banks towards cash-out; the judge taps "That was a scam" and the money flies back along its path live.
- **Closest (from memory):** UK banks may now delay suspicious payments; card chargebacks. Not a built-in property of bank transfers.

### A37. Terra: turning the world's "invisible" land into wealth people can borrow against (04:04)
- **One sentence:** AI maps every plot from satellite imagery, neighbours and elders confirm boundaries by phone, each plot gets a tamper-proof digital title with history, and lenders can lend against proven land; Devin adapts it to each country's land law and registry.
- **Problem:** "dead capital": billions live on land they can't prove they own (estimates in the trillions, from memory).
- **Demo:** a real satellite image of a village; AI traces hundreds of plots in seconds; "owners" in the room confirm boundaries on their phones; titles appear and loan offers light up over each field.
- **Originality: CORRECTED (04:15). Largely EXISTS.** [Terrafy](https://www.wearetech.africa/en/fils-uk/solutions/terrafy-digitizes-kenyan-farmland-to-unlock-credit-and-insurance) (Kenya, 2026) gives each parcel a digital passport with verified ownership for lenders; community smartphone land-mapping ledgers exist ([MIT Solve](https://solve.mit.edu/solutions/70609)); satellite farm-credit firms exist (SatSure, Dvara).

### A33-A35. "The room goes silent" batch (03:52). Originality from memory, not searched.
- **A33 Cassandra:** predicts UK company and financial-firm collapses months ahead from public data (accounts, filing behaviour, charges, Gazette, payment practices, regulator notices, complaints, hiring, app reviews), proves its lead time by replaying a decade of real collapses (e.g. Carillion: ~30,000 businesses owed ~£1bn), then protects the people with money inside (suppliers, deposit-holders' chargeback deadlines, staff wage/pension rights, fintech customers). Devin turns each new warning sign into a backtested detector. UI: the UK corporate network with a time slider replaying collapses. Closest: Company Watch, Red Flag Alert (B2B scoring). Lead time not yet verified.
- **A34 Warden:** an independent AI watchdog over every FCA-regulated firm's public behaviour (websites, terms, fees, ads, app reviews, complaint figures, ombudsman decisions), checks Consumer Duty-type outcomes, spots harm spreading across firms, builds the case, gives the public a live "how it treats people" record; Devin turns each new rule into checks across all firms within hours. UI: a constellation of firms with harm rippling like weather. Risk: never accuse real firms without proof (show "signals", not verdicts).
- **A35 Last Audit:** a months-long audit done in five minutes live: reads a full ledger (1M transactions) + published accounts, reconciles cash, tests every journal entry, three-way matches invoices, checks revenue timing, finds hidden related parties via Companies House/director networks, runs statistical fraud tests, writes the audit opinion; Devin builds the ledger connection and company-specific tests. UI: a river of a million transactions; suspicious ones cluster until the fraud's shape appears. Closest: MindBridge and big-firm audit analytics (assistive, not autonomous).

### A30-A32. "Deep expertise" batch (03:48; Abhi: not jaw-dropping enough)
- **A30 Manifest:** trade finance verified by the ships themselves. Reads trade documents (invoices, bills of lading, letters of credit), checks the real ship via live public ship-tracking data, catches double-financing and phantom cargo, funds verified in-transit trade in minutes; Devin connects shipping lines, ports and banks. Problem: global trade finance gap $2.5tn in 2025 ([ADB](https://www.adb.org/subjects/financial-inclusion-and-microfinance)). UI: a dark 3D ocean with every real ship moving live; financed cargo glows gold; fraud splits into a red ghost. Note: big industry digitisation attempts have failed (e.g. TradeLens, Contour, from memory).
- **A31 Corridor:** reconnecting countries cut off by bank "de-risking". An AI compliance officer inside each small bank/money-transfer firm produces live, signed evidence of compliance quality so big correspondent banks can keep them connected; stops dirty money at source; Devin connects each core banking system. Evidence: [World Bank](https://worldbank.org/en/topic/financialsector/brief/de-risking-in-the-financial-sector); correspondent relationships in Latin America fell 30% since 2012 ([BIS/CPMI](https://www.bis.org/cpmi/paysysinfo/corr_bank_data/corr_bank_data_commentary_1905.htm)). UI: severed money corridors relighting on a world map.
- **A32 Blindspot:** banks jointly find mule networks with privacy-preserving computation without sharing customer data; Devin builds each bank's connection. Demo: four laptops as four banks; a mule ring appears across all four. Originality: BIS Project Aurora explored this (from memory).

### A29. Aegis: the AI that runs and defends your entire financial life (03:42; Abhi: "good, I like combining stuff")
- **One sentence:** One AI that watches every company your money touches (Antibody), enforces every contract you have as code (Promise), sees the physical world through your camera (Lens), verifies everyone who contacts you (signed calls/texts/letters/QR), bargains together with millions of other users (Union), and acts for you: speaks on the phone in your language, files claims, moves money.
- **UI:** one living home screen: you at the centre of your financial universe, every threat being handled, a "money protected this year" number rising.
- **Demo:** a judge's day in 5 minutes, all live: scam call blocked, failing shop flagged, overcharge refunded, group deal won, fake QR caught.
- **Originality:** the combination; each part has relatives (see A6, A13, A25, A27 and MAIN_IDEA_1).

### A27. Lens: point your phone at anything and see the money behind it (03:35; recommended of this pair)
- **One sentence:** An augmented-reality X-ray for the physical world's money: hold up your camera and the truth floats over QR codes, shopfronts, finance adverts, letters, charity buckets and "for sale" boards.
- **What it sees:** scam QR stickers (Which?: QR subscription traps are among the most reported complaints to its scam tool, [Which?](https://www.which.co.uk/news/article/qr-codes-are-still-being-hijacked-to-set-subscription-traps-and-scams-alyxt1h5FrBD)); the real company behind a shop and whether it's failing (Antibody engine); a finance advert's true total cost and whether the lender is FCA-authorised (Promise engine); whether a letter/bill is real and right; whether a charity is on the Charity Commission register; who owns a property and its future flood risk (High Water engine). Devin builds new lenses on demand.
- **Demo:** judges point their own phones at planted objects: a fake QR poster turns red ("payment page registered 3 days ago"), a car-finance advert shows its true cost, a charity bucket label turns green.
- **Why big:** everyday use for everyone; a visual unlike any finance demo; the front end for every engine designed tonight.
- **Originality: CORRECTED (04:15). Largely EXISTS.** Google Lens scam detection checks fake QR codes, letters, signs and documents from the camera ([report](https://voice.lapaas.com/?p=13435)); several apps let you point the camera at letters, products and QR codes for a scam verdict. Only the company-health / true-cost / flood-risk overlays would be new.

### A28. Before (full lifecycle): money that arrives before, during and after a disaster, anywhere on Earth (updated 03:36)
- **One sentence:** A financial lifeline for a whole disaster: cash lands *before* it hits (from real forecasts), keeps flowing *during* it, and pays out recovery *after* it, without a claim form. Headline and opening demo moment stay "money arrives before the disaster" (the original part).
- **Before (days out):** watches the planet's real flood/drought/food-price forecasts (open satellite/weather data); when a trigger is crossed, maps the villages and households in the path and releases pre-funded donor/insurer money to their phones (parametric insurance for the world's poorest), so they can move livestock, stock up and evacuate.
- **During (hours):** emergency payments that keep working when phone networks and banks are down; voice calls in their language with instructions (Roll Call skills); a live map of who's been reached.
- **After (weeks):** satellite images confirm damage house by house, triggering recovery grants and insurance payouts with no claim form; family abroad can send money straight in; fraud checks stop duplicate claims.
- **Both sides:** recipients' phones + a donor/insurer/government/NGO command centre.
- **Devin:** adds new countries' payment systems (e.g. mobile-money sandboxes such as M-Pesa's) and new forecast/damage models on request.
- **Demo:** a 3D Earth with today's real forecasts; judges fund the pool live (card test mode); a timeline you scrub Before → During → After: money arcs into thousands of phones 3 days before the water arrives, keeps flowing during the outage, then recovery payouts fire as satellite damage maps appear.
- **Originality (from memory, not searched):** anticipatory cash exists inside GiveDirectly and WFP programmes in specific countries, and "after" is what aid agencies already do. New part: open, live, planet-wide infrastructure covering the whole timeline, led by the "before" trigger.
- **Risk:** "after" alone is crowded; keep "before" as the headline.

### A25. Promise: every promise a financial company makes you, running as live code (03:32; Abhi: "cool but boring")
- **One sentence:** Devin compiles every agreement you have (loans, cards, BNPL, mortgage, insurance, phone, tenancy, energy) into tested code (only accepted when it reproduces the contract's own legally required figures), adds UK consumer law as code, runs your real bank feed through it continuously, and enforces every broken promise (chargeback, Section 75, complaint citing real ombudsman decisions, a voice agent calling the firm).
- **Firm side:** lenders run it over their loan book for Consumer Duty evidence.
- **UI:** a living circuit board of contracts; money flows through clauses; a broken promise sparks red and an enforcement agent races to it.
- **Evidence:** the "enforcement gap" ([Oxford law blog](https://blogs.law.ox.ac.uk/business-law-blog/blog/2018/03/smart-consumer-contracts-end-civil-procedure)).
- **Originality:** only academic work on smart consumer contracts found; no product compiling consumers' agreements to code and enforcing them. Effectively Antibody's bigger sibling.

### A26. High Water: protecting people's biggest asset as climate risk hits mortgages and insurance (03:32)
- **One sentence:** A live 3D twin of England's homes (real flood/heat/EPC data, Environment Agency live river levels and warnings) with a time slider to 2050 showing each home's insurance and mortgage future, a money plan (resilience grants, Flood Re, mortgage timing, green mortgages), and agents that act for every affected household the moment a flood warning fires (evidence, pre-filed claims, payment holidays, emergency payments). Lender/insurer side sees live exposure.
- **Evidence:** homes at flood risk in England could rise 27% to 8 million by 2050 (Aviva, via [Cotality](https://www.cotality.com/uk/insights/articles/why-uk-landlords-and-homeowners-are-lagging-behind-lenders-on-climate-risk)); "climate mortgage prisoners" ([UKSIF/Public First](https://uksif.org/flooding-the-market-the-climate-mortgage-trap/)).
- **Originality:** postcode future-flood calculators exist (WeCovr); lenders buy climate data; nothing found joining live flood data, a personal money plan and automatic claims at the moment of a warning. Live-feed details not re-checked.

### A20-A24. "Acts in the real world, live, at scale" batch (03:22). Bar set by Abhi: big problem; looks like a real company spent a year on it; visibly does real things live at scale. Originality NOT web-checked (from memory).
- **A20 Antibody Live** (upgrade of MAIN_IDEA_1): watches real Gazette/Companies House feeds on stage; when a company users paid starts failing it files every affected customer's claim at once (chargebacks, Section 75, administrator claims) to test inboxes, and an AI voice agent phones the "bank" (a teammate). Surfaces: consumer bloodstream app, issuer console, public distress feed. Moment: Made.com replay, 30,000 claims fire in 40 seconds.
- **A21 First Response ("Roll Call for banks")** ⭐ recommended: when a bank is hit by a breach, fraud wave or outage, AI voice agents call every affected customer at once in their language, verify it's really the bank in a way scammers can't fake, freeze/reissue cards, flag vulnerable customers for a human. The room's phones ring live. Surfaces: crisis command centre (map + live transcripts), customer app, bank integrations built by Devin. Reuses Build Circuit's winning skills as a B2B finance product. Closest: mass-alert SMS tools.
- **A22 Settle:** someone in debt speaks once; Settle phones all their creditors in parallel, explains the situation, triggers Breathing Space, negotiates affordable plans; 9 live calls on stage while total debt shrinks. Lender console where creditors' agents negotiate with Settle's agents (agent-to-agent debt network). Closest: Kikoff, Cambio (US, one at a time).
- **A23 Heirloom Live:** after a death, agents rebuild the financial map, call bereavement lines live, send notification letters (test inboxes), claim pensions/policies, cancel subscriptions. Surfaces: family constellation app, executor dashboard, solicitor/bank portal. Moment: within 5 minutes, 23 institutions notified, hidden pensions found.
- **A24 Swarm:** when a firm wrongs thousands of people (overcharging, mis-selling, data leak), identifies every affected user from connected accounts, builds evidence and files thousands of personalised claims in seconds, follows up and escalates to the ombudsman. Surfaces: map of claims flowing out and money returning; firm-side settlement console. Closest: claims management firms (slow, manual, take ~a third).

### A15-A19. Batch of 5 (03:14; Abhi: "not remotely ambitious"). Originality NOT web-checked; "closest" notes are from memory.
- **A15 Heirloom:** when someone dies, rebuilds their whole financial map (statements, email receipts, public records), notifies every institution, stops charges, claims pensions/policies, calculates tax, splits the estate, blocks bereavement scams; Devin codes each institution's bereavement process. UI: their financial life as a constellation; stars dim as closed, turn gold when money is recovered. Closest: Settld, Life Ledger, Tell Us Once (notify only).
- **A16 Kinship:** managing money for someone who can't (e.g. dementia): logged shared access for family, plain-English spending rules, scam shield, missed-benefit claims, audit trail for power-of-attorney duties; Devin builds each bank's carer-access connection. UI: her calm big-button screen + your control room with green/amber/red payments. Closest: single-bank carer cards.
- **A17 Crossroads:** second opinion at the moment of a big money decision (mortgage, car finance, pension transfer, BNPL): reads the actual offer, runs thousands of futures on real rate history, compares the market, flags hidden costs and mis-selling. UI: a fan of glowing future paths with a "what if rates rise?" slider. Closest: comparison sites.
- **A18 Peerless:** finance director for tiny businesses, benchmarked against millions of real public company accounts: peer comparison, cash forecasts, bad-payer warnings from payment records, funding finder; Devin connects any accounting software. UI: your business as one star among 100,000 real lookalikes. Closest: SME analytics tools.
- **A19 Proof:** prove facts about your money ("earns over £30k", "never missed rent") with cryptographic proofs instead of handing over full bank statements; Devin builds verifiers per landlord platform/lender. UI: a wallet of credential cards; the other side sees only a verified tick. Closest: renter passports, crypto proof tools.

### A13. Recompute+: your loan contract turned into code that checks every penny (03:06; runner-up to MAIN_IDEA_1)
- **One sentence:** Devin turns your credit agreement into tested code that must reproduce the contract's own legally required totals to the penny, replays every statement against it, and wins back any overcharge using real ombudsman decisions.
- **Steps:** upload agreement + statements; Devin writes the model (tests = the agreement's own figures); replay each month with Bank of England base-rate history; each discrepancy linked to a clause; complaint drafted from best-matching real Ombudsman decisions; lender side runs it across a loan book for Consumer Duty.
- **Demo:** contract left, code middle, test bar goes green, timeline with one red month.
- **Closest:** Loan Shark AI and similar flag clauses only; [Axiom](https://devpost.com/software/axiom-ai-covenant-logic-complier) compiles business-loan covenants.
- **Risks:** most loans have no error ("so what?"); reads as one feature. FCA motor-finance scheme [partly suspended](https://www.fca.org.uk/news/statements/motor-finance-scheme-partially-suspended) until a Feb 2027 hearing. Best used as Antibody's flagship detector.
- **Critic score:** 30/40.

### A14. Fallout: when a company starts failing, see everyone whose money is caught in it (03:06; runner-up)
- **One sentence:** Name a failing UK company and a shockwave spreads across a map to every exposed supplier and customer, each with a rescue plan (Domino + Foldwatch).
- **Data:** Gazette, Companies House charges/officers, Contracts Finder, users' own invoices and statements.
- **Demo:** replay of a real construction collapse.
- **Originality:** weakest of the three: Creditsafe, Red Flag Alert, and the government's own [corporate distress guidance](https://gov.uk/government/publications/corporate-financial-distress/central-government-guidance-on-corporate-financial-distress-html).
- **Critic score:** 29/40.

### A11. Domino: see which small businesses go down when a big company collapses (02:29; "good as part of a larger project")
- **One sentence:** A map of who depends on whom, built from real public records, that warns small businesses before a big customer's collapse takes them down.
- **Real data:** Companies House, government contracts, payment-practice reports, official insolvency notices (The Gazette).
- **Problem (sourced):** Carillion's collapse left ~30,000 businesses owed ~£1bn ([MoneyWeek](https://moneyweek.com/481333/carillion-crash-hits-suppliers)); 26% of UK companies were hit by a customer/supplier/debtor insolvency in six months ([R3](https://www.r3.org.uk/press-policy-and-research/news/more/29093/store/519643/page/1/)).
- **Demo:** a 3D map of UK companies; a judge clicks a real big company and the domino chain of real small suppliers that would fall lights up.
- **Originality:** adjacent. [Constructionline](https://www.constructionline.co.uk/?p=42323) has a contagion risk report for construction members only; Bloomberg/FactSet do this for investors. Nothing found open to every small business.

### A12. Precedent: win your money back using real ombudsman decisions (02:29; "good as part of a larger project")
- **One sentence:** Describe your problem with a bank or lender; Precedent finds thousands of similar real Financial Ombudsman decisions, shows how often people like you won, drafts your complaint citing them, and ranks banks by how often they lose.
- **Demo:** a judge describes a problem; a "galaxy" of real decisions lights up around it with the win rate; a ready-to-send complaint appears.
- **Unchecked:** how many decisions are published and how easily they can be downloaded; whether a complaint tool already uses the full database (Resolver exists).

### A10. Twin: a living copy of the UK's financial system (02:18; banked "just in case")
- **One sentence:** Millions of simulated households, businesses and banks; shocks (rate rise, outage, scam wave, bank run) spread through them, and Devin writes proposed policies or products as code and tests them on the whole country first.
- **Who it's for:** regulators, banks, charities.
- **Key flaw (Abhi):** its output IS the simulation, so its value depends on how realistic the simulated data is; it helps people only indirectly, and nobody in the room gets anything themselves.
- **Originality:** research versions only (digital economic twins, agent-based models).

### A9. Genesis: Devin builds a working financial system for any community, live (02:15; Abhi: "pretty good")
- **One sentence:** A community describes what it needs, and Devin and our agents build its own complete financial system (wallets, payments, lending by vouching, savings groups, group buying, fraud defence), which the community then uses.
- **Combines:** A8 Lifeboat + A7 Commonwealth + A3 Bank Zero, built to order.
- **Example communities:** a refugee camp, a collapsed economy, a village with no bank, a city co-operative.
- **Demo:**
  1. The audience picks a community (e.g. "a refugee camp of 50,000 with no bank and no ID").
  2. On screen, the system assembles itself piece by piece as Devin builds it.
  3. The room moves in as residents and uses it on their phones: aid arrives, people trade, someone gets a first loan through vouching.
- **Devin level:** 3 (Devin builds the product live).
- **Originality: weaker.** AI-built neobanks exist (e.g. Dakota's ["neobank in 9 hours"](https://dakota.xyz/blog/we-built-a-neobank-in-9-hours) challenge, [iBuild](https://financialit.net/news/artificial-intelligence/ibusiness-launches-ibuildtm-vibe-coding-financial-institutions-ai)). Our twist: whole community systems built to order and used live by the room.
- **Risks:** a live build can fail on stage, so pre-built fallbacks are needed; Devin speed.

### A8. Lifeboat: a full financial system launched into a country whose own system has collapsed (01:12)
- **One sentence:** When a country's banks collapse, freeze or are cut off, Lifeboat launches a complete working financial system in hours, adapted by Devin to that country's rules.
- **Hook (sourced):** Lebanon froze savings from 2019; in 2022 depositors held up banks to get their own money, e.g. a woman took $13,000 of her savings for her sister's cancer treatment ([The National](https://www.thenationalnews.com/mena/lebanon/2022/09/14/lebanon-depositors-hold-up-bank-and-take-hostages-to-withdraw-savings)); five banks held up in one day ([Reuters via Investing.com](https://m.investing.com/news/economy/bank-holdups-snowball-in-lebanon-as-depositors-demand-their-own-money-2893879?ampMode=1)).
- **Layers:**
  1. Stable-value wallets.
  2. Payments that keep working, even offline.
  3. Identity by vouching for people without papers.
  4. Same-day aid into wallets.
  5. Remittances straight from family abroad.
  6. AI agents watching for theft, corruption and scams.
  7. **Devin adapts the system to each country's rules and language live.**
  8. A national control room simulating the whole country.
- **Demo:**
  1. The room becomes a country; banks collapse and every balance freezes; the map goes dark.
  2. "Launch Lifeboat": wallets revive and the map lights up region by region.
  3. Aid and remittances land on phones.
  4. A judge names a country and Devin adapts the system live.
  5. A corrupt official tries to siphon aid and is caught.
- **Originality:** parts exist (HesabPay reached 1M+ people in Afghanistan in 2025, Ukraine's Diia, Coala Pay); no complete system launchable into any country and rewritten by AI was found (one search). Verdict: **Adjacent**.
- **Risks:** echoes Roll Call's crisis-rescue theme; label the country as simulated; stablecoin aid wallets already exist.

### A7. Commonwealth: a complete financial system owned by the people who use it (01:09)
- **One sentence:** Big institutions have their own banks, buying power, debt-clearing, fraud teams and engineers. Commonwealth gives all of them to ordinary people at once, run by their AI agents and built by Devin.
- **Six layers on one shared ledger:**
  1. **Money:** members pay each other instantly and free, even with no signal.
  2. **Bank:** anyone can join (no ID, address or credit score); credit comes from members vouching for each other.
  3. **Buying power:** agents bargain together on bills (A4).
  4. **Debt clearing:** loops of debt between members cancel with £0 moved (A5).
  5. **Fraud team:** a scam on one member immunises every agent; quotes compared to spot unfair pricing.
  6. **Engineers:** members vote for a feature, and Devin builds it into the system live (Devin level 3).
- **Demo:**
  1. The room joins by QR code; a financial system is born on screen.
  2. Payments flow; someone with no credit history gets a loan because the room vouches for them (a web of trust lights up).
  3. The room swarms into one shape and wins a live negotiation; debt loops vanish.
  4. A scam hits one phone, and every phone flashes "protected".
  5. The room votes for a feature, and Devin ships it to every phone.
  6. Zoom out to a simulated 1M Oxford residents joining.
- **Split:** ledger + wallets · agents · maths (loops, trust web) · visuals + room demo. Cut layers 5-6 first if behind.
- **Risks:** six layers in a 5-minute pitch (line: "everything banks have, given to everyone"); originality is in the combination; dozens of live phones.
- **Originality:** dedicated search not done yet.

### A6. Commons: give ordinary people the financial power of a corporation ⭐ current best (01:05)
- **One sentence:** Everyone's AI agents act together, so ordinary people and small businesses get what big companies have: better prices, debts cancelled against each other, and shared fraud intelligence.
- **What it does** (every part serves "act together"):
  1. **Bargain as one:** members on the same deal demand a better price together (from A4 Union).
  2. **Cancel debts in loops:** A owes B, B owes C, C owes A, so all three cancel with £0 moved (from A5 Loop; Slovenia's proven method).
  3. **Immunise each other:** a scam hits one member, and every agent is protected in seconds.
  4. **New powers on demand:** members vote (e.g. "fight overdraft fees"), and **Devin builds the ability and pushes it to every agent live** (Devin level 3).
- **Demo:**
  1. The room scans a QR code; each phone gets an agent with sample bills and invoices and shows up as a light on the big screen.
  2. "Act together": the lights flow together like starlings into one shape and the combined buying power appears.
  3. The group's agent negotiates live with a supplier's AI agent and wins.
  4. Debt loops between people in the room vanish: "£X cleared, £0 moved".
  5. A fake scam hits one phone, and every phone flashes "protected".
  6. The room votes for a new power, and Devin ships it before the pitch ends.
- **Problem (sourced):** UK businesses are owed ~£26bn in late payments; ~38 close a day as a result ([OSBC](https://www.smallbusinesscommissioner.gov.uk/?p=64916)); £576.4m APP scam losses in 2025 ([UK Finance via FinTech Futures](https://www.fintechfutures.com/financial-crime-fraud-prevention/uk-payment-fraud-losses-topped-1-28bn-in-2025-new-uk-finance-report-finds)).
- **Originality:** parts have relatives (Pine AI, Cycles Protocol, scam-signal sharing); no product combining them found yet. **Dedicated search not done yet.**
- **Both sides:** members + suppliers/businesses. **Judge takes part:** the whole room.
- **Viable:** members pay a small cut of savings (like collective-switching schemes).
- **Risks:** "pile of features" (answer: every part serves "act together"); suppliers are simulated.

### A4. The Union: everyone's AI money agents act as one giant customer (banked)
- **One sentence:** Your AI agent manages your bills, and it teams up with everyone else's, so a million customers negotiate, switch and fight unfair charges together.
- **What it does:**
  - Watches your bills; switches or negotiates when a better deal exists.
  - Joins every agent with the same provider to demand a better price as a group.
  - When one member is targeted by a scam, every agent becomes immune.
  - Members vote for a new campaign (e.g. "fight overdraft fees"), and **Devin builds that skill and pushes it to every agent** (Devin level 3).
- **Demo:** the room's agents join live and the combined buying power grows on screen; they win a group deal from a supplier's (simulated) AI agent; a fake scam hits one phone and every phone lights up "protected".
- **Originality:** one-person bill negotiation is crowded ([Pine AI](https://www.19pine.ai/blog/ai-agents-changing-consumer-advocacy), Rocket Money). Consumer Reports has floated a ["union of agents"](https://innovation.consumerreports.org/agents-talking-to-agents-a2a-reshaping-the-marketplace-and-your-power), but we found no product. Verdict: **Adjacent**.
- **Risks:** suppliers must be simulated; "why would a supplier deal with you?" (answer: thousands of customers moving together, like group-switching schemes); demo less physical than A1.

### A5. Loop: wipe out small-business debt without any money moving (banked; "not ambitious enough")
- **One sentence:** Businesses' AI agents read their invoices, find loops of debt (A owes B, B owes C, C owes A) and cancel them instantly, then chase big late payers as a group.
- **Problem:** UK businesses are owed ~£26bn in late payments at any time; ~14,000 close each year because of it (38 a day). [DBT/OSBC research](https://www.smallbusinesscommissioner.gov.uk/?p=64916).
- **Demo:** a giant map of businesses with red debt arrows; press "Clear"; loops light up and vanish, "£X cleared, £0 moved"; businesses about to fail turn green. The room plays businesses on their phones.
- **Group pressure:** uses payment-practice records large companies must publish by law.
- **Proven method:** Slovenia has run national multilateral set-off for decades.
- **Originality: Adjacent to an existing product,** [Cycles Protocol](https://arxiv.org/abs/2507.22309), a startup doing this kind of debt clearing. Our additions: automatic joining from accounting software, group pressure on big late payers, UK SME focus.
- **Devin level:** 2 (builds accounting-software connectors).

### Rejected by Abhi as not ambitious enough (kept for reference)
- **Tailor:** Devin builds each vulnerable person their own banking app on a guarded bank API.
- **Patch:** a new scam is shut down across all banks within minutes of the first victim (adjacent: CommBank's rule-writing agent, Vocalink's mule tracing).
- **Unbound:** survivors of financial abuse prove which debts were forced on them and clear them (strong evidence; Devin weak).
- **Red Sky:** AI scammer agents vs AI bank defences in a live simulated banking system.
- **Foundry:** AI builds fintech apps for communities. Dropped as crowded (iBuild, Eltropy, StackAI).

<!-- end of Abhi's section -->

---

## Om (O1, O2, O3…)

### O1. Recall: the bank calls you first
- **One sentence:** When a retailer collapses, Recall finds every customer whose money is caught in it, calls each one in their own language, and files their chargeback or Section 75 claim before the deadline.
- **Pain point:** Customers of a collapsed retailer lose money they could often have recovered, because nobody tells them, in time, that they can claim and how.
- **Why now:** voice agents can now hold a real conversation in many languages; the FCA's Consumer Duty expects firms to support customers. The Financial Ombudsman says it is often good practice for a bank to explore a chargeback even when the customer doesn't raise it ([FOS](https://www.financial-ombudsman.org.uk/businesses/resolving-complaint/our-insight/common-myths-about-section-75)).
- **Finance area(s):** payments, digital banking.
- **How it works (system parts):**
  1. Trigger: a real Gazette administration notice for a merchant.
  2. Exposure engine: which of the bank's (synthetic) customers paid that merchant, how much, when, and on which card.
  3. Eligibility rules as tested code (written by Devin): credit vs debit, Section 75 £100 to £30k range, chargeback windows, what was undelivered.
  4. Voice and SMS outreach agents: contact each customer in their language, confirm what they ordered, and file the claim during the call.
  5. Claims-team dashboard: recovery tracked live.
- **The twist:** flips Antibody to the bank side. The bank already holds every customer and knows exactly which merchant each payment went to, so there is no app to install, no descriptor matching and no need to predict the collapse. It acts the moment claims open.
- **Force for good / scale:** every big retail or travel collapse leaves thousands of customers out of pocket. Made.com (2022): over 30,000 shoppers paid £13.7m in deposits, £11.9m won't be repaid, and under £1.9m came back via chargeback ([Retail Gazette](https://www.retailgazette.co.uk/blog/2022/12/made-com-customers-lose/)).
- **Striking visual:** a swarm of customer dots around the failed merchant; a red "£ at risk" counter drains into a green "£ recovered"; countdown rings on customers whose deadline is close.
- **Demo path:**
  1. Hook: the Made.com story.
  2. A real Gazette notice lands; the merchant turns red and the exposed customers light up.
  3. The judge picks a language and gets "called" as a customer (phone, or a browser voice link); the agent confirms the order and files the claim.
  4. The judge's dot turns green; the counter moves.
  5. Batch outreach across thousands of synthetic customers; the claims-team view.
- **Live demo moment:** the judge's own phone or browser rings and the claim is filed in their chosen language.
- **Opening hook:** Made.com figures above (sourced). Any individual customer story is illustrative.
- **REAL:** Gazette notice, eligibility rules and tests, voice agent conversation, claim drafting.
- **SIMULATED:** the bank, its customers and their transactions, filing into the card scheme (labelled).
- **Core path (by ~12:30):** one notice → exposed customers → one voice call → one filed claim → dashboard updates.
- **Power / wow layers:** multilingual voice, batch outreach, Devin writing a new rule set when a judge names a new kind of failure (e.g. a travel firm), countdown rings.
- **Cut list:** SMS channel, real telephony (use browser voice), batch outreach, Devin live rule writing (use cached).
- **4-way split:** exposure engine + eligibility rules · voice/SMS agent · swarm UI + dashboard · Gazette trigger, claim drafting, demo and pitch.
- **Access / keys needed:** a voice/LLM API; optional telephony account (Twilio or similar); Gazette is public.
- **Devin level (0-3) and role:** 2. Devin writes and tests the eligibility rules for each new kind of failure. Useful, not the whole product.
- **Both sides? Judge takes part?** Yes (customer + bank claims team) / yes (gets the call).
- **Originality search:** 2 quick searches only (not the full section-9 check). Closest: [Cambio](https://techcrunch.com/2024/02/13/yc-backed-cambio-puts-ai-bots-on-the-phone-to-negotiate-debt-talk-to-a-banks-customers) (AI agents calling bank customers, but for debt collection); [Vapi payment dispute agent](https://vapi.ai/custom-agents/payment-dispute-agent) (inbound dispute template); banks publish passive help pages after collapses, e.g. [First Direct on Thomas Cook](https://firstdirect.com/help/thomas-cook). No proactive collapse-response product found in these searches. Verdict: **Adjacent**.
- **Sources for any facts or numbers:** Retail Gazette and FOS links above.
- **Toughest 3 judge questions + answers:**
  1. Section 75 makes the bank pay, so why volunteer? It is liable for valid claims anyway; chargebacks move the loss to the merchant's bank; Consumer Duty; fewer complaints after a collapse.
  2. Isn't this just a call centre bot? The core is the exposure engine and tested eligibility rules; the call is only the delivery.
  3. What if the agent files a wrong claim? Every claim is drafted against the rules and reviewed by the claims team before it goes to the scheme.
- **Who uses it, who pays, how it grows:** card issuers and neobanks pay (per incident or subscription); grows to travel failures, airlines, and later to BNPL providers and merchant acquirers.
- **If the brief is different, it bends to:** any mass-harm event a bank can see in its data (a scam wave, an outage).
- **Biggest risk + fix:** the bank's incentive is mixed. Rehearse Q1, and lead with Consumer Duty and complaint cost.
- **Must-haves:** M1 ✅ M2 🔧 (do full search) M3 ✅ M4 ✅ M5 ✅ M6 ✅ M7 ✅
- **Strengths:** S1 4 S2 4 | S3 5 S4 4 S5 4 S6 4 S7 3 S8 4 | S9 4 S10 4 S11 2 S12 4 S13 4
- **Score:** 3.9 /5 (+0.2 bonus) · Originality 3 · Ambition 4 · Feasibility 4 · Go (pending full originality search)
- **Would we bet on it beating every team in the room?** maybe: the live call is a strong moment, but Devin's role is weak if judges score Devin in the product.

<!-- end of Om's section -->

---

## Sanjiv (S1, S2, S3…)

_Add idea cards here._

<!-- end of Sanjiv's section -->

---

## Tudor (T1, T2, T3…)

_Add idea cards here._

<!-- end of Tudor's section -->

---

## Team top 3 (fill in after everyone has pushed; one editor)

| Rank | ID | Name | Finance area | Score /5 | Originality | Ambition | Feasibility | Biggest risk |
|---|---|---|---|---|---|---|---|---|
| 1 (recommended) | | | | | | | | |
| 2 | | | | | | | | |
| 3 | | | | | | | | |

**Final pick (Abhi, after the briefing):** not chosen yet
