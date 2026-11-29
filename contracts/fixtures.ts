// FAKE: every case, persona, amount and ledger line here is invented for the demo.
// The council rules the skills apply are real and published; nothing else is.
import type { Case, Lang, LedgerEvent, SkillState } from "./types";

export const CASE_IDS = {
  oxfordHousehold: "case-ctr-001",
  cambridgeHousehold: "case-cam-001",
  cafe: "case-cafe-001",
} as const;

export const SKILL_IDS = {
  ctrOxford: "ctr-oxford",
  singlePersonDiscount: "single-person-discount",
  paymentArrangement: "payment-arrangement",
  ctrCambridge: "ctr-cambridge",
  cafeDeferral: "cafe-deferral",
  pensionCreditCheck: "pension-credit-check",
  debtAdvice: "debt-advice",
  broadbandSocialTariff: "broadband-social-tariff",
} as const;

// FAKE: the café's ledger. Days are relative to today; there are no further receipts.
export const CAFE_LEDGER: LedgerEvent[] = [
  { id: "open", label: "Opening cash", day: 0, direction: "in", amountPence: 510000, confirmed: true },
  { id: "rent", label: "Rent", day: 4, direction: "out", amountPence: 160000, confirmed: true },
  { id: "payroll", label: "Payroll", day: 9, direction: "out", amountPence: 470000, confirmed: true },
];
// Expected: baseline 3,500.00 after rent, -1,200.00 at payroll.
// Rent moved to day 12: 400.00 at payroll, -1,200.00 on day 12.
export const CAFE_DEFERRAL = { moveEventId: "rent", toDay: 12 } as const;

// Skills ship enabled, except the Devin-written Cambridge skill. It is off the demo path and stays disabled.
export const DEFAULT_SKILL_STATE: Record<string, SkillState> = {
  [SKILL_IDS.ctrOxford]: { enabled: true, reviewedBy: "team" },
  [SKILL_IDS.singlePersonDiscount]: { enabled: true, reviewedBy: "team" },
  [SKILL_IDS.paymentArrangement]: { enabled: true, reviewedBy: "team" },
  [SKILL_IDS.cafeDeferral]: { enabled: true, reviewedBy: "team" },
  [SKILL_IDS.pensionCreditCheck]: { enabled: true, reviewedBy: "team" },
  // Steps the resident takes themselves (kind self_help): never drafted, consented or queued.
  [SKILL_IDS.debtAdvice]: { enabled: true, reviewedBy: "team" },
  [SKILL_IDS.broadbandSocialTariff]: { enabled: true, reviewedBy: "team" },
  [SKILL_IDS.ctrCambridge]: { enabled: false, reviewedBy: null },
};

// FAKE: synthetic households that make the street busy for the simulation. Each footprint was picked
// by coordinates and size only, never by who or what is there. Each has its own invented reason for
// being flagged, so the list shows the range of situations a council sees.
// [lng, lat, missed amount in pence, first name, date flagged, why it was flagged, next instalment due]
// The due dates are FAKE and sit around the demo day (29 Nov 2026): some fall within three days, so a
// reminder is due, and the rest later in December.
const SIMULATION_HOUSEHOLDS: [number, number, number, string, string, string, string][] = [
  [-1.23018, 51.74821, 13600, "Priya", "2026-11-15", "Second instalment missed; a change of circumstances was reported in October", "2026-12-02"],
  [-1.23022, 51.74571, 15100, "Tomasz", "2026-11-15", "November instalment missed; the direct debit was returned unpaid", "2026-12-15"],
  [-1.23292, 51.74823, 11900, "Grace", "2026-11-01", "Instalment missed; the account holder is over State Pension age", "2026-12-01"],
  [-1.23055, 51.74698, 29600, "Mehmet", "2026-11-15", "Two instalments missed since a redundancy was reported", "2026-12-02"],
  [-1.23548, 51.746, 12300, "Chloe", "2026-11-15", "First missed instalment on a new tenancy", "2026-12-15"],
  [-1.23525, 51.74773, 16400, "Samuel", "2026-11-08", "Reminder letter returned: the occupier says the bill is not theirs", "2026-12-08"],
  [-1.2317, 51.74615, 13900, "Fatima", "2026-11-15", "November instalment missed; a Universal Credit claim is on record", "2026-12-02"],
  [-1.23157, 51.74775, 6350, "Liam", "2026-11-15", "Instalment part-paid; the account holder is aged 66", "2026-12-15"],
  [-1.23344, 51.74752, 14500, "Rosa", "2026-11-15", "Missed instalment at an address with a new occupier", "2026-12-01"],
  [-1.23558, 51.74706, 39600, "Kwame", "2026-10-15", "Third missed instalment; a reminder and a final notice have been sent", "2026-12-02"],
  [-1.23022, 51.74638, 15800, "Elena", "2026-11-15", "November instalment missed; four adults on the household record", "2026-12-15"],
  [-1.23033, 51.74757, 11600, "Hassan", "2026-11-01", "Missed instalment; the account holder is aged 83, with no earlier arrears", "2026-12-08"],
];
export const SIMULATION_CASE_IDS = SIMULATION_HOUSEHOLDS.map((_, i) => `case-sim-${String(i + 1).padStart(3, "0")}`);

const SEEDED_AT = "2026-11-29T09:00:00.000Z";

function baseCase(c: Pick<Case, "id" | "councilId" | "subject" | "persona" | "signal" | "site" | "nextInstalmentDue"> & { ledger?: LedgerEvent[] }): Case {
  return {
    ...c,
    status: "New",
    outcomeLabel: null,
    lang: "en",
    awaiting: "nothing",
    agentMode: null,
    facts: {
      council: { key: "council", value: c.councilId, status: "confirmed", source: "signal" },
    },
    skillResults: {},
    drafts: [],
    consent: null,
    queue: [],
    messages: [],
    events: [
      {
        seq: 1, at: SEEDED_AT, type: "signal_received", actor: "system",
        data: { type: c.signal.type, amountPence: c.signal.amountPence ?? null },
      },
      // FAKE: two messages every household already has in its inbox when the demo starts. Kind "note", so the
      // reminder schedule still treats the household as not yet reminded.
      ...(c.subject === "household"
        ? [
            {
              seq: 2, at: "2026-11-29T09:01:00.000Z", type: "council_message" as const, actor: "system" as const,
              data: {
                kind: "note", sentBy: "schedule",
                text: "Welcome to your Demo Council inbox. Reminders, warnings and updates about your council tax arrive here. We will never ask for a password, a security code or a payment by message.",
              },
            },
            {
              seq: 3, at: "2026-11-29T09:02:00.000Z", type: "council_message" as const, actor: "system" as const,
              data: {
                kind: "note", sentBy: "schedule",
                text: `Your council tax instalment${c.signal.amountPence == null ? "" : ` of £${(c.signal.amountPence / 100).toFixed(2)}`} has not been paid. Nothing else happens yet. Open the assistant and tell us what happened: it checks what help applies, and nothing is sent unless you agree.`,
              },
            },
            {
              seq: 4, at: "2026-11-29T09:03:00.000Z", type: "council_message" as const, actor: "system" as const,
              data: {
                kind: "note", sentBy: "caseworker",
                text: "Scam alert for this area: a text saying your council tax band is wrong and you can claim £1,200 back is going round. Demo Council did not send it. Do not click the link or give card details. Report anything like it from this inbox.",
              },
            },
            {
              seq: 5, at: "2026-11-29T09:04:00.000Z", type: "council_message" as const, actor: "system" as const,
              data: {
                kind: "note", sentBy: "schedule",
                text: "Did you know? If you are the only adult in your home, you may be able to get 25% off your council tax. The assistant can check this with you in a couple of minutes.",
              },
            },
          ]
        : []),
    ],
  };
}

// FAKE: a household in a second council. Cambridge is out of the demo (decision of 12:25), so this
// case is NOT seeded. It stays here so the second-council path (a council whose own rules are not a
// skill yet, and a skill enabled part-way through a case) keeps its tests.
export function cambridgeCase(): Case {
  return baseCase({
    id: CASE_IDS.cambridgeHousehold,
    councilId: "demo-cambridge",
    subject: "household",
    persona: "Daniel",
    signal: {
      id: "sig-cam-001", type: "missed_council_tax_instalment", occurredAt: "2026-11-15T00:00:00.000Z",
      amountPence: 12800, note: "November council-tax instalment missed",
    },
    site: null,
  });
}

// A fresh copy every call, so a reset can never share state with a running case.
export function seedCases(): Case[] {
  return [
    baseCase({
      id: CASE_IDS.oxfordHousehold,
      councilId: "demo-oxford",
      subject: "household",
      persona: "Amina",
      signal: {
        id: "sig-ox-001", type: "missed_council_tax_instalment", occurredAt: "2026-11-15T00:00:00.000Z",
        amountPence: 14200, note: "November council-tax instalment missed",
      },
      nextInstalmentDue: "2026-12-02", // FAKE: three days after the demo day, so a reminder is due
      // A residential footprint just off Cowley Road, East Oxford. The map lane snaps this to the nearest building.
      site: { lng: -1.2335, lat: 51.7461, tag: "Household case" },
    }),
    baseCase({
      id: CASE_IDS.cafe,
      councilId: "demo-oxford",
      subject: "business",
      persona: "Café owner",
      signal: {
        id: "sig-cafe-001", type: "payroll_shortfall_forecast", occurredAt: "2026-11-29T00:00:00.000Z",
        amountPence: 120000, note: "Forecast shows payroll short within 14 days",
      },
      site: { lng: -1.23419, lat: 51.74693, tag: "Café case" },
      ledger: CAFE_LEDGER.map((e) => ({ ...e })),
    }),
    // Appended after the three demo cases, which keep their ids and positions.
    ...SIMULATION_HOUSEHOLDS.map(([lng, lat, amountPence, persona, flagged, note, nextInstalmentDue], i) => baseCase({
      id: SIMULATION_CASE_IDS[i],
      councilId: "demo-oxford",
      subject: "household",
      persona,
      signal: {
        id: `sig-sim-${String(i + 1).padStart(3, "0")}`, type: "missed_council_tax_instalment",
        occurredAt: `${flagged}T00:00:00.000Z`, amountPence, note,
      },
      site: { lng, lat, tag: "Household case" },
      nextInstalmentDue,
    })),
  ];
}

// FAKE: lines the demo residents can say. Used by scripted mode, the smoke test and rehearsals.
// Spanish and Arabic are plain translations; have a native speaker read them before the pitch.
export const SCRIPTED_LINES: Record<string, Record<Lang, string[]>> = {
  [CASE_IDS.oxfordHousehold]: {
    en: [
      "I missed it because my hours were cut and I started Universal Credit last month. My husband moved out in September.",
      "Yes, the bill is in my name.",
      "I'm 34.",
    ],
    es: [
      "No pude pagarlo porque me redujeron las horas y empecé a recibir Universal Credit el mes pasado. Mi marido se fue de casa en septiembre.",
      "Sí, la factura está a mi nombre.",
      "Tengo 34 años.",
    ],
    ar: [
      "لم أستطع الدفع لأن ساعات عملي خُفّضت وبدأت أحصل على Universal Credit الشهر الماضي. زوجي غادر المنزل في سبتمبر.",
      "نعم، الفاتورة باسمي.",
      "عمري 34 سنة.",
    ],
  },
  [CASE_IDS.cambridgeHousehold]: {
    en: [
      "I applied for Universal Credit about eight weeks ago and I haven't heard anything from the council about my council tax.",
      "Yes, the bill is in my name.",
      "Two of us, me and my partner.",
      "I'm 41.",
    ],
    es: [
      "Solicité Universal Credit hace unas ocho semanas y el ayuntamiento no me ha dicho nada sobre mi council tax.",
      "Sí, la factura está a mi nombre.",
      "Somos dos, mi pareja y yo.",
      "Tengo 41 años.",
    ],
    ar: [
      "قدّمت طلب Universal Credit قبل حوالي ثمانية أسابيع ولم يتواصل معي المجلس بخصوص ضريبة المجلس.",
      "نعم، الفاتورة باسمي.",
      "نحن اثنان، أنا وشريكتي.",
      "عمري 41 سنة.",
    ],
  },
  // FAKE: simulation households that speak Spanish or Arabic. Line 1 opens; the rest answer, in this
  // order, "is the bill in your name", "how old are you", "do you get Universal Credit", "how many adults".
  [SIMULATION_CASE_IDS[6]]: {
    en: [
      "I applied for Universal Credit four weeks ago. My hours were cut and my husband moved out in the summer.",
      "Yes, the bill is in my name.",
      "I'm 44.",
    ],
    es: [],
    ar: [
      "قدّمت طلب Universal Credit قبل أربعة أسابيع. ساعات عملي خُفّضت وزوجي غادر المنزل في الصيف.",
      "نعم، الفاتورة باسمي.",
      "عمري 44 سنة.",
    ],
  },
  [SIMULATION_CASE_IDS[8]]: {
    en: [
      "I moved in last month and I'm not sure whose name is on the bill.",
      "I don't know, sorry.",
      "I'm 35.",
      "Yes, I get Universal Credit.",
      "Two of us.",
    ],
    es: [
      "Me mudé el mes pasado y no estoy segura de a nombre de quién está la factura.",
      "No lo sé, lo siento.",
      "Tengo 35 años.",
      "Sí, recibo Universal Credit.",
      "Somos dos.",
    ],
    ar: [],
  },
  [SIMULATION_CASE_IDS[10]]: {
    en: [
      "There are four of us at home, all adults. My income has dropped since September. I have other debts as well.",
      "Yes, the bill is in my name.",
      "I'm 47.",
      "Yes, I get Universal Credit.",
    ],
    es: [
      "Somos cuatro en casa, todos adultos. Tengo menos ingresos desde septiembre. También tengo otras deudas.",
      "Sí, la factura está a mi nombre.",
      "Tengo 47 años.",
      "Sí, recibo Universal Credit.",
    ],
    ar: [],
  },
  [SIMULATION_CASE_IDS[11]]: {
    en: [
      "I'm 83 years old and I live on my own. I forgot the payment while I was in hospital.",
      "Yes, the bill is in my name.",
      "I'm 83.",
      "No, I don't get Universal Credit.",
    ],
    es: [],
    ar: [
      "عمري 83 سنة وأعيش وحدي. نسيت الدفع عندما كنت في المستشفى.",
      "نعم، الفاتورة باسمي.",
      "عمري 83 سنة.",
      "لا، لا أحصل على Universal Credit.",
    ],
  },
};
