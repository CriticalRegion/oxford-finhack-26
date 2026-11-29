// Class names and motion values for the resident page (design revision 2).
// Ink, paper and the status colours come from globals.css; the one brand accent is --r-accent, set in
// resident.module.css. Body text is 18px, set once on the page root. A Tailwind size utility resets
// line-height on its own element, so each size here carries the Arabic line-height with it.
export const LABEL = "text-xs rtl:leading-[1.7]";                              // 13px
export const SMALL = "text-sm rtl:leading-[1.7]";                              // 15px
export const HEADING = "text-lg font-medium leading-[1.2] rtl:leading-[1.7]";  // 22px
export const DISPLAY = "text-xl font-medium leading-[1.15] tracking-[-0.01em] rtl:leading-[1.5] rtl:tracking-normal"; // 28px

// A white card: hairline border and one soft shadow.
export const SOFT_SHADOW = "shadow-[0_1px_2px_rgba(12,22,38,0.05),0_8px_24px_rgba(12,22,38,0.07)]";
export const CARD = `border border-(--hairline) bg-white ${SOFT_SHADOW}`;

// The primary action is the accent; everything else is quiet.
export const BUTTON_ACCENT = "min-h-12 rounded-full bg-(--r-accent) px-6 font-medium text-white disabled:opacity-40";
export const BUTTON_QUIET = "min-h-12 rounded-full px-4 font-medium text-ink disabled:opacity-40";
export const PILL = `min-h-11 rounded-full border border-(--r-accent) bg-white px-4 font-medium text-(--r-accent) disabled:opacity-40 ${SMALL}`;
export const PILL_TAG = `rounded-full border border-(--hairline) bg-white px-2 py-1 text-muted ${LABEL}`;

// Motion. Springs for things that arrive; everything runs inside <MotionConfig reducedMotion="user">,
// so with reduced motion the movement is dropped and only a fade is left.
export const SPRING = { type: "spring" as const, stiffness: 420, damping: 30, mass: 0.8 };
export const SPRING_SOFT = { type: "spring" as const, stiffness: 240, damping: 28 };
export const EASE: [number, number, number, number] = [0.2, 0.8, 0.2, 1];
export const STAGGER = 0.09;
export const POP = { initial: { opacity: 0, y: 14, scale: 0.96 }, animate: { opacity: 1, y: 0, scale: 1 }, transition: SPRING };

export type Phase = "ready" | "reading" | "checking";

// Kept as they were before design revision 2: the cafe page (src/app/cafe) imports these.
const BUTTON = "min-h-12 rounded-panel font-medium disabled:opacity-40";
export const BUTTON_INK = `${BUTTON} bg-ink px-4 text-paper-warm`;
export const BUTTON_PAPER = `${BUTTON} border border-ink bg-paper-warm px-4 text-ink`;
export const TAG = `rounded-chip border border-(--hairline) px-2 py-1 text-muted ${LABEL}`;
