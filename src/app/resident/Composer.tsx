"use client";

import { useId, useRef, type ReactNode } from "react";
import type { Strings } from "./strings";
import { BUTTON_ICON, BUTTON_INK, BUTTON_PAPER, LABEL, SMALL } from "./ui";
import { useSpeech } from "./useSpeech";

interface Props {
  value: string;
  onChange: (value: string) => void;
  onSend: () => void;
  disabled: boolean;
  t: Strings;
  speechLang: string;  // en-GB, es-ES or ar-SA
  label?: string;
  sendText?: string;   // a worded button ("Reply"); without it the button is the send chevron
  error?: ReactNode;   // shown directly under the input
}

// The send chevron. It points the way the text runs, so it mirrors in right-to-left.
function Chevron() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className="size-6 rtl:-scale-x-100" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M9 5l7 7-7 7" />
    </svg>
  );
}

// The message box: Enter sends, Shift+Enter makes a new line. "Speak instead" appears only where the
// browser can do speech recognition; what it hears goes into the box to be checked before sending.
export function Composer({ value, onChange, onSend, disabled, t, speechLang, label, sendText, error }: Props) {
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
            className={`shrink-0 ${BUTTON_PAPER} ${SMALL}`}
          >
            {speech.listening ? t.stopSpeak : t.speak}
          </button>
        )}
        <p role={speech.listening ? "status" : undefined} className={`text-muted ${LABEL}`}>
          {speech.listening ? t.listening : t.demoNote}
        </p>
      </div>
    </form>
  );
}
