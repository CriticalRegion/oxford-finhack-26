// FAKE: what the simulation households say. Every line is invented; none describes a real person.
// The simulator posts these through the real routes, so every fact, skill result and status on the
// map still comes from the real agent and the real skills.
import type { FactKey, Lang } from "@contracts/types";
import { SCRIPTED_LINES, SIMULATION_CASE_IDS } from "@contracts/fixtures";

export interface Persona {
  lang?: Lang;          // the language they write in; English unless set
  opening: string;
  answers: Partial<Record<FactKey, string>>;
  declines?: boolean;   // says "Not now" on the consent screen
}

const YES_NAME = "Yes, the bill is in my name.";
const NO_UC = "No, I don't get Universal Credit.";
const YES_UC = "Yes, I get Universal Credit.";

// A household that speaks Spanish or Arabic: its lines live in contracts/fixtures.ts beside their
// English renderings, in the order opening, bill in my name, age, Universal Credit, adults at home.
const ORDER: FactKey[] = ["liable_for_bill", "age_band", "on_universal_credit", "adults_in_home"];
function speaks(lang: Lang, index: number, declines = false): Persona {
  const [opening, ...rest] = SCRIPTED_LINES[SIMULATION_CASE_IDS[index]][lang];
  return { lang, opening, answers: Object.fromEntries(rest.map((line, i) => [ORDER[i], line])), declines };
}

const PERSONAS: Persona[] = [
  { opening: "I missed it because I lost my job in October. I get Universal Credit now and I live on my own.",
    answers: { liable_for_bill: YES_NAME, age_band: "I'm 29." } },
  { opening: "My hours were cut at the warehouse. There are two of us, me and my wife.",
    answers: { liable_for_bill: YES_NAME, age_band: "I'm 52.", on_universal_credit: "No, we don't get Universal Credit." } },
  { opening: "I'm 71 and I live alone now. The heating bill went up and I couldn't cover the council tax.",
    answers: { liable_for_bill: YES_NAME, on_universal_credit: NO_UC } },
  { opening: "The bill is in my name. I applied for Universal Credit six weeks ago after I was made redundant. I have credit card debt as well.",
    answers: { age_band: "I'm 38.", adults_in_home: "Three adults." } },
  { opening: "I live on my own and my pay has gone down since my shifts changed.",
    answers: { liable_for_bill: "Yes, it's in my name.", age_band: "I'm 24.", on_universal_credit: "No, I'm not on Universal Credit." } },
  { opening: "The bill is not in my name. I rent a room and the letter came to me by mistake, I think.",
    answers: { age_band: "I'm 31.", on_universal_credit: YES_UC, adults_in_home: "Four adults." } },
  speaks("ar", 6),
  { opening: "I'm 66 and I still work part time. Money has been tight since my rent went up.",
    answers: { liable_for_bill: YES_NAME, on_universal_credit: NO_UC, adults_in_home: "Two of us." } },
  speaks("es", 8, true),
  { opening: "I lost my job in the summer and I applied for Universal Credit ten weeks ago. I live on my own. I also have rent arrears.",
    answers: { liable_for_bill: YES_NAME, age_band: "I'm 58." } },
  speaks("es", 10),
  speaks("ar", 11),
];

// Answers any persona gives when the agent asks something their own list doesn't cover.
export const FALLBACK_ANSWERS: Partial<Record<FactKey, string>> = {
  liable_for_bill: YES_NAME,
  age_band: "I'm 40.",
  on_universal_credit: NO_UC,
  adults_in_home: "Two of us.",
  uc_weeks_since_claim: "About five weeks ago.",
  heard_from_council: "No, I haven't heard anything from the council.",
};
export const UNSURE = "I'm not sure, sorry.";

export const SIMULATION_PERSONAS: Record<string, Persona> = Object.fromEntries(
  SIMULATION_CASE_IDS.map((id, i) => [id, PERSONAS[i]]),
);
