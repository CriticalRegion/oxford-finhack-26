// Copy added in design revision 2: the opening screen, the assistant's status line, the help tray.
// FAKE: Spanish and Arabic are plain translations; have a native speaker read them before the pitch.
// Wording rules are unchanged: "may apply", "the council decides", never a promise of an outcome.
import type { Lang } from "@contracts/types";

// Shown only around the device frame on a laptop. FAKE: "Demo Council" is fictional.
export const WORDMARK = "Frontline";
export const FRAME_CAPTION = "Resident view · Demo Council · synthetic case";

export interface Copy {
  assistantName: string;
  ready: string;
  reading: string;    // step 1 of every turn
  checking: string;   // step 2 of every turn
  headline: string;
  reassure: [string, string, string];
  startersTitle: string;
  starters: [string, string, string, string];  // sent exactly as written
  helpOne: string;    // follows the count: "1 kind of help may apply"
  helpMany: string;
  helpChecking: string;
  checkingMore: string;  // {n} is replaced
  helpTitle: string;
  sendToCouncil: string;
  changeLanguage: string;
}

const en: Copy = {
  assistantName: "Demo Council assistant",
  ready: "Ready",
  reading: "Reading your message",
  checking: "Checking the council's rules",
  headline: "Let's sort out your council tax",
  reassure: [
    "It never asks for a password, a code or a payment",
    "You choose what is sent",
    "A caseworker reviews it and the council decides",
  ],
  startersTitle: "Start with one of these, or type your own",
  starters: ["My hours were cut", "I lost my job", "My partner moved out", "I'm not sure why I got this"],
  helpOne: "kind of help may apply",
  helpMany: "kinds of help may apply",
  helpChecking: "Checking what may apply",
  checkingMore: "Checking {n} more",
  helpTitle: "Help that may apply",
  sendToCouncil: "Send to Demo Council",
  changeLanguage: "Change language",
};

const es: Copy = {
  assistantName: "Asistente de Demo Council",
  ready: "Listo",
  reading: "Leyendo tu mensaje",
  checking: "Comprobando las normas del ayuntamiento",
  headline: "Vamos a resolver tu council tax",
  reassure: [
    "Nunca pide una contraseña, un código ni un pago",
    "Tú eliges lo que se envía",
    "Un gestor de casos lo revisa y el ayuntamiento decide",
  ],
  startersTitle: "Empieza con una de estas o escribe la tuya",
  starters: ["Me redujeron las horas", "Perdí mi trabajo", "Mi pareja se fue de casa", "No sé por qué recibí esto"],
  helpOne: "tipo de ayuda podría aplicarse",
  helpMany: "tipos de ayuda podrían aplicarse",
  helpChecking: "Comprobando qué podría aplicarse",
  checkingMore: "Comprobando {n} más",
  helpTitle: "Ayudas que podrían aplicarse",
  sendToCouncil: "Enviar a Demo Council",
  changeLanguage: "Cambiar idioma",
};

const ar: Copy = {
  assistantName: "مساعد Demo Council",
  ready: "جاهز",
  reading: "أقرأ رسالتك",
  checking: "أتحقق من قواعد المجلس",
  headline: "لنرتّب أمر ضريبة المجلس",
  reassure: [
    "لا يطلب أبدًا كلمة مرور أو رمزًا أو دفع أي مبلغ",
    "أنت من يختار ما يُرسَل",
    "يراجعه أحد موظفي الحالات والقرار للمجلس",
  ],
  startersTitle: "ابدأ بإحدى هذه العبارات أو اكتب ما تريد",
  starters: ["ساعات عملي خُفّضت", "فقدت عملي", "زوجي غادر المنزل", "لا أعرف لماذا وصلني هذا"],
  helpOne: "نوع من المساعدة قد ينطبق",
  helpMany: "أنواع من المساعدة قد تنطبق",
  helpChecking: "أتحقق مما قد ينطبق",
  checkingMore: "أتحقق من {n} أخرى",
  helpTitle: "مساعدة قد تنطبق",
  sendToCouncil: "إرسال إلى Demo Council",
  changeLanguage: "تغيير اللغة",
};

export const COPY: Record<Lang, Copy> = { en, es, ar };
