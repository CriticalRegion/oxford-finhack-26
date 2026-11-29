"use client";

import { useId, useRef, type ReactNode } from "react";
import { motion, useReducedMotion } from "motion/react";
import type { QuickReply, Strings } from "./strings";
import { LABEL, PILL, SOFT_SHADOW, SPRING, STAGGER } from "./ui";
import { useSpeech } from "./useSpeech";

// The send arrow. It points the way the text runs, so it mirrors in right-to-left.
function Arrow() {
  return (
    <svg viewBox="0 0 20 20" aria-hidden="true" className="size-5 rtl:-scale-x-100" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M4 10h12M11 5l5 5-5 5" />
    </svg>
  );
}

function Mic() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className="size-5 shrink-0" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
      <rect x="9" y="3" width="6" height="11" rx="3" />
      <path d="M5 11a7 7 0 0 0 14 0M12 18v3" />
    </svg>
  );
}

// Three bars that pulse while the microphone is open. Still bars with reduced motion.
function Pulse() {
  const still = useReducedMotion();
  return (
    <span aria-hidden="true" className="flex h-5 w-5 shrink-0 items-center justify-center gap-1">
      {[0, 1, 2].map((i) => (
        <motion.span
          key={i}
          className="h-4 w-1 rounded-full bg-current"
          animate={still ? undefined : { scaleY: [0.3, 1, 0.3] }}
          transition={{ duration: 0.9, repeat: Infinity, delay: i * 0.15, ease: "easeInOut" }}
        />
      ))}
    </span>
  );
}

// What to say when the microphone cannot be used, by the recogniser language. Kept here, beside the
// only place it shows. FAKE: the Spanish and Arabic are machine-written, not checked by a speaker.
const MIC_PROBLEM: Record<string, { blocked: string; unavailable: string }> = {
  "en-GB": {
    blocked: "The microphone is blocked for this page. Allow it in your browser, or type instead.",
    unavailable: "Voice input isn't working right now. You can type instead.",
  },
  "es-ES": {
    blocked: "El micrófono está bloqueado para esta página. Permítalo en su navegador o escriba su respuesta.",
    unavailable: "La entrada por voz no funciona ahora mismo. Puede escribir su respuesta.",
  },
  "ar-SA": {
    blocked: "الميكروفون محظور لهذه الصفحة. اسمح به في المتصفح أو اكتب إجابتك.",
    unavailable: "الإدخال الصوتي لا يعمل الآن. يمكنك كتابة إجابتك.",
  },
};

interface QuickProps {
  replies: QuickReply[];
  label: string;
  disabled: boolean;
  onPick: (text: string) => void;
}

// Tappable answers to the question the agent just asked: accent-outlined pills that slide in.
// Each one is sent as an ordinary turn.
export function QuickReplies({ replies, label, disabled, onPick }: QuickProps) {
  return (
    <div role="group" aria-label={label} className="mb-2 flex flex-wrap gap-2 px-1">
      {replies.map((reply, i) => (
        <motion.button
          key={reply.send}
          type="button"
          disabled={disabled}
          initial={{ opacity: 0, x: 24 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ ...SPRING, delay: i * STAGGER }}
          whileTap={{ scale: 0.95 }}
          onClick={() => onPick(reply.send)}
          className={PILL}
        >
          {reply.label}
        </motion.button>
      ))}
    </div>
  );
}

interface Props {
  value: string;
  onChange: (value: string) => void;
  onSend: () => void;
  disabled: boolean;
  t: Strings;
  speechLang: string;  // en-GB, es-ES or ar-SA
  numeric?: boolean;   // the question wants a number: ask the phone for its number keys
  label?: string;
  error?: ReactNode;   // shown directly under the bar
}

// The message bar: a floating rounded field with a round accent send button. Enter sends, Shift+Enter
// makes a new line. The microphone appears only where the browser can do speech recognition; what it
// hears goes into the field to be checked before sending.
export function Composer({ value, onChange, onSend, disabled, t, speechLang, numeric, label, error }: Props) {
  const id = useId();
  const typedBeforeSpeaking = useRef("");
  const speech = useSpeech(speechLang, (heard) => {
    onChange([typedBeforeSpeaking.current, heard].filter(Boolean).join(" "));
  });

  function toggleSpeech() {
    if (speech.listening) {
      speech.stop();
    } else {
      typedBeforeSpeaking.current = value.trim();
      speech.start();
    }
  }

  function submit() {
    if (disabled || !value.trim()) return;
    if (speech.listening) speech.stop();
    onSend();
  }

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        submit();
      }}
    >
      {label && (
        <label htmlFor={id} className="mb-2 block px-1 font-medium">
          {label}
        </label>
      )}
      <div className={`flex items-end gap-1 rounded-[28px] border border-(--hairline) bg-white p-1 focus-within:border-(--r-accent) ${SOFT_SHADOW}`}>
        <textarea
          id={id}
          rows={1}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
              e.preventDefault();
              submit();
            }
          }}
          disabled={disabled}
          placeholder={t.placeholder}
          aria-label={label ? undefined : t.placeholder}
          dir={value ? "auto" : undefined}
          inputMode={numeric ? "numeric" : undefined}
          enterKeyHint="send"
          autoComplete="off"
          className="field-sizing-content max-h-40 min-h-11 disabled:max-h-11 disabled:overflow-hidden min-w-0 flex-1 resize-none bg-transparent px-3 py-2 text-ink placeholder:text-muted disabled:text-muted"
        />
        {speech.supported && (
          <motion.button
            type="button"
            whileTap={{ scale: 0.9 }}
            onClick={toggleSpeech}
            disabled={disabled}
            aria-pressed={speech.listening}
            aria-label={speech.listening ? t.stopSpeak : t.speak}
            title={speech.listening ? t.stopSpeak : t.speak}
            className={`flex size-11 shrink-0 items-center justify-center rounded-full disabled:opacity-40 ${
              speech.listening ? "bg-ink text-paper-warm" : "bg-(--r-accent-soft) text-ink"
            }`}
          >
            {speech.listening ? <Pulse /> : <Mic />}
          </motion.button>
        )}
        <motion.button
          type="submit"
          whileTap={{ scale: 0.88 }}
          transition={SPRING}
          disabled={disabled || !value.trim()}
          aria-label={t.send}
          className="flex size-11 shrink-0 items-center justify-center rounded-full bg-(--r-accent) text-white disabled:opacity-40"
        >
          <Arrow />
        </motion.button>
      </div>

      {error}

      {speech.problem && !speech.listening && (
        <p role="alert" className={`mt-2 px-3 text-center ${LABEL}`}>
          {(MIC_PROBLEM[speechLang] ?? MIC_PROBLEM["en-GB"])[speech.problem]}
        </p>
      )}

      <p role={speech.listening ? "status" : undefined} className={`mt-2 px-3 text-center text-muted ${LABEL}`}>
        {speech.listening ? t.listening : t.demoNote}
      </p>
    </form>
  );
}
