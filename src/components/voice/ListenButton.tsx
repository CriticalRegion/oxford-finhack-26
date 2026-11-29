"use client";

import type { Lang } from "@contracts/types";
import { useVoice, useVoiceEnabled, voiceKey } from "./useVoice";

// FAKE: Spanish and Arabic labels are plain translations; have a native speaker read them before the pitch.
const labels: Record<Lang, { listen: string; stop: string; error: string }> = {
  en: { listen: "Listen", stop: "Stop", error: "Voice unavailable" },
  es: { listen: "Escuchar", stop: "Parar", error: "Voz no disponible" },
  ar: { listen: "استمع", stop: "إيقاف", error: "الصوت غير متاح" },
};

export function ListenButton({ caseId, seq, lang, at }: { caseId: string; seq: number; lang: Lang; at?: string }) {
  const enabled = useVoiceEnabled();
  const { state, playingKey, play, stop } = useVoice();
  const current = playingKey === voiceKey(caseId, seq, at);
  if (!enabled) return null;
  if (current && state === "error") return <span role="status" className="text-sm text-muted rtl:leading-[1.7]">{labels[lang].error}</span>;

  const playing = current && state === "playing";
  const loading = current && state === "loading";
  return (
    <button
      type="button"
      aria-pressed={playing}
      aria-busy={loading}
      disabled={loading}
      onClick={() => { if (playing) stop(); else void play(caseId, seq, at); }}
      className="inline-flex min-h-12 items-center gap-2 rounded-panel border border-accent bg-transparent px-3 text-sm font-medium text-accent disabled:opacity-40 rtl:leading-[1.7]"
    >
      <svg aria-hidden="true" viewBox="0 0 24 24" className="size-4 shrink-0" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
        <path d="M4 10v4h4l5 4V6l-5 4H4Z" />
        <path d="M16 9a4 4 0 0 1 0 6M18.5 6.5a8 8 0 0 1 0 11" />
      </svg>
      <span>{playing ? labels[lang].stop : labels[lang].listen}</span>
    </button>
  );
}
