"use client";

import { useSyncExternalStore } from "react";

type VoiceState = "idle" | "loading" | "playing" | "error";
type Snapshot = { state: VoiceState; playingKey: string | null };
type Session = { key: string; controller: AbortController; resolve: () => void };

const idle: Snapshot = { state: "idle", playingKey: null };
let snapshot = idle;
let enabled = false;
let enabledRequest: Promise<void> | undefined;
let audio: HTMLAudioElement | undefined;
let active: Session | undefined;
let cleanupRegistered = false;
const listeners = new Set<() => void>();
const enabledListeners = new Set<() => void>();
const clips = new Map<string, string>();

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => { listeners.delete(listener); };
}

function subscribeEnabled(listener: () => void) {
  enabledListeners.add(listener);
  if (!enabledRequest) {
    enabledRequest = fetch("/api/voice/speak")
      .then(async (response) => response.ok && (await response.json()).enabled === true)
      .catch(() => false)
      .then((value) => {
        enabled = value;
        enabledListeners.forEach((notify) => notify());
      });
  }
  return () => { enabledListeners.delete(listener); };
}

function update(next: Snapshot) {
  snapshot = next;
  listeners.forEach((notify) => notify());
}

function finish(session: Session, state: "idle" | "error") {
  if (active !== session) return;
  active = undefined;
  session.controller.abort();
  if (audio) {
    audio.onended = null;
    audio.onerror = null;
    audio.pause();
  }
  update(state === "idle" ? idle : { state, playingKey: session.key });
  session.resolve();
}

function stop() {
  if (active) finish(active, "idle");
  else if (snapshot.state !== "idle") update(idle);
}

function remember(key: string, url: string) {
  clips.set(key, url);
  if (clips.size > 12) {
    const oldest = clips.keys().next().value;
    if (oldest !== undefined) {
      URL.revokeObjectURL(clips.get(oldest)!);
      clips.delete(oldest);
    }
  }
}

// `rev` tells two messages apart when a reset reuses a seq (pass the message's `at`).
export const voiceKey = (caseId: string, seq: number, rev = "") => `${caseId}:${seq}:${rev}`;

function play(caseId: string, seq: number, rev = ""): Promise<void> {
  stop();
  const key = voiceKey(caseId, seq, rev);
  return new Promise((resolve) => {
    const session: Session = { key, controller: new AbortController(), resolve };
    active = session;
    update({ state: "loading", playingKey: key });
    void (async () => {
      try {
        if (!cleanupRegistered) {
          window.addEventListener("pagehide", () => {
            stop();
            clips.forEach((url) => URL.revokeObjectURL(url));
            clips.clear();
          });
          cleanupRegistered = true;
        }
        let url = clips.get(key);
        if (!url) {
          const response = await fetch("/api/voice/speak", {
            method: "POST",
            headers: { "content-type": "application/json" },
            body: JSON.stringify({ caseId, seq }),
            signal: session.controller.signal,
          });
          if (!response.ok) throw new Error("voice unavailable");
          const blob = await response.blob();
          if (active !== session) return;
          url = URL.createObjectURL(blob);
          remember(key, url);
        }
        if (active !== session) return;
        audio ??= new Audio();
        audio.onended = () => finish(session, "idle");
        audio.onerror = () => finish(session, "error");
        audio.src = url;
        await audio.play();
        if (active === session) update({ state: "playing", playingKey: key });
      } catch {
        finish(session, "error");
      }
    })();
  });
}

export function useVoiceEnabled(): boolean {
  return useSyncExternalStore(subscribeEnabled, () => enabled, () => false);
}

export function useVoice() {
  const current = useSyncExternalStore(subscribe, () => snapshot, () => idle);
  return { ...current, play, stop };
}
