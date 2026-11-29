// Copy added in design revision 2 and for "Your plan": the opening screen, the assistant's status line,
// the help tray, and the do-it-yourself steps.
// FAKE: Spanish and Arabic are plain translations; have a native speaker read them before the pitch.
// Wording rules are unchanged: "may apply", "the council decides", never a promise of an outcome.
// A do-it-yourself step is a suggestion the person may follow, not something they will get.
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
  stepPlan: string;        // the third step of the rail, and the name of the last screen
  diyTitle: string;
  diyNote: string;
  diyMarker: string;       // the small marker on a do-it-yourself pill in the help tray
  nothingToSend: string;
  alsoYourself: string;
  notSent: string;
  officialSource: string;
  nextTitle: string;
  inEnglish: string | null;  // beside step text the server wrote in English
  // The council inbox: messages the council sent, and reporting a suspicious one.
  inboxTitle: string;
  inboxNew: string;        // follows the unread count in the button's spoken label: "2 new"
  inboxOpen: string;
  inboxClose: string;
  inboxKinds: Record<"reminder" | "scam_warning" | "note", string>;
  inboxSentBy: Record<"schedule" | "caseworker", string>;
  inboxEmpty: string;
  inboxNeverAsks: string;
  reportTitle: string;
  reportLabel: string;
  reportButton: string;
  reportDone: string;
  reportFailed: string;
  reportedTitle: string;
  checkLink: string;       // the link to /check
  dashboard: string;       // the link back to /home/[caseId]
  backToDashboard: string;
  sentLead: string;        // said to the resident, above the requests written for the council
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
  helpOne: "way we may be able to help, found so far",
  helpMany: "ways we may be able to help, found so far",
  helpChecking: "Checking what may apply",
  checkingMore: "Still checking {n}",
  helpTitle: "Help that may apply",
  sendToCouncil: "Send to Demo Council",
  changeLanguage: "Change language",
  stepPlan: "Your plan",
  diyTitle: "Do this yourself today",
  diyNote: "Nothing here is sent to the council. These are steps you can take yourself.",
  diyMarker: "do it yourself",
  nothingToSend: "Nothing needed to go to the council.",
  alsoYourself: "You can also do these yourself today",
  notSent: "Not sent to the council",
  officialSource: "Official source",
  nextTitle: "What happens next",
  inEnglish: null,
  inboxTitle: "Messages from Demo Council",
  inboxNew: "new",
  inboxOpen: "Open",
  inboxClose: "Close",
  inboxKinds: { reminder: "Payment reminder", scam_warning: "Scam warning", note: "Note from the council" },
  inboxSentBy: { schedule: "Sent automatically", caseworker: "Sent by a caseworker" },
  inboxEmpty: "No messages yet.",
  inboxNeverAsks: "Demo Council will never ask for a password, a code or a payment in a message.",
  reportTitle: "Got a message you're not sure about?",
  reportLabel: "Paste or type the message you received",
  reportButton: "Report to Demo Council",
  reportDone: "Reported. A caseworker will check it. If it is a scam, Demo Council warns everyone.",
  reportFailed: "That didn't send. Your text is still here. Try again.",
  reportedTitle: "You reported",
  checkLink: "Check what help applies",
  dashboard: "Dashboard",
  backToDashboard: "Back to your dashboard",
  sentLead: "This is what we would ask Demo Council to look at for you. The wording below is written for the caseworker who reads it.",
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
  helpOne: "forma en que podríamos ayudar, por ahora",
  helpMany: "formas en que podríamos ayudar, por ahora",
  helpChecking: "Comprobando qué podría aplicarse",
  checkingMore: "Aún comprobando {n}",
  helpTitle: "Ayudas que podrían aplicarse",
  sendToCouncil: "Enviar a Demo Council",
  changeLanguage: "Cambiar idioma",
  stepPlan: "Tu plan",
  diyTitle: "Haz esto por tu cuenta hoy",
  diyNote: "Nada de esto se envía al ayuntamiento. Son pasos que puedes dar por tu cuenta.",
  diyMarker: "por tu cuenta",
  nothingToSend: "No hacía falta enviar nada al ayuntamiento.",
  alsoYourself: "También puedes hacer esto por tu cuenta hoy",
  notSent: "No se envía al ayuntamiento",
  officialSource: "Fuente oficial",
  nextTitle: "Qué pasa ahora",
  inEnglish: "Se muestra en inglés.",
  inboxTitle: "Mensajes de Demo Council",
  inboxNew: "nuevos",
  inboxOpen: "Abrir",
  inboxClose: "Cerrar",
  inboxKinds: { reminder: "Recordatorio de pago", scam_warning: "Aviso de estafa", note: "Nota del ayuntamiento" },
  inboxSentBy: { schedule: "Enviado automáticamente", caseworker: "Enviado por un gestor de casos" },
  inboxEmpty: "Todavía no hay mensajes.",
  inboxNeverAsks: "Demo Council nunca te pedirá una contraseña, un código ni un pago en un mensaje.",
  reportTitle: "¿Has recibido un mensaje que te genera dudas?",
  reportLabel: "Pega o escribe el mensaje que recibiste",
  reportButton: "Informar a Demo Council",
  reportDone: "Notificado. Un gestor de casos lo comprobará. Si es una estafa, Demo Council avisa a todo el mundo.",
  reportFailed: "No se ha enviado. Tu texto sigue aquí. Inténtalo de nuevo.",
  reportedTitle: "Lo que has notificado",
  checkLink: "Comprueba qué ayudas se aplican",
  dashboard: "Panel",
  backToDashboard: "Volver a tu panel",
  sentLead: "Esto es lo que pediríamos a Demo Council que revise por ti. El texto de abajo está escrito para la persona del ayuntamiento que lo lee.",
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
  helpOne: "طريقة قد نساعد بها حتى الآن",
  helpMany: "طرق قد نساعد بها حتى الآن",
  helpChecking: "أتحقق مما قد ينطبق",
  checkingMore: "ما زلت أتحقق من {n}",
  helpTitle: "مساعدة قد تنطبق",
  sendToCouncil: "إرسال إلى Demo Council",
  changeLanguage: "تغيير اللغة",
  stepPlan: "خطتك",
  diyTitle: "افعل هذا بنفسك اليوم",
  diyNote: "لا يُرسَل شيء من هذا إلى المجلس. هذه خطوات يمكنك القيام بها بنفسك.",
  diyMarker: "بنفسك",
  nothingToSend: "لم تكن هناك حاجة لإرسال شيء إلى المجلس.",
  alsoYourself: "يمكنك أيضًا القيام بهذه الأمور بنفسك اليوم",
  notSent: "لا يُرسَل إلى المجلس",
  officialSource: "المصدر الرسمي",
  nextTitle: "ما الذي سيحدث بعد ذلك",
  inEnglish: "معروض بالإنجليزية.",
  inboxTitle: "رسائل من Demo Council",
  inboxNew: "جديدة",
  inboxOpen: "فتح",
  inboxClose: "إغلاق",
  inboxKinds: { reminder: "تذكير بالدفع", scam_warning: "تحذير من احتيال", note: "ملاحظة من المجلس" },
  inboxSentBy: { schedule: "أُرسلت تلقائيًا", caseworker: "أرسلها أحد موظفي الحالات" },
  inboxEmpty: "لا توجد رسائل بعد.",
  inboxNeverAsks: "لن يطلب Demo Council أبدًا كلمة مرور أو رمزًا أو دفع أي مبلغ في رسالة.",
  reportTitle: "هل وصلتك رسالة لست متأكدًا منها؟",
  reportLabel: "الصق أو اكتب الرسالة التي وصلتك",
  reportButton: "إبلاغ Demo Council",
  reportDone: "تم الإبلاغ. سيتحقق منها أحد موظفي الحالات. إذا كانت احتيالًا، يحذّر Demo Council الجميع.",
  reportFailed: "لم يُرسَل البلاغ. نصّك ما زال هنا. حاول مرة أخرى.",
  reportedTitle: "ما أبلغت عنه",
  checkLink: "تحقّق من المساعدة التي تنطبق",
  dashboard: "لوحتي",
  backToDashboard: "العودة إلى لوحتك",
  sentLead: "هذا ما سنطلب من Demo Council النظر فيه من أجلك. النص أدناه مكتوب للموظف الذي يقرؤه.",
};

export const COPY: Record<Lang, Copy> = { en, es, ar };
