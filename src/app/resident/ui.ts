// Class names and motion values for the resident page, built only from the tokens in globals.css.
// Body text is 18px and is set once on the page root. A Tailwind size utility resets line-height on
// its own element, so each size here carries the Arabic line-height (1.7) with it.
export const LABEL = "text-xs rtl:leading-[1.7]";                              // 13px, sentence case
export const SMALL = "text-sm rtl:leading-[1.7]";                              // 15px
export const HEADING = "text-lg font-medium leading-[1.2] rtl:leading-[1.7]";  // 22px

// Buttons are paper on ink or ink on paper. 48px tall, 8px radius, no colour.
const BUTTON = "min-h-12 rounded-panel font-medium disabled:opacity-40";
export const BUTTON_INK = `${BUTTON} bg-ink px-4 text-paper-warm`;
export const BUTTON_ICON = `${BUTTON} w-12 bg-ink text-paper-warm`;  // the 48px send chevron
export const BUTTON_PAPER = `${BUTTON} border border-ink bg-paper-warm px-4 text-ink`;

// A plain muted tag: 3px radius, hairline border.
export const TAG = `rounded-chip border border-(--hairline) px-2 py-1 text-muted ${LABEL}`;

// Motion. EASE mirrors --ease in globals.css. Everything runs inside <MotionConfig reducedMotion="user">,
// so with reduced motion the movement is dropped and only a short fade is left.
export const EASE: [number, number, number, number] = [0.2, 0.8, 0.2, 1];
export const DURATION = 0.24;
export const STAGGER = 0.12;
export const RISE = { initial: { opacity: 0, y: 8 }, animate: { opacity: 1, y: 0 } };
