"use client";

import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";

// The Web Speech API is not in every TypeScript DOM lib, so the small part used here is typed by hand.
interface SpeechAlternative { transcript: string }
interface SpeechResult { [index: number]: SpeechAlternative | undefined }
interface SpeechResultList { readonly length: number; [index: number]: SpeechResult | undefined }
interface SpeechEvent { results: SpeechResultList }
interface SpeechRec {
  lang: string;
  interimResults: boolean;
  continuous: boolean;
  onresult: ((event: SpeechEvent) => void) | null;
  onerror: (() => void) | null;
  onend: (() => void) | null;
  start(): void;
  stop(): void;
  abort(): void;
}
type SpeechRecCtor = new () => SpeechRec;

function speechCtor(): SpeechRecCtor | null {
  try {
    if (typeof window === "undefined") return null;
    const w = window as unknown as { SpeechRecognition?: SpeechRecCtor; webkitSpeechRecognition?: SpeechRecCtor };
    return w.SpeechRecognition || w.webkitSpeechRecognition || null;
  } catch {
    return null;
  }
}

const neverChanges = () => () => {};

// Voice input as an extra: `supported` is false where the browser has no SpeechRecognition, and
// every call is wrapped so a speech failure can never break the page.
export function useSpeech(speechLang: string, onHeard: (text: string) => void) {
  const supported = useSyncExternalStore(neverChanges, () => speechCtor() !== null, () => false);
  const [listening, setListening] = useState(false);
  const rec = useRef<SpeechRec | null>(null);
  const heard = useRef(onHeard);
  useEffect(() => {
    heard.current = onHeard;
  });

  const stop = useCallback(() => {
    try {
      const current = rec.current;
      rec.current = null;
      if (current) {
        current.onresult = null; // what was heard so far is already in the input
        current.stop();
      }
    } catch {
      // nothing to stop
    }
    setListening(false);
  }, []);

  const start = useCallback(() => {
    try {
      const Ctor = speechCtor();
      if (!Ctor) return;
      const next = new Ctor();
      next.lang = speechLang;
      next.interimResults = true;
      next.continuous = false;
      next.onresult = (event) => {
        try {
          let text = "";
          for (let i = 0; i < event.results.length; i++) text += event.results[i]?.[0]?.transcript ?? "";
          heard.current(text.trim());
        } catch {
          // ignore a malformed result
        }
      };
      const done = () => {
        if (rec.current === next) rec.current = null;
        setListening(false);
      };
      next.onerror = done;
      next.onend = done;
      rec.current = next;
      next.start();
      setListening(true);
    } catch {
      rec.current = null;
      setListening(false);
    }
  }, [speechLang]);

  useEffect(() => {
    return () => {
      try {
        rec.current?.abort();
      } catch {
        // already stopped
      }
    };
  }, []);

  return { supported, listening, start, stop };
}
