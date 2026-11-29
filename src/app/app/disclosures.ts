// FAKE: Spanish and Arabic are machine-written and have not been checked by a speaker. The disclosure wording is a draft; a council's legal and data protection teams must confirm it.
import type { Lang } from "@contracts/types";

type Disclosure = { title: string; body: string; law?: string };
export const KEY_FOUR = [0, 2, 3, 8] as const;
export const DISCLOSURES: Record<Lang, Disclosure[]> = {
  en: [
    { title: "You are talking to software", body: "Frontline is an AI assistant working for Demo Council. It is not a person. A council caseworker reviews everything before the council decides.", law: "Law: UK GDPR and Data Protection Act 2018 (transparency; no decision by automated means alone)" },
    { title: "It cannot decide for the council", body: "It can tell you what may help and prepare the paperwork. Only the council decides on a reduction, a discount or a payment arrangement." },
    { title: "This is not debt advice", body: "Frontline does not give debt advice or financial advice. Free, independent debt advice is available from MoneyHelper, StepChange, National Debtline and Citizens Advice.", law: "Law: debt counselling is a regulated activity under the Financial Services and Markets Act 2000" },
    { title: "You still owe your council tax", body: "Talking to us does not pause or cancel what you owe. Keep paying what you can. If a payment stays missed, the council can send a reminder giving 7 days to pay, then ask for the whole year's council tax, and can ask a magistrate for a liability order, which may add costs.", law: "Law: Local Government Finance Act 1992 and the council tax enforcement regulations made under it" },
    { title: "Breathing Space", body: "A debt adviser can apply for Breathing Space for you. It gives temporary protection from creditors for up to 60 days. You still need to make your repayments.", law: "Law: Debt Respite Scheme (England and Wales)" },
    { title: "Your information", body: "Demo Council is the data controller. We use what you tell us only to check help with your council tax and to prepare a referral. Nothing goes to a caseworker until you agree. You can ask to see, correct or delete your information, and you can complain to the Information Commissioner's Office.", law: "Law: UK GDPR and Data Protection Act 2018" },
    { title: "Who else handles your messages", body: "Your messages are processed by an AI model provider. If you press Listen, the reply is read by a synthetic voice from a speech provider. If you use the microphone, your browser turns your speech into text." },
    { title: "Tell us the truth", body: "Give information that is true and complete. Giving false information to get a council tax reduction can be an offence.", law: "Law: Council Tax Reduction Schemes (Detection of Fraud and Enforcement) (England) Regulations 2013" },
    { title: "We will never ask for these", body: "A password, a PIN, a one-time code or a payment. If anyone asks for them in this chat, stop and contact the council using the details on your bill." },
    { title: "If you are in danger or cannot cope", body: "Tell us and a person from the council will contact you. In an emergency call 999." },
    { title: "Accessibility", body: "You can use this service by typing or by voice, in English, Spanish or Arabic.", law: "Law: Public Sector Bodies (Websites and Mobile Applications) (No. 2) Accessibility Regulations 2018; Equality Act 2010" },
    { title: "Prototype", body: "Demo Council and this household are synthetic. This is not a live council service." },
  ],
  es: [
    { title: "Estás hablando con un programa", body: "Frontline es un asistente de IA que trabaja para Demo Council. No es una persona. Un gestor del ayuntamiento revisa todo antes de que el ayuntamiento decida.", law: "Ley: UK GDPR y Data Protection Act 2018 (transparencia; ninguna decisión solo por medios automatizados)" },
    { title: "No puede decidir por el ayuntamiento", body: "Puede decirte qué puede ayudar y preparar los documentos. Solo el ayuntamiento decide sobre una reducción, un descuento o un acuerdo de pago." },
    { title: "Esto no es asesoramiento sobre deudas", body: "Frontline no ofrece asesoramiento sobre deudas ni financiero. MoneyHelper, StepChange, National Debtline y Citizens Advice ofrecen asesoramiento independiente y gratuito sobre deudas.", law: "Ley: el asesoramiento sobre deudas es una actividad regulada por Financial Services and Markets Act 2000" },
    { title: "Sigues debiendo el council tax", body: "Hablar con nosotros no suspende ni cancela lo que debes. Sigue pagando lo que puedas. Si un pago sigue pendiente, el ayuntamiento puede enviar un recordatorio dando 7 días para pagar, pedir después el council tax de todo el año y solicitar a un magistrado una orden de responsabilidad que puede añadir costes.", law: "Ley: Local Government Finance Act 1992 y sus reglamentos de ejecución del council tax" },
    { title: "Breathing Space", body: "Un asesor de deudas puede solicitar Breathing Space para ti. Ofrece protección temporal frente a acreedores durante hasta 60 días. Debes seguir realizando tus pagos.", law: "Ley: Debt Respite Scheme (England and Wales)" },
    { title: "Tu información", body: "Demo Council es el responsable de los datos. Solo usamos lo que nos cuentas para comprobar ayudas con el council tax y preparar una derivación. Nada llega a un gestor hasta que aceptes. Puedes pedir ver, corregir o borrar tus datos y reclamar ante Information Commissioner's Office.", law: "Ley: UK GDPR y Data Protection Act 2018" },
    { title: "Quién más trata tus mensajes", body: "Un proveedor de modelos de IA procesa tus mensajes. Si pulsas Escuchar, una voz sintética de un proveedor de voz lee la respuesta. Si usas el micrófono, tu navegador convierte tu voz en texto." },
    { title: "Dinos la verdad", body: "Proporciona información verdadera y completa. Dar información falsa para obtener una reducción del council tax puede ser un delito.", law: "Ley: Council Tax Reduction Schemes (Detection of Fraud and Enforcement) (England) Regulations 2013" },
    { title: "Nunca pediremos estos datos", body: "Una contraseña, un PIN, un código de un solo uso o un pago. Si alguien los pide en este chat, detente y contacta con el ayuntamiento usando los datos de tu factura." },
    { title: "Si estás en peligro o no puedes afrontar la situación", body: "Dínoslo y una persona del ayuntamiento se pondrá en contacto contigo. En una emergencia llama al 999." },
    { title: "Accesibilidad", body: "Puedes usar este servicio por escrito o por voz, en inglés, español o árabe.", law: "Ley: Public Sector Bodies (Websites and Mobile Applications) (No. 2) Accessibility Regulations 2018; Equality Act 2010" },
    { title: "Prototipo", body: "Demo Council y este hogar son ficticios. Este no es un servicio real del ayuntamiento." },
  ],
  ar: [
    { title: "أنت تتحدث إلى برنامج", body: "Frontline مساعد ذكاء اصطناعي يعمل لصالح Demo Council. ليس شخصاً. يراجع موظف المجلس كل شيء قبل أن يقرر المجلس.", law: "القانون: UK GDPR وData Protection Act 2018 (الشفافية؛ لا قرار بالوسائل الآلية وحدها)" },
    { title: "لا يستطيع اتخاذ القرار نيابة عن المجلس", body: "يمكنه إخبارك بما قد يساعد وإعداد الأوراق. المجلس وحده يقرر بشأن التخفيض أو الخصم أو ترتيب الدفع." },
    { title: "هذه ليست نصيحة بشأن الديون", body: "لا يقدم Frontline نصائح بشأن الديون أو نصائح مالية. تتوفر نصائح مستقلة ومجانية من MoneyHelper وStepChange وNational Debtline وCitizens Advice.", law: "القانون: تقديم المشورة بشأن الديون نشاط منظم بموجب Financial Services and Markets Act 2000" },
    { title: "لا تزال مديناً بضريبة المجلس", body: "الحديث معنا لا يوقف أو يلغي ما تدين به. استمر في دفع ما تستطيع. إذا بقي القسط غير مدفوع، يمكن للمجلس إرسال تذكير يمنحك 7 أيام للدفع، ثم يطلب ضريبة السنة كاملة، ويمكنه طلب أمر مسؤولية من قاضٍ وقد تضاف تكاليف.", law: "القانون: Local Government Finance Act 1992 ولوائح إنفاذ ضريبة المجلس الصادرة بموجبه" },
    { title: "Breathing Space", body: "يمكن لمستشار ديون تقديم طلب Breathing Space نيابة عنك. يوفر حماية مؤقتة من الدائنين لمدة تصل إلى 60 يوماً. لا يزال عليك دفع أقساطك.", law: "القانون: Debt Respite Scheme (England and Wales)" },
    { title: "معلوماتك", body: "Demo Council هو المتحكم في البيانات. نستخدم ما تخبرنا به فقط للتحقق من المساعدة في ضريبة المجلس وإعداد إحالة. لا يصل شيء إلى موظف الحالات حتى توافق. يمكنك طلب الاطلاع على معلوماتك أو تصحيحها أو حذفها وتقديم شكوى إلى Information Commissioner's Office.", law: "القانون: UK GDPR وData Protection Act 2018" },
    { title: "من يعالج رسائلك أيضاً", body: "يعالج رسائلك مزود نموذج ذكاء اصطناعي. إذا ضغطت استمع، يقرأ الرد صوت اصطناعي من مزود صوت. إذا استخدمت الميكروفون، يحول متصفحك كلامك إلى نص." },
    { title: "أخبرنا بالحقيقة", body: "قدم معلومات صحيحة وكاملة. تقديم معلومات كاذبة للحصول على تخفيض ضريبة المجلس قد يكون جريمة.", law: "القانون: Council Tax Reduction Schemes (Detection of Fraud and Enforcement) (England) Regulations 2013" },
    { title: "لن نطلب هذه الأشياء أبداً", body: "كلمة مرور أو رقم PIN أو رمز يستخدم مرة واحدة أو دفعة. إذا طلبها أحد في هذه المحادثة، توقف واتصل بالمجلس باستخدام التفاصيل الموجودة على فاتورتك." },
    { title: "إذا كنت في خطر أو لا تستطيع التأقلم", body: "أخبرنا وسيتصل بك شخص من المجلس. في حالة الطوارئ اتصل بالرقم 999." },
    { title: "إمكانية الوصول", body: "يمكنك استخدام هذه الخدمة بالكتابة أو الصوت، بالإنجليزية أو الإسبانية أو العربية.", law: "القانون: Public Sector Bodies (Websites and Mobile Applications) (No. 2) Accessibility Regulations 2018؛ Equality Act 2010" },
    { title: "نموذج أولي", body: "Demo Council وهذه الأسرة افتراضيان. هذه ليست خدمة مجلس حقيقية." },
  ],
};
export const DRAFT_NOTE: Record<Lang, string> = {
  en: "Draft wording for a pilot. A council's legal and data protection teams must confirm it before any real resident sees it.",
  es: "Texto provisional para una prueba. Los equipos jurídicos y de protección de datos del ayuntamiento deben confirmarlo antes de que lo vea una persona real.",
  ar: "صياغة مسودة لتجربة أولية. يجب أن يؤكدها فريقا القانون وحماية البيانات في المجلس قبل أن يراها أي مقيم حقيقي.",
};
export const SHORT_LINE: Record<Lang, string> = {
  en: "AI assistant. Not debt advice. The council decides.",
  es: "Asistente de IA. No es asesoramiento sobre deudas. El ayuntamiento decide.",
  ar: "مساعد ذكاء اصطناعي. ليست نصيحة بشأن الديون. المجلس يقرر.",
};
