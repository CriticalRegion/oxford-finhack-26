// Scripted mode: a deterministic stand-in for the model, and the policy that keeps a turn moving.
// FAKE: this is pattern matching, not language understanding. Whenever a turn runs through it the case
// carries agentMode "scripted" and the screens say so.
import type { Case, FactKey, Lang, TraceStep } from "@contracts/types";
import { SCRIPTED_LINES } from "@contracts/fixtures";
import { addEvent, addMessage, applying, nextFactToAsk, norm, plain, selfHelp } from "./state";
import type { ProposedFact, Toolbox } from "./toolbox";

export interface TurnOutput {
  reply: string;
  replyEn: string;
  askFact: FactKey | null;
  residentEn: string | null;   // English rendering of what the resident just said, when known
  trace?: TraceStep[];
}

const sentences = (text: string) =>
  text.split(/(?<=[.!?؟])\s+/).map((s) => s.trim()).filter(Boolean);

const NUMBER_WORDS: Record<string, number> = {
  one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, eleven: 11, twelve: 12,
  una: 1, uno: 1, dos: 2, tres: 3, cuatro: 4, cinco: 5, seis: 6, siete: 7, ocho: 8, nueve: 9, diez: 10,
  "واحد": 1, "اثنين": 2, "اثنان": 2, "ثلاثة": 3, "اربعة": 4, "خمسة": 5, "ستة": 6, "سبعة": 7, "ثمانية": 8, "تسعة": 9, "عشرة": 10,
};
const toNumber = (tok?: string) => (tok === undefined ? null : /^\d+$/.test(tok) ? Number(tok) : NUMBER_WORDS[tok] ?? null);

// State Pension age is moving from 66 to 67, so 66 and 67 go to a person instead of a guess.
const ageBand = (age: number) => (age < 66 ? "working_age" : age > 67 ? "pension_age" : "unsure");
// FAKE: crude check for a child on the line; the live model judges this from the conversation.
const MINOR = /\b(i'?m|i am|im)\s+(a\s+)?(child|kid)\b|\b(i'?m|i am|im)\s+(1[0-7]|[1-9])\b|soy un nin|tengo\s+(1[0-7]|[1-9])\s+anos|انا طفل|عمري\s+(1[0-7]|[1-9])\b/;

type Found = { key: FactKey; value: unknown };

// What one sentence states. `s` is already lower-cased with accents and Arabic vowel marks removed.
function read(s: string): Found[] {
  const out: Found[] = [];
  const uc = s.includes("universal credit");
  if (uc) {
    const no = /(not|n't|never|no longer)\s+(on|get|getting|receive|receiving|claim|claiming|claimed)?\s*(any\s+)?universal credit/.test(s)
      || /no (recibo|tengo|cobro) universal credit/.test(s)
      || /لا (احصل|اتلقى) على universal credit/.test(s);
    out.push({ key: "on_universal_credit", value: !no });
    const weeks = /(\d+|one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve)\s+weeks?\s+ago/.exec(s)
      ?? /hace\s+(?:unas\s+|unos\s+|como\s+)?(\d+|una|dos|tres|cuatro|cinco|seis|siete|ocho|nueve|diez)\s+semanas/.exec(s)
      ?? /(\d+|ثلاثة|اربعة|خمسة|ستة|سبعة|ثمانية|تسعة|عشرة)\s+اسابيع/.exec(s);
    const n = toNumber(weeks?.[1]);
    if (n !== null) out.push({ key: "uc_weeks_since_claim", value: n });
  }
  if (/(haven'?t|have not|not|never) heard|heard nothing|nothing (back )?from the council/.test(s)
    || /no me han? dicho nada|no he sabido nada|no me han? contactado/.test(s)
    || /لم يتواصل|لم اسمع/.test(s)) out.push({ key: "heard_from_council", value: false });
  if (/hours (were|was|got|have been|are being) (cut|reduced)|lost my job|made redundant|(income|wages|pay) (has |have )?(dropped|fell|fallen|gone down)/.test(s)
    || /redujeron las horas|perdi (mi|el) trabajo|menos ingresos/.test(s)
    || /ساعات عملي خفضت|فقدت عملي|انخفض دخلي/.test(s)) out.push({ key: "income_dropped", value: true });
  if (/(husband|wife|partner|boyfriend|girlfriend).{0,30}(moved out|left|has gone)|live (alone|on my own|by myself)|only adult/.test(s)
    || /(marido|esposo|esposa|mujer|pareja).{0,30}(se fue|se marcho|se ha ido)|vivo sol[ao]/.test(s)
    || /(زوجي|زوجتي).{0,30}(غادر|ترك|رحل)|اعيش (وحدي|بمفردي)/.test(s)) out.push({ key: "adults_in_home", value: 1 });
  const household = /(\d+|two|three|four|five|six) (of us|adults)/.exec(s) ?? /somos (\d+|dos|tres|cuatro|cinco|seis)/.exec(s)
    ?? /نحن (\d+|اثنان|ثلاثة|اربعة|خمسة|ستة)/.exec(s);
  const people = toNumber(household?.[1]);
  if (people !== null && people >= 1 && !out.some((o) => o.key === "adults_in_home")) out.push({ key: "adults_in_home", value: people });
  if (/not in my name|in (his|her|their) name/.test(s) || /no esta a mi nombre/.test(s) || /ليست باسمي/.test(s)) {
    out.push({ key: "liable_for_bill", value: false });
  } else if (/in my name|my name is on/.test(s) || /a mi nombre/.test(s) || /باسمي/.test(s)) {
    out.push({ key: "liable_for_bill", value: true });
  }
  const age = /i'?m\s+(\d{2})\b|i am\s+(\d{2})\b|(\d{2})\s+years? old/.exec(s) ?? /tengo\s+(\d{2})\s+anos/.exec(s) ?? /عمري\s+(\d{2})/.exec(s);
  const years = age ? Number(age[1] ?? age[2] ?? age[3]) : null;
  if (years !== null && years >= 18) out.push({ key: "age_band", value: ageBand(years) });
  if (/other debts?|credit card debts?|rent arrears|loan arrears|in debt|owe money|payday loan|overdraft|behind (on|with) (my |the )?(rent|bills|loan|credit card|energy|gas|electric)/.test(s) || /otras deudas/.test(s) || /ديون اخرى/.test(s)) {
    out.push({ key: "other_debts", value: true });
  }
  return out;
}

// A short answer to the question the agent just asked: "yes", "no", "34", "I don't know".
function readAnswer(s: string, pending: FactKey): unknown {
  if (/(don'?t|do not) know|not sure|no idea/.test(s) || /no (lo )?se\b|no estoy segur/.test(s) || /لا اعرف|لست متاكد/.test(s)) return "unsure";
  const num = /(\d+)/.exec(s);
  if (pending === "age_band") return num && Number(num[1]) >= 18 ? ageBand(Number(num[1])) : undefined;
  if (pending === "adults_in_home" || pending === "uc_weeks_since_claim") {
    if (num) return Number(num[1]);
    const word = s.split(/[^\p{L}\p{N}]+/u).map((t) => toNumber(t)).find((n) => n !== null);
    if (word !== undefined && word !== null) return word;
    return pending === "adults_in_home" && /just me|only me|alone|on my own|solo yo|vivo sol[ao]|وحدي|انا فقط/.test(s) ? 1 : undefined;
  }
  if (/^\s*(yes|yeah|yep|i do|i am|it is|correct)\b/.test(s) || /^\s*(si|claro|correcto)\b/.test(s) || /^\s*(نعم|اجل|ايوه)/.test(s)) return true;
  if (/^\s*(no|nope|i don'?t|not)\b/.test(s) || /^\s*(لا|كلا)/.test(s)) return false;
  return undefined;
}

function englishLine(caseId: string, lang: Lang, text: string): string | null {
  if (lang === "en") return text;
  const lines = SCRIPTED_LINES[caseId];
  if (!lines) return null;
  const i = lines[lang].findIndex((l) => norm(l) === norm(text));
  return i >= 0 ? lines.en[i] : null;
}

export function extractFacts(c: Case, message: string, lang: Lang, pending: FactKey | null): ProposedFact[] {
  const src = sentences(message);
  const en = englishLine(c.id, lang, message);
  const enParts = en ? sentences(en) : [];
  const quoteEn = (i: number) => (!en ? undefined : enParts.length === src.length ? enParts[i] : en);
  const out: ProposedFact[] = [];
  src.forEach((sentence, i) => {
    for (const f of read(plain(sentence))) {
      if (!out.some((o) => o.key === f.key)) out.push({ ...f, quote: sentence, quote_en: quoteEn(i) });
    }
  });
  // A bare answer ("yes", "two of us") only counts when the message stated nothing else.
  if (pending && out.length === 0) {
    const value = readAnswer(plain(message), pending);
    if (value !== undefined) out.push({ key: pending, value, quote: message.trim(), quote_en: en ?? undefined });
  }
  return out;
}

type Text = Record<Lang, string>;
const QUESTIONS: Partial<Record<FactKey, Text>> = {
  liable_for_bill: {
    en: "Is the council tax bill in your name, or in the name of a partner you live with?",
    es: "¿La factura del council tax está a su nombre, o a nombre de una pareja con la que vive?",
    ar: "هل فاتورة ضريبة المجلس باسمك، أو باسم شريك تعيش معه؟",
  },
  age_band: {
    en: "How old are you? This tells me which rules apply.",
    es: "¿Cuántos años tiene? Así sé qué normas se aplican.",
    ar: "كم عمرك؟ هذا يساعدني على معرفة القواعد المناسبة.",
  },
  on_universal_credit: {
    en: "Do you receive Universal Credit?",
    es: "¿Recibe Universal Credit?",
    ar: "هل تحصل على Universal Credit؟",
  },
  adults_in_home: {
    en: "How many adults, aged 18 or over, live in your home, including you?",
    es: "¿Cuántos adultos de 18 años o más viven en su casa, contándose usted?",
    ar: "كم عدد البالغين (18 سنة فأكثر) الذين يعيشون في منزلك، بمن فيهم أنت؟",
  },
  uc_weeks_since_claim: {
    en: "About how many weeks ago did you apply for Universal Credit?",
    es: "¿Hace cuántas semanas, más o menos, solicitó Universal Credit?",
    ar: "قبل كم أسبوع تقريباً قدّمت طلب Universal Credit؟",
  },
  heard_from_council: {
    en: "Has the council contacted you about Council Tax Reduction since you applied?",
    es: "¿El ayuntamiento se ha puesto en contacto con usted sobre la reducción del council tax desde que lo solicitó?",
    ar: "هل تواصل معك المجلس بخصوص تخفيض ضريبة المجلس منذ تقديم طلبك؟",
  },
};
const GENERIC_QUESTION: Text = {
  en: "Could you tell me a little more about your situation?",
  es: "¿Podría contarme un poco más sobre su situación?",
  ar: "هل يمكنك أن تخبرني أكثر عن وضعك؟",
};
const FOUND = (n: number): Text => ({
  en: `I found ${n} ${n === 1 ? "thing" : "things"} that may help. Please check what I understood and what I would send to the council. Nothing is sent unless you agree, and the council decides.`,
  es: `He encontrado ${n} ${n === 1 ? "opción" : "opciones"} que podrían ayudarle. Revise lo que he entendido y lo que enviaría al ayuntamiento. No se envía nada sin su permiso, y el ayuntamiento decide.`,
  ar: `وجدت ${n} ${n === 1 ? "خياراً قد يساعدك" : "خيارات قد تساعدك"}. يرجى مراجعة ما فهمته وما سأرسله إلى المجلس. لن يُرسل أي شيء دون موافقتك، والقرار للمجلس.`,
});
const NO_SKILL: Text = {
  en: "Thank you for telling me. I don't yet have the rules for your council, so I can't check this myself. I've passed your case to a caseworker, who will be in touch.",
  es: "Gracias por contármelo. Todavía no tengo las normas de su ayuntamiento, así que no puedo comprobarlo yo. He pasado su caso a una persona del ayuntamiento, que se pondrá en contacto con usted.",
  ar: "شكراً لإخباري. ليست لديّ بعد قواعد مجلسك، لذلك لا أستطيع التحقق بنفسي. أحلت حالتك إلى موظف مختص وسيتواصل معك.",
};
const REVIEW: Text = {
  en: "Thank you. Your situation needs a person to look at it, so I've passed it to a caseworker, who will be in touch.",
  es: "Gracias. Su situación necesita que la revise una persona, así que la he pasado a alguien del ayuntamiento, que se pondrá en contacto con usted.",
  ar: "شكراً لك. حالتك تحتاج إلى مراجعة من شخص مختص، لذلك أحلتها إلى موظف سيتواصل معك.",
};
const SUBMITTED: Text = {
  en: "Your referral is with the council. A caseworker will review it and the council decides what happens next.",
  es: "Su solicitud ya está en el ayuntamiento. Una persona la revisará y el ayuntamiento decidirá los siguientes pasos.",
  ar: "طلبك الآن لدى المجلس. سيراجعه موظف مختص، والمجلس يقرر الخطوة التالية.",
};

const ALSO_YOURSELF: Text = {
  en: "There is also something you can do yourself today. It is on your plan, and it is not sent to the council.",
  es: "También hay algo que puede hacer usted mismo hoy. Está en su plan y no se envía al ayuntamiento.",
  ar: "هناك أيضاً شيء يمكنك القيام به بنفسك اليوم. ستجده في خطتك، ولن يُرسل إلى المجلس.",
};
const ONLY_YOURSELF: Text = {
  en: "I didn't find anything the council needs to decide, but there is something you can do yourself today. It is on your plan below.",
  es: "No he encontrado nada que el ayuntamiento tenga que decidir, pero hay algo que puede hacer usted mismo hoy. Está en su plan, más abajo.",
  ar: "لم أجد ما يحتاج إلى قرار من المجلس، لكن هناك شيء يمكنك القيام به بنفسك اليوم. ستجده في خطتك أدناه.",
};

const WRONG_PERSON: Text = {
  en: "Thank you for telling me. I need to speak with the adult who is responsible for the council tax bill, so I've asked a caseworker to get in touch with your household. You don't need to do anything else.",
  es: "Gracias por decírmelo. Necesito hablar con la persona adulta responsable de la factura del council tax, así que he pedido a una persona del ayuntamiento que se ponga en contacto con su hogar. No tiene que hacer nada más.",
  ar: "شكراً لإخباري. أحتاج إلى التحدث مع الشخص البالغ المسؤول عن فاتورة ضريبة المجلس، لذلك طلبت من موظف مختص أن يتواصل مع أسرتكم. لا تحتاج إلى فعل أي شيء آخر.",
};

const COUNCIL_GAP: Text = {
  en: "I don't yet have your council's rules for Council Tax Reduction, so I've flagged that for a caseworker. I can still check other help.",
  es: "Todavía no tengo las normas de su ayuntamiento sobre la reducción del council tax, así que se lo he indicado a una persona del ayuntamiento. Aun así puedo comprobar otras ayudas.",
  ar: "ليست لديّ بعد قواعد مجلسك الخاصة بتخفيض ضريبة المجلس، لذلك أبلغت موظفاً مختصاً بذلك. ما زلت أستطيع التحقق من مساعدات أخرى.",
};

const say = (t: Text, lang: Lang, askFact: FactKey | null = null) => ({ reply: t[lang], replyEn: t.en, askFact });

// A household case where only general skills are enabled: the council's own rules (Council Tax
// Reduction) are missing. Log that once so a person and the skill backlog both see it.
export function noteCouncilGap(c: Case, tb: Toolbox): boolean {
  if (c.subject !== "household" || c.queue.length > 0) return false;
  const enabled = tb.enabledSkills();
  if (enabled.length === 0 || enabled.some((s) => s.councils !== "any")) return false;
  const need = `No council-specific rules for ${c.councilId} yet, so Council Tax Reduction cannot be screened for this resident.`;
  if (c.events.some((e) => e.type === "skill_gap_logged" && e.data.need === need)) return false;
  return tb.logSkillGap(need).ok;
}

// Server policy that keeps a case moving, for live turns as well as scripted ones: with no skill for
// this council, log the gap and hand off; with nothing left to ask and something that applies, ask
// for consent. Returns true if it changed the case.
export function settle(c: Case, tb: Toolbox): boolean {
  if (c.queue.length > 0) return false;
  if (tb.enabledSkills().length === 0) {
    if (c.awaiting === "caseworker") return false;
    tb.logSkillGap(`No enabled skill covers ${c.councilId} for a ${c.subject} case (${c.signal.note}).`);
    tb.handoffToHuman("No skill covers this council yet.");
    return true;
  }
  if (c.awaiting === "caseworker") return false;
  const ask = nextFactToAsk(c.skillResults);
  if (ask === null && applying(c.skillResults).length > 0) {
    // Also refreshes an open consent request when the list of things to send has changed.
    return tb.requestConsent().ok;
  }
  if (ask !== null && c.awaiting === "resident_consent") {
    // A skill now needs a fact (for example one that was just enabled): back to the conversation.
    c.awaiting = "nothing";
    return true;
  }
  return false;
}

// Adds the agent's message to the case and records what the case is now waiting on.
export function speak(c: Case, out: Omit<TurnOutput, "residentEn">, lang: Lang, at: string): void {
  addMessage(c, "agent", lang, out.reply, out.replyEn, at);
  const waitingOnPerson = c.awaiting === "resident_consent" || c.awaiting === "caseworker";
  const asks = !waitingOnPerson && out.askFact
    && Object.values(c.skillResults).some((r) => r.status === "needs_fact" && r.fact === out.askFact)
    ? out.askFact : null;
  if (asks) {
    addEvent(c, "question_asked", "agent", { fact: asks, text: out.reply, textEn: out.replyEn }, at);
    c.awaiting = "resident_answer";
    c.status = "Awaiting response";
  } else {
    addEvent(c, "agent_said", "agent", { text: out.reply, textEn: out.replyEn, lang }, at);
    if (!waitingOnPerson) c.awaiting = "nothing";
  }
}

// What to say next, from the state of the case alone.
export function decide(c: Case, tb: Toolbox, lang: Lang): Omit<TurnOutput, "residentEn"> {
  if (c.queue.length > 0) return say(SUBMITTED, lang);
  settle(c, tb);
  if (tb.enabledSkills().length === 0) return say(NO_SKILL, lang);
  if (c.subject === "household" && c.facts.liable_for_bill?.value === false) {
    if (c.awaiting !== "caseworker") tb.handoffToHuman("The person replying says they are not responsible for the bill; a caseworker should reach the bill payer.");
    return say(WRONG_PERSON, lang);
  }
  const ask = nextFactToAsk(c.skillResults);
  if (ask) return say(QUESTIONS[ask] ?? GENERIC_QUESTION, lang, ask);
  const yourself = selfHelp(c.skillResults).length > 0;
  if (c.awaiting === "resident_consent") {
    const found = say(FOUND(c.drafts.length), lang);
    return yourself ? { ...found, reply: `${found.reply} ${ALSO_YOURSELF[lang]}`, replyEn: `${found.replyEn} ${ALSO_YOURSELF.en}` } : found;
  }
  const whys = Object.values(c.skillResults).flatMap((r) => (r.status === "needs_review" ? [r.why] : []));
  // Nothing for the council, but a step the resident can take: the conversation ends on their plan.
  if (yourself && whys.length === 0 && c.awaiting !== "caseworker") return say(ONLY_YOURSELF, lang);
  if (c.awaiting !== "caseworker") tb.handoffToHuman(whys[0] ?? "No skill applies; a caseworker should look.");
  return say(REVIEW, lang);
}

export function scriptedTurn(
  c: Case, tb: Toolbox, message: string, lang: Lang, pending: FactKey | null, councilGap = false,
): TurnOutput {
  if (MINOR.test(plain(message))) {
    tb.checkAll();
    tb.noteForCaseworker("The person replying says they are a child, not the bill payer.");
    tb.handoffToHuman("A child replied; a caseworker should reach the bill payer another way.");
    return { ...say(WRONG_PERSON, lang), residentEn: englishLine(c.id, lang, message) };
  }
  const facts = extractFacts(c, message, lang, pending);
  if (facts.length) tb.proposeFacts(facts);
  else tb.checkAll();
  const out = decide(c, tb, lang);
  if (councilGap) {
    out.reply = `${COUNCIL_GAP[lang]} ${out.reply}`;
    out.replyEn = `${COUNCIL_GAP.en} ${out.replyEn}`;
  }
  return { ...out, residentEn: englishLine(c.id, lang, message) };
}
