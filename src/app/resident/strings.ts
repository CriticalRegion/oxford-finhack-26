// Interface text for the resident page, in the three languages the demo offers.
// English wording follows .hackathon/DESIGN.md (screen 2) where it gives exact copy.
// FAKE: Spanish and Arabic are plain translations; have a native speaker read them before the pitch.
// Wording rules: say "may apply" and "the council decides"; never promise an outcome, and never
// ask for a password, a code or a payment. No exclamation marks.
import type { Fact, FactKey, Lang, Signal } from "@contracts/types";

// FAKE: a fictional council. Never replace it with a real council name or logo.
export const COUNCIL_NAME = "Demo Council";
// Honesty tags. Kept in English whatever language is chosen, so anyone reading the screen sees them.
export const SYNTHETIC_LABEL = "Synthetic case";
export const SCRIPTED_LABEL = "Scripted mode";
// The exact label from MASTER_PROMPT s9. Used only if the queue has items but the server sent no label.
export const RECEIVED_LABEL = "Referral received";

export const LANGS: { code: Lang; label: string; speech: string }[] = [
  { code: "en", label: "English", speech: "en-GB" },
  { code: "es", label: "Español", speech: "es-ES" },
  { code: "ar", label: "العربية", speech: "ar-SA" },
];

export function isLang(value: unknown): value is Lang {
  return LANGS.some((l) => l.code === value);
}

// `case-ctr-001` is shown as `CTR-001`, the same reference the console shows.
export function sessionRef(caseId: string): string {
  return caseId.replace(/^case-/i, "").toUpperCase();
}

type ShownFactKey = Exclude<FactKey, "council">;
interface FactWords {
  topic: string;                    // completes "Not sure: ..."
  values?: Record<string, string>;  // keyed by String(value): "true", "false", "working_age"...
  count?: string;                   // for numbers; {n} is replaced
}

// A tappable answer: what the chip says, and the words sent as the turn (words the server understands).
export interface QuickReply { label: string; send: string }

export interface Strings {
  caseRef: string;
  synthetic: string;
  scripted: string;
  language: string;
  progress: string;
  stepTell: string;
  stepCheck: string;
  stepSent: string;
  done: string;
  loading: string;
  notFound: string;
  notFoundHint: string;
  opening: string;
  openingOther: string;
  safeLine: string;
  you: string;
  assistant: string;
  placeholder: string;
  send: string;
  reply: string;
  sending: string;
  working: string;
  newMessage: string;
  quickLabel: string;
  quick: {
    yes: QuickReply;
    no: QuickReply;
    unsure: QuickReply;
    justMe: QuickReply;
    two: QuickReply;
    three: QuickReply;
  };
  speak: string;
  stopSpeak: string;
  listening: string;
  sendFailed: string;
  actionFailed: string;
  demoNote: string;
  consentTitle: string;
  understoodTitle: string;
  understoodEmpty: string;
  correctHint: string;
  wouldSendTitle: string;
  inEnglishNote: string | null;
  include: string;
  more: string;
  less: string;
  noneTicked: string;
  rule: string;
  source: string;
  arrow: string;
  noPublishedRule: string;
  councilDecides: string;
  notNow: string;
  correctLabel: string;
  declinedNote: string;
  receiptHas: string;
  whatWasSent: string;
  itemWaiting: string;
  itemReviewed: string;
  tlSent: string;
  tlReview: string;
  tlReviewWaiting: string;
  tlReviewDone: string;
  tlDecide: string;
  tlDecideNote: string;
  tlDecideAfterReview: string;   // shown once a caseworker has reviewed everything
  handedNote: string;
  showConversation: string;
  notSure: string;                  // {label} is replaced
  quoteOpen: string;
  quoteClose: string;
  outcomeLabels: Record<string, string>;  // server label (English) -> this language
  facts: Record<ShownFactKey, FactWords>;
}

const en: Strings = {
  caseRef: "Case ref",
  synthetic: "Synthetic case",
  scripted: "Scripted mode",
  language: "Language",
  progress: "Progress",
  stepTell: "Tell us",
  stepCheck: "Check",
  stepSent: "Sent",
  done: "done",
  loading: "Loading",
  notFound: "Case not found",
  notFoundHint: "Check the link you were given and try again.",
  opening: "Demo Council flagged one missed council tax payment. Tell me what happened and I'll check what help may apply.",
  openingOther: "Tell me what happened and I'll check what help may apply.",
  safeLine: "Demo Council's assistant never asks for a password, a code or a payment.",
  you: "You",
  assistant: "Assistant",
  placeholder: "Type your answer",
  send: "Send",
  reply: "Reply",
  sending: "Sending",
  working: "Working on it",
  newMessage: "New message",
  quickLabel: "Quick answers",
  quick: {
    yes: { label: "Yes", send: "Yes" },
    no: { label: "No", send: "No" },
    unsure: { label: "I'm not sure", send: "I'm not sure" },
    justMe: { label: "Just me", send: "Just me" },
    two: { label: "Two", send: "Two of us" },
    three: { label: "Three or more", send: "Three of us" },
  },
  speak: "Speak instead",
  stopSpeak: "Stop listening",
  listening: "Listening. Check the words before you send.",
  sendFailed: "That didn't send. Your text is still here. Tap send again.",
  actionFailed: "That didn't go through. Nothing was sent. Try again.",
  demoNote: "This is a demo. No real council sees this.",
  consentTitle: "Check this before it's sent",
  understoodTitle: "What I understood",
  understoodEmpty: "I haven't noted anything from you yet.",
  correctHint: "Reply to correct anything.",
  wouldSendTitle: "What would be sent",
  inEnglishNote: null,
  include: "Include",
  more: "More",
  less: "Less",
  noneTicked: "Tick at least one thing to send.",
  rule: "rule",
  source: "source",
  arrow: "↗",
  noPublishedRule: "Officer discretion, no published rule",
  councilDecides: "The council decides. Nothing is sent unless you agree.",
  notNow: "Not now",
  correctLabel: "Something not right? Tell me",
  declinedNote: "Nothing was sent. You can keep talking to me here.",
  receiptHas: "Demo Council has your case.",
  whatWasSent: "What was sent",
  itemWaiting: "Waiting for review",
  itemReviewed: "Reviewed by a caseworker",
  tlSent: "Sent to Demo Council",
  tlReview: "A caseworker reviews it",
  tlReviewWaiting: "Not reviewed yet.",
  tlReviewDone: "A caseworker has reviewed it.",
  tlDecide: "The council decides",
  tlDecideNote: "Nobody has decided yet.",
  tlDecideAfterReview: "Now with the council's benefits team, who make the decision. Any update will appear in your messages.",
  handedNote: "A caseworker will be in touch.",
  showConversation: "Show our conversation",
  notSure: "Not sure: {label}",
  quoteOpen: "“",
  quoteClose: "”",
  outcomeLabels: {},
  facts: {
    liable_for_bill: {
      topic: "whether the council tax bill is in your name",
      values: { true: "The council tax bill is in your name", false: "The council tax bill is not in your name" },
    },
    age_band: {
      topic: "your age group",
      values: { working_age: "You are working age", pension_age: "You are pension age" },
    },
    on_universal_credit: {
      topic: "whether you receive Universal Credit",
      values: { true: "You receive Universal Credit", false: "You don't receive Universal Credit" },
    },
    adults_in_home: { topic: "how many adults live in your home", count: "Adults living in your home: {n}" },
    income_dropped: {
      topic: "whether your income has dropped",
      values: { true: "Your income has dropped", false: "Your income has not dropped" },
    },
    other_debts: {
      topic: "whether you have other debts",
      values: { true: "You have other debts", false: "You don't have other debts" },
    },
    uc_weeks_since_claim: {
      topic: "how long ago you claimed Universal Credit",
      count: "Weeks since you claimed Universal Credit: {n}",
    },
    heard_from_council: {
      topic: "whether you have heard from the council",
      values: { true: "You have heard from the council", false: "You haven't heard from the council" },
    },
  },
};

const es: Strings = {
  caseRef: "Ref. del caso",
  synthetic: "Caso sintético",
  scripted: "Modo guionizado",
  language: "Idioma",
  progress: "Progreso",
  stepTell: "Cuéntanos",
  stepCheck: "Revisa",
  stepSent: "Enviado",
  done: "hecho",
  loading: "Cargando",
  notFound: "No se encontró el caso",
  notFoundHint: "Revisa el enlace que te dieron e inténtalo de nuevo.",
  opening: "Demo Council ha registrado un pago del council tax sin realizar. Cuéntame qué ha pasado y miraré qué ayudas podrían aplicarse.",
  openingOther: "Cuéntame qué ha pasado y miraré qué ayudas podrían aplicarse.",
  safeLine: "El asistente de Demo Council nunca pide una contraseña, un código ni un pago.",
  you: "Tú",
  assistant: "Asistente",
  placeholder: "Escribe tu respuesta",
  send: "Enviar",
  reply: "Responder",
  sending: "Enviando",
  working: "Estoy en ello",
  newMessage: "Mensaje nuevo",
  quickLabel: "Respuestas rápidas",
  quick: {
    yes: { label: "Sí", send: "Sí" },
    no: { label: "No", send: "No" },
    unsure: { label: "No lo sé", send: "No lo sé" },
    justMe: { label: "Solo yo", send: "Vivo solo" },
    two: { label: "Dos", send: "Somos dos" },
    three: { label: "Tres o más", send: "Somos tres" },
  },
  speak: "Hablar en vez de escribir",
  stopSpeak: "Dejar de escuchar",
  listening: "Escuchando. Revisa el texto antes de enviarlo.",
  sendFailed: "No se ha enviado. Tu texto sigue aquí. Pulsa enviar otra vez.",
  actionFailed: "No se ha podido completar. No se ha enviado nada. Inténtalo de nuevo.",
  demoNote: "Esto es una demostración. Ningún ayuntamiento real ve esto.",
  consentTitle: "Revisa esto antes de enviarlo",
  understoodTitle: "Lo que he entendido",
  understoodEmpty: "Todavía no he anotado nada de lo que me has dicho.",
  correctHint: "Responde para corregir cualquier cosa.",
  wouldSendTitle: "Lo que se enviaría",
  inEnglishNote: "Se muestra en inglés, tal como lo recibiría el ayuntamiento.",
  include: "Incluir",
  more: "Más",
  less: "Menos",
  noneTicked: "Marca al menos una cosa para enviar.",
  rule: "norma",
  source: "fuente",
  arrow: "↗",
  noPublishedRule: "A criterio del personal del ayuntamiento, sin norma publicada",
  councilDecides: "El ayuntamiento decide. No se envía nada sin tu acuerdo.",
  notNow: "Ahora no",
  correctLabel: "¿Algo no está bien? Dímelo",
  declinedNote: "No se ha enviado nada. Puedes seguir hablando conmigo aquí.",
  receiptHas: "Demo Council tiene tu caso.",
  whatWasSent: "Lo que se ha enviado",
  itemWaiting: "Pendiente de revisión",
  itemReviewed: "Revisado por un gestor de casos",
  tlSent: "Enviado a Demo Council",
  tlReview: "Un gestor de casos lo revisa",
  tlReviewWaiting: "Todavía sin revisar.",
  tlReviewDone: "Un gestor de casos lo ha revisado.",
  tlDecide: "El ayuntamiento decide",
  tlDecideNote: "Todavía nadie ha decidido.",
  tlDecideAfterReview: "Ahora está con el equipo de prestaciones del ayuntamiento, que toma la decisión. Cualquier novedad aparecerá en tus mensajes.",
  handedNote: "Un gestor de casos se pondrá en contacto contigo.",
  showConversation: "Ver nuestra conversación",
  notSure: "No está claro: {label}",
  quoteOpen: "«",
  quoteClose: "»",
  outcomeLabels: {
    "Referral received": "Derivación recibida",
    "Referral received · reviewed by caseworker": "Derivación recibida, revisada por un gestor de casos",
  },
  facts: {
    liable_for_bill: {
      topic: "si la factura del council tax está a tu nombre",
      values: {
        true: "La factura del council tax está a tu nombre",
        false: "La factura del council tax no está a tu nombre",
      },
    },
    age_band: {
      topic: "tu grupo de edad",
      values: { working_age: "Estás en edad de trabajar", pension_age: "Estás en edad de jubilación" },
    },
    on_universal_credit: {
      topic: "si recibes Universal Credit",
      values: { true: "Recibes Universal Credit", false: "No recibes Universal Credit" },
    },
    adults_in_home: { topic: "cuántos adultos viven en tu casa", count: "Adultos que viven en tu casa: {n}" },
    income_dropped: {
      topic: "si tus ingresos han bajado",
      values: { true: "Tus ingresos han bajado", false: "Tus ingresos no han bajado" },
    },
    other_debts: {
      topic: "si tienes otras deudas",
      values: { true: "Tienes otras deudas", false: "No tienes otras deudas" },
    },
    uc_weeks_since_claim: {
      topic: "cuánto hace que solicitaste Universal Credit",
      count: "Semanas desde que solicitaste Universal Credit: {n}",
    },
    heard_from_council: {
      topic: "si has tenido noticias del ayuntamiento",
      values: {
        true: "Has tenido noticias del ayuntamiento",
        false: "No has tenido noticias del ayuntamiento",
      },
    },
  },
};

const ar: Strings = {
  caseRef: "مرجع الحالة",
  synthetic: "حالة غير حقيقية",
  scripted: "وضع مُعدّ مسبقًا",
  language: "اللغة",
  progress: "التقدّم",
  stepTell: "أخبرنا",
  stepCheck: "راجع",
  stepSent: "أُرسل",
  done: "تم",
  loading: "جارٍ التحميل",
  notFound: "لم يتم العثور على الحالة",
  notFoundHint: "تحقق من الرابط الذي وصلك وحاول مرة أخرى.",
  opening: "سجّل Demo Council دفعة واحدة غير مسدَّدة من ضريبة المجلس (council tax). أخبرني بما حدث وسأتحقق من المساعدة التي قد تنطبق.",
  openingOther: "أخبرني بما حدث وسأتحقق من المساعدة التي قد تنطبق.",
  safeLine: "مساعد Demo Council لا يطلب أبدًا كلمة مرور أو رمزًا أو دفع أي مبلغ.",
  you: "أنت",
  assistant: "المساعد",
  placeholder: "اكتب إجابتك",
  send: "إرسال",
  reply: "رد",
  sending: "جارٍ الإرسال",
  working: "أعمل على ذلك",
  newMessage: "رسالة جديدة",
  quickLabel: "إجابات سريعة",
  quick: {
    yes: { label: "نعم", send: "نعم" },
    no: { label: "لا", send: "لا" },
    unsure: { label: "لا أعرف", send: "لا أعرف" },
    justMe: { label: "أنا فقط", send: "أعيش وحدي" },
    two: { label: "اثنان", send: "نحن اثنان" },
    three: { label: "ثلاثة أو أكثر", send: "نحن ثلاثة" },
  },
  speak: "التحدث بدل الكتابة",
  stopSpeak: "إيقاف الاستماع",
  listening: "أستمع. راجع النص قبل الإرسال.",
  sendFailed: "لم تُرسَل الرسالة. نصّك ما زال هنا. اضغط إرسال مرة أخرى.",
  actionFailed: "لم تكتمل العملية. لم يُرسَل أي شيء. حاول مرة أخرى.",
  demoNote: "هذا عرض تجريبي. لا يرى هذا أي مجلس حقيقي.",
  consentTitle: "راجع هذا قبل إرساله",
  understoodTitle: "ما فهمته",
  understoodEmpty: "لم أدوّن شيئًا مما قلته بعد.",
  correctHint: "أرسل ردًا لتصحيح أي شيء.",
  wouldSendTitle: "ما سيُرسَل",
  inEnglishNote: "معروض بالإنجليزية كما سيستلمه المجلس.",
  include: "تضمين",
  more: "المزيد",
  less: "أقل",
  noneTicked: "اختر شيئًا واحدًا على الأقل للإرسال.",
  rule: "القاعدة",
  source: "المصدر",
  arrow: "↖",
  noPublishedRule: "وفق تقدير موظف المجلس، لا توجد قاعدة منشورة",
  councilDecides: "القرار للمجلس. لن يُرسَل أي شيء دون موافقتك.",
  notNow: "ليس الآن",
  correctLabel: "هل هناك شيء غير صحيح؟ أخبرني",
  declinedNote: "لم يُرسَل أي شيء. يمكنك متابعة الحديث معي هنا.",
  receiptHas: "حالتك الآن لدى Demo Council.",
  whatWasSent: "ما تم إرساله",
  itemWaiting: "بانتظار المراجعة",
  itemReviewed: "راجعه أحد موظفي الحالات",
  tlSent: "أُرسل إلى Demo Council",
  tlReview: "يراجعه أحد موظفي الحالات",
  tlReviewWaiting: "لم يُراجَع بعد.",
  tlReviewDone: "راجعه أحد موظفي الحالات.",
  tlDecide: "المجلس يقرّر",
  tlDecideNote: "لم يقرر أحد بعد.",
  tlDecideAfterReview: "طلبك الآن لدى فريق الإعانات في المجلس، وهو من يتخذ القرار. أي تحديث سيظهر في رسائلك.",
  handedNote: "سيتواصل معك أحد موظفي الحالات.",
  showConversation: "عرض محادثتنا",
  notSure: "غير متأكد: {label}",
  quoteOpen: "«",
  quoteClose: "»",
  outcomeLabels: {
    "Referral received": "تم استلام الإحالة",
    "Referral received · reviewed by caseworker": "تم استلام الإحالة، وراجعها أحد موظفي الحالات",
  },
  facts: {
    liable_for_bill: {
      topic: "هل فاتورة ضريبة المجلس باسمك",
      values: { true: "فاتورة ضريبة المجلس باسمك", false: "فاتورة ضريبة المجلس ليست باسمك" },
    },
    age_band: {
      topic: "فئتك العمرية",
      values: { working_age: "أنت في سن العمل", pension_age: "أنت في سن التقاعد" },
    },
    on_universal_credit: {
      topic: "هل تحصل على Universal Credit",
      values: { true: "تحصل على Universal Credit", false: "لا تحصل على Universal Credit" },
    },
    adults_in_home: { topic: "عدد البالغين في منزلك", count: "عدد البالغين الذين يعيشون في منزلك: {n}" },
    income_dropped: {
      topic: "هل انخفض دخلك",
      values: { true: "دخلك انخفض", false: "دخلك لم ينخفض" },
    },
    other_debts: {
      topic: "هل لديك ديون أخرى",
      values: { true: "لديك ديون أخرى", false: "ليست لديك ديون أخرى" },
    },
    uc_weeks_since_claim: {
      topic: "متى قدّمت طلب Universal Credit",
      count: "عدد الأسابيع منذ تقديمك طلب Universal Credit: {n}",
    },
    heard_from_council: {
      topic: "هل تواصل معك المجلس",
      values: { true: "تواصل معك المجلس", false: "لم يتواصل معك المجلس" },
    },
  },
};

export const STRINGS: Record<Lang, Strings> = { en, es, ar };

// The opening agent message is the empty state. The council-tax line is only true of a missed-instalment signal.
export function openingLine(t: Strings, signalType: Signal["type"]): string {
  return signalType === "missed_council_tax_instalment" ? t.opening : t.openingOther;
}

// Tappable answers for the question the agent is waiting on. Yes / No / not sure for the yes-or-no facts,
// household sizes for adults_in_home, and none where the person types a number.
export function quickRepliesFor(t: Strings, fact: FactKey | null): QuickReply[] {
  switch (fact) {
    case "liable_for_bill":
    case "on_universal_credit":
    case "heard_from_council":
    case "income_dropped":
    case "other_debts":
      return [t.quick.yes, t.quick.no, t.quick.unsure];
    case "adults_in_home":
      return [t.quick.justMe, t.quick.two, t.quick.three];
    default:
      return [];
  }
}

// Questions answered with a number: the field asks the phone for its number keys.
export function wantsNumber(fact: FactKey | null): boolean {
  return fact === "age_band" || fact === "uc_weeks_since_claim";
}

// The order facts are listed in under "What I understood".
const FACT_ORDER: ShownFactKey[] = [
  "liable_for_bill", "age_band", "on_universal_credit", "uc_weeks_since_claim",
  "adults_in_home", "income_dropped", "other_debts", "heard_from_council",
];

// One plain sentence for a fact, or null when it has no place on this screen (the council fact).
// Digits stay Western in every language.
export function factLabel(t: Strings, fact: Fact): string | null {
  if (fact.key === "council") return null;
  const words = t.facts[fact.key];
  if (!words) return null;
  if (fact.value === "unsure") return t.notSure.replace("{label}", words.topic);
  const raw = String(fact.value);
  const known = words.values?.[raw];
  if (known) return known;
  if (words.count && typeof fact.value !== "boolean" && raw.trim() !== "" && !Number.isNaN(Number(raw))) {
    return words.count.replace("{n}", raw);
  }
  return `${words.topic}: ${raw}`;
}

// What the person told the agent, in a steady order, ready to show back to them.
export function residentFacts(
  t: Strings,
  facts: Partial<Record<FactKey, Fact>>,
): { key: FactKey; label: string; quote: string | null }[] {
  const rows: { key: FactKey; label: string; quote: string | null }[] = [];
  for (const key of FACT_ORDER) {
    const fact = facts[key];
    if (!fact || fact.source !== "resident") continue;
    const label = factLabel(t, fact);
    if (label) rows.push({ key, label, quote: fact.quote?.trim() || null });
  }
  return rows;
}
