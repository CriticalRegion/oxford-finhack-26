"use client";

import { useId, useRef, type ReactNode } from "react";
import { motion, useReducedMotion } from "motion/react";
import type { QuickReply, Strings } from "./strings";
import { BUTTON_ICON, BUTTON_INK, BUTTON_PAPER, LABEL, RISE, SMALL } from "./ui";
import { useSpeech } from "./useSpeech";

// The send chevron. It points the way the text runs, so it mirrors in right-to-left.
function Chevron() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className="size-6 rtl:-scale-x-100" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M9 5l7 7-7 7" />
    </svg>
  );
}

function Mic() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className="size-5 shrink-0" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <rect x="9" y="3" width="6" height="11" rx="3" />
      <path d="M5 11a7 7 0 0 0 14 0M12 18v3" />
    </svg>
  );
}

// Three ink bars that pulse while the microphone is open. Still bars with reduced motion.
function Pulse() {
  const still = useReducedMotion();
  return (
    <span aria-hidden="true" className="flex h-5 w-5 shrink-0 items-center justify-center gap-1">
      {[0, 1, 2].map((i) => (
        <motion.span
          key={i}
          className="h-4 w-1 bg-current"
          animate={still ? undefined : { scaleY: [0.3, 1, 0.3] }}
          transition={{ duration: 0.9, repeat: Infinity, delay: i * 0.15, ease: "easeInOut" }}
        />
      ))}
    </span>
  );
}

interface QuickProps {
  replies: QuickReply[];
  label: string;
  disabled: boolean;
  onPick: (text: string) => void;
}

// Tappable answers to the question the agent just asked. Each one is sent as an ordinary turn.
export function QuickReplies({ replies, label, disabled, onPick }: QuickProps) {
  return (
    <motion.div {...RISE} role="group" aria-label={label} className="mb-3 flex flex-wrap gap-2">
      {replies.map((reply) => (
        <button key={reply.send} type="button" disabled={disabled} onClick={() => onPick(reply.send)} className={BUTTON_PAPER}>
          {reply.label}
        </button>
      ))}
    </motion.div>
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
  sendText?: string;   // a worded button ("Reply"); without it the button is the send chevron
  error?: ReactNode;   // shown directly under the input
}

// The message box: Enter sends, Shift+Enter makes a new line. "Speak instead" appears only where the
// browser can do speech recognition; what it hears goes into the box to be checked before sending.
export function Composer({ value, onChange, onSend, disabled, t, speechLang, numeric, label, sendText, error }: Props) {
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
        <label htmlFor={id} className="mb-2 block font-medium">
          {label}
        </label>
      )}
      <div className="flex items-end gap-2">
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
          className="field-sizing-content max-h-48 min-h-12 min-w-0 flex-1 resize-none rounded-panel border border-ink bg-paper-warm px-3 py-2 text-ink placeholder:text-muted disabled:text-muted"
        />
        <button
          type="submit"
          disabled={disabled || !value.trim()}
          aria-label={sendText ? undefined : t.send}
          className={`flex shrink-0 items-center justify-center ${sendText ? BUTTON_INK : BUTTON_ICON}`}
        >
          {sendText ?? <Chevron />}
        </button>
      </div>

      {error}

      <div className="mt-2 flex items-center gap-3">
        {speech.supported && (
          <button
            type="button"
            onClick={toggleSpeech}
            disabled={disabled}
            aria-pressed={speech.listening}
            className={`flex shrink-0 items-center gap-2 ${BUTTON_PAPER} ${SMALL}`}
          >
            {speech.listening ? <Pulse /> : <Mic />}
            <span>{speech.listening ? t.stopSpeak : t.speak}</span>
          </button>
        )}
        <p role={speech.listening ? "status" : undefined} className={`text-muted ${LABEL}`}>
          {speech.listening ? t.listening : t.demoNote}
        </p>
      </div>
    </form>
  );
}
