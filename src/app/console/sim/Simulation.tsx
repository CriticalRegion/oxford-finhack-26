"use client";

// FAKE: plays the synthetic households (case-sim-*) through the real routes so the street is busy.
// It only ever talks for a case nobody has touched, and it never approves anything: review stays human.
import { useEffect, useRef, useState } from "react";
import type { Case, CaseSummary, Lang, TurnResponse } from "@contracts/types";
import { SIMULATION_PERSONAS } from "./personas";
import { playCase, type SimApi } from "./play";

const STAGGER_MS = 5000;
const LIVE_GAP_MS = 7000;

class Stopped extends Error {}

const wait = (ms: number, signal: AbortSignal) =>
  new Promise<void>((resolve, reject) => {
    if (signal.aborted) return reject(new Stopped());
    const t = setTimeout(resolve, ms);
    signal.addEventListener("abort", () => { clearTimeout(t); reject(new Stopped()); }, { once: true });
  });

function browserApi(signal: AbortSignal): SimApi {
  async function call<T>(path: string, body?: unknown): Promise<T> {
    for (let attempt = 0; ; attempt++) {
      if (signal.aborted) throw new Stopped();
      const res = await fetch(path, body === undefined
        ? { cache: "no-store" }
        : { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) });
      // 409: the agent is still on this case's last message.
      if (res.status === 409 && attempt < 5) { await wait(1000, signal); continue; }
      if (!res.ok) throw new Error(`${path} returned ${res.status}`);
      return (await res.json()) as T;
    }
  }
  // If a turn comes back from the live model, the rest take turns at least LIVE_GAP_MS apart, so the
  // background households can't use up the model's per-minute quota while a real resident is talking.
  let live = false;
  let lastTurn = 0;
  let line: Promise<void> = Promise.resolve();
  async function turn(caseId: string, message: string, lang: Lang): Promise<TurnResponse> {
    if (live) {
      const mine = line.then(async () => {
        await wait(Math.max(0, lastTurn + LIVE_GAP_MS - Date.now()), signal);
        lastTurn = Date.now();
      });
      line = mine.catch(() => undefined);
      await mine;
    }
    // scripted: true asks the server to keep these FAKE lines away from the live model.
    const res = await call<TurnResponse>("/api/agent/turn", { caseId, message, lang, scripted: true });
    if (res.mode === "live") live = true;
    return res;
  }
  return {
    getCase: (id) => call<Case>(`/api/cases/${id}`),
    turn,
    consent: (id, body) => call(`/api/cases/${id}/consent`, body),
    queue: (caseId) => call("/api/queue", { caseId }),
    pause: () => wait(2800 + Math.random() * 2200, signal),
  };
}

export function Simulation({ cases, left = 0, bottom = 0 }: { cases: CaseSummary[]; left?: number; bottom?: number }) {
  const [running, setRunning] = useState(false);
  const [failed, setFailed] = useState(false);
  const [resetStep, setResetStep] = useState<"idle" | "confirm" | "working">("idle");
  const abortRef = useRef<AbortController | null>(null);
  const confirmTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => () => { abortRef.current?.abort(); if (confirmTimer.current) clearTimeout(confirmTimer.current); }, []);

  const sims = cases.filter((c) => c.id in SIMULATION_PERSONAS);
  if (sims.length === 0) return null;
  const waiting = sims.filter((c) => c.status === "New");
  // A resident who said "Not now" on the consent screen: drafts exist, nothing is agreed, nothing is being asked.
  const declined = sims.filter((c) => c.status === "Awaiting response" && c.awaiting === "nothing" && c.drafts.length > 0 && !c.consent).length;
  // The conversation ended with nothing for the council, only steps the resident takes themselves.
  const ownPlan = sims.filter((c) => c.status === "Assessing" && c.awaiting === "nothing" && c.drafts.length === 0
    && Object.values(c.skillResults).some((r) => r.status === "applies" && r.action.kind === "self_help")).length;
  const talking = sims.filter((c) => c.status === "Assessing" || c.status === "Awaiting response").length - declined - ownPlan;
  const sent = sims.length - waiting.length - talking - declined - ownPlan;

  async function start() {
    const ac = new AbortController();
    abortRef.current = ac;
    setRunning(true);
    setFailed(false);
    const api = browserApi(ac.signal);
    const results = await Promise.allSettled(
      waiting.map(async (c, i) => {
        await wait(300 + i * STAGGER_MS, ac.signal);
        return playCase(c.id, SIMULATION_PERSONAS[c.id], api);
      }),
    );
    if (abortRef.current !== ac) return;
    setFailed(results.some((r) => r.status === "rejected" && !(r.reason instanceof Stopped)));
    setRunning(false);
  }
  function stop() {
    abortRef.current?.abort();
    abortRef.current = null;
    setRunning(false);
  }

  // Puts every demo case back to its seeded state (the server's reset covers all cases, not only the
  // simulation), so it asks for a second click first.
  async function reset() {
    if (confirmTimer.current) clearTimeout(confirmTimer.current);
    if (resetStep === "idle") {
      setResetStep("confirm");
      confirmTimer.current = setTimeout(() => setResetStep("idle"), 4000);
      return;
    }
    stop();
    setResetStep("working");
    stop(); // a running simulation must not carry on into the fresh cases
    try {
      const res = await fetch("/api/reset", { method: "POST" });
      setFailed(!res.ok);
    } catch {
      setFailed(true);
    }
    setResetStep("idle");
  }

  const counts = `${talking} with the agent, ${sent} sent for review${declined ? `, ${declined} said not now` : ""}${ownPlan ? `, ${ownPlan} left with their own plan` : ""}, ${waiting.length} waiting.`;
  return (
    <div className="absolute flex items-center gap-3 text-xs text-muted" style={{ left: left + 16, bottom: bottom + 36 }}>
      {(running || waiting.length > 0) && (
        <button
          onClick={running ? stop : start}
          className="rounded-panel border border-[color:var(--hairline)] bg-ink px-3 py-1 font-medium text-paper hover:bg-ink-raise"
        >
          {running ? "Stop simulation" : "Start simulation"}
        </button>
      )}
      <span>
        {running ? "Simulation running" : "Simulation"}: {sims.length} synthetic households. {counts}
        {failed && " A step failed; start it again."}
      </span>
      <button
        onClick={reset}
        disabled={resetStep === "working"}
        title="Puts every demo case back to how it started"
        className={`font-mono text-[11px] uppercase tracking-wider underline underline-offset-4 hover:text-paper disabled:opacity-50 ${resetStep === "confirm" ? "text-paper" : ""}`}
      >
        {resetStep === "working" ? "Resetting" : resetStep === "confirm" ? "Reset every case? Click again" : "Reset"}
      </button>
    </div>
  );
}
