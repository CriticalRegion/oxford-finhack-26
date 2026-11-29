"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import QRCode from "qrcode";
import type { Case, CaseEvent, CaseSummary, SkillInfo } from "@contracts/types";
import { StatusTag } from "@/components/StatusTag";
import { SourceLink } from "@/components/SourceLink";
import { DevinPanel } from "./DevinPanel";
import type { DevinRun } from "./devinRuns";
import { MapLayer } from "./MapLayer";
import { applyEvent, currentStep } from "./reducer";
import { EMPTY_REVEALED, STEPS, type RevealedState } from "./types";

const POLL_MS = 1000;
const DRAIN_MS = 550;

function sessionRef(caseId: string) {
  const part = caseId.replace(/^case-/, "");
  return part.toUpperCase();
}

function skillLabel(status: string, fact?: string): string {
  if (status === "applies") return "found";
  if (status === "needs_fact") return `waiting on ${fact ?? "fact"}`;
  if (status === "needs_review") return "needs review";
  return "not applicable";
}

export function ConsoleApp({ initialCaseIds, devinRuns }: { initialCaseIds: string[]; devinRuns: DevinRun[] }) {
  const searchParams = useSearchParams();
  const isCaseworker = searchParams.get("role") === "caseworker";
  const showDevin = searchParams.get("devin") === "1";

  const [cases, setCases] = useState<CaseSummary[]>([]);
  const [skills, setSkills] = useState<SkillInfo[]>([]);
  const [selectedId, setSelectedId] = useState<string>(initialCaseIds[0] ?? "");
  const [revealed, setRevealed] = useState<RevealedState>(EMPTY_REVEALED);
  const [fetchError, setFetchError] = useState(false);
  const [approveError, setApproveError] = useState(false);
  const [liveQueue, setLiveQueue] = useState<Case["queue"]>([]);
  const [now, setNow] = useState(() => new Date());
  const [qrSrc, setQrSrc] = useState<string | null>(null);

  const seenSeqRef = useRef(0);
  const pendingRef = useRef<CaseEvent[]>([]);
  const revealedRef = useRef<RevealedState>(EMPTY_REVEALED);
  const transcriptRef = useRef<HTMLElement>(null);

  useEffect(() => {
    const t = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(t);
  }, []);

  // list poll
  useEffect(() => {
    let cancelled = false;
    async function poll() {
      try {
        const res = await fetch("/api/cases", { cache: "no-store" });
        if (!res.ok) throw new Error("bad status");
        const body = (await res.json()) as { cases: CaseSummary[]; skills: SkillInfo[] };
        if (!cancelled) {
          setCases(body.cases);
          setSkills(body.skills);
          setFetchError(false);
        }
      } catch {
        if (!cancelled) setFetchError(true);
      }
    }
    poll();
    const t = setInterval(poll, POLL_MS);
    return () => {
      cancelled = true;
      clearInterval(t);
    };
  }, []);

  function selectCase(id: string) {
    if (id === selectedId) return;
    seenSeqRef.current = 0;
    pendingRef.current = [];
    revealedRef.current = EMPTY_REVEALED;
    setRevealed(EMPTY_REVEALED);
    setLiveQueue([]);
    setSelectedId(id);
  }

  // selected case poll
  useEffect(() => {
    if (!selectedId) return;
    let cancelled = false;
    async function poll() {
      try {
        const res = await fetch(`/api/cases/${selectedId}`, { cache: "no-store" });
        if (!res.ok) throw new Error("bad status");
        const full = (await res.json()) as Case;
        if (cancelled) return;
        setFetchError(false);
        setLiveQueue(full.queue);
        const newEvents = full.events
          .filter((e) => e.seq > seenSeqRef.current)
          .sort((a, b) => a.seq - b.seq);
        if (newEvents.length > 0) {
          if (seenSeqRef.current === 0) {
            revealedRef.current = newEvents.reduce(applyEvent, EMPTY_REVEALED);
            setRevealed(revealedRef.current);
          } else pendingRef.current.push(...newEvents);
          seenSeqRef.current = Math.max(seenSeqRef.current, ...newEvents.map((e) => e.seq));
        }
      } catch {
        if (!cancelled) setFetchError(true);
      }
    }
    poll();
    const t = setInterval(poll, POLL_MS);
    return () => {
      cancelled = true;
      clearInterval(t);
    };
  }, [selectedId]);

  // drain queue at DRAIN_MS pace
  useEffect(() => {
    const t = setInterval(() => {
      const next = pendingRef.current.shift();
      if (next) {
        revealedRef.current = applyEvent(revealedRef.current, next);
        setRevealed(revealedRef.current);
      }
    }, DRAIN_MS);
    return () => clearInterval(t);
  }, []);

  useEffect(() => {
    if (!selectedId || typeof window === "undefined") return;
    const url = `${window.location.origin}/resident/${selectedId}`;
    QRCode.toDataURL(url, { margin: 1, width: 380 })
      .then(setQrSrc)
      .catch(() => setQrSrc(null));
  }, [selectedId]);

  useEffect(() => {
    transcriptRef.current?.scrollTo({ top: transcriptRef.current.scrollHeight });
  }, [revealed.messages.length]);

  const approve = useCallback(
    async (queueId: string) => {
      setApproveError(false);
      try {
        const res = await fetch(`/api/queue/${queueId}/approve`, { method: "POST" });
        if (!res.ok) throw new Error("approve failed");
        setLiveQueue((q) => q.map((item) => (item.id === queueId ? { ...item, state: "approved" } : item)));
      } catch {
        setApproveError(true);
      }
    },
    [],
  );

  const selectedSummary = cases.find((c) => c.id === selectedId);
  const flaggedCount = cases.filter((c) => c.status === "New" || c.status === "Needs review").length;
  const workingCount = cases.filter((c) => c.status === "Assessing" || c.status === "Awaiting response").length;
  const step = currentStep(revealed, revealed !== EMPTY_REVEALED);
  const landed = new Set(revealed.landedFactKeys);
  const caseSkills = skills.filter(
    (s) =>
      selectedSummary &&
      s.subject === selectedSummary.subject &&
      (s.councils === "any" || s.councils.includes(selectedSummary.councilId)),
  );

  return (
    <div data-surface="ink" className="flex h-screen w-screen flex-col overflow-hidden text-paper">
      <header className="shrink-0 border-b border-[color:var(--hairline)] px-6 py-3">
        <div className="flex items-center justify-between text-lg font-medium">
          <span>Frontline · Demo Council</span>
          <span className="flex gap-4 text-sm text-muted">
            <span>{flaggedCount} flagged</span>
            <span>{workingCount} agent working</span>
            <span>{now.toTimeString().slice(0, 5)}</span>
          </span>
        </div>
        <p className="text-xs text-muted">
          Synthetic cases on a real map. No real household or business is shown.
        </p>
      </header>

      {fetchError && (
        <div className="shrink-0 border-b border-[color:var(--hairline)] px-6 py-1 text-xs">
          Lost the case feed. Retrying every second.
        </div>
      )}

      <div className="relative flex min-h-0 flex-1">
        <div className="absolute inset-0 flex">
          <MapLayer
            cases={cases}
            selectedId={selectedId}
            onSelect={selectCase}
            inset={{ left: 280, right: 560, bottom: 300 }}
          />
        </div>

        {/* CASES */}
        <aside className="relative z-10 flex w-[280px] shrink-0 flex-col overflow-hidden border-r border-[color:var(--hairline)] bg-ink/95">
          <ul className="min-h-0 flex-1 overflow-y-auto">
            {cases.length === 0 && (
              <li className="p-4 text-xs text-muted">No flagged cases. POST /api/reset to load the demo council.</li>
            )}
            {cases.map((c) => (
              <li key={c.id}>
                <button
                  onClick={() => selectCase(c.id)}
                  className={`block w-full border-l-2 px-4 py-3 text-left ${
                    c.id === selectedId ? "border-paper bg-ink-raise" : "border-transparent"
                  }`}
                >
                  <div className="text-xs text-muted">{c.id}</div>
                  <div className="text-sm">{c.subject === "household" ? "Household case" : "Café case"}</div>
                  <StatusTag status={c.status} />
                </button>
              </li>
            ))}
          </ul>
          {selectedId && (
            <div className="shrink-0 border-t border-[color:var(--hairline)] p-4">
              <p className="mb-2 text-xs text-muted">Resident link</p>
              {/* eslint-disable-next-line @next/next/no-img-element -- a data: URL, nothing for next/image to optimise */}
              {qrSrc && <img src={qrSrc} alt="QR link to resident page" width={190} height={190} />}
              <p className="mt-1 break-all text-xs text-muted">/resident/{selectedId}</p>
              <p className="text-xs text-muted">Session {sessionRef(selectedId)}</p>
            </div>
          )}
        </aside>

        <div className="pointer-events-none relative z-10 flex min-w-0 flex-1 flex-col justify-end">
        {/* CONVERSATION */}
        <section
          ref={transcriptRef}
          className="pointer-events-auto me-[560px] h-[300px] shrink-0 overflow-y-auto border-t border-[color:var(--hairline)] bg-ink/90 p-4"
        >
          <h2 className="mb-2 text-xs text-muted">Conversation{selectedId ? `, session ${sessionRef(selectedId)}` : ""}</h2>
          {revealed.messages.length === 0 ? (
            <p className="text-sm text-muted">Nothing said yet. Open the resident link on a phone — the QR is on the left.</p>
          ) : (
            <ul className="space-y-4">
              {revealed.messages.map((m) => (
                <li key={m.seq}>
                  <div className="text-xs text-muted">
                    {new Date(m.at).toTimeString().slice(0, 5)} {m.from === "resident" ? "Resident" : "Agent"}
                  </div>
                  <div className="text-sm">&ldquo;{m.textEn}&rdquo;</div>
                  {m.lang !== "en" && (
                    <div
                      className="mt-1 ps-3 text-xs text-muted"
                      style={{ borderInlineStart: "1px solid var(--hairline)" }}
                    >
                      {m.lang}: <bdi lang={m.lang} dir={m.lang === "ar" ? "rtl" : "ltr"}>«{m.text}»</bdi>
                    </div>
                  )}
                </li>
              ))}
            </ul>
          )}
        </section>

        {/* AGENT PANEL */}
        <aside
          className="pointer-events-auto absolute inset-y-0 right-0 flex w-[560px] flex-col overflow-y-auto border-l border-[color:var(--hairline)] bg-ink/95 p-4"
          style={{ boxShadow: "var(--shadow-float)" }}
        >
          {approveError && (
            <div className="mb-2 border border-[color:var(--hairline)] p-2 text-xs">Approve failed. Nothing was sent. Try again.</div>
          )}

          {/* STEP RAIL */}
          <ol className="mb-1 grid grid-cols-6">
            {STEPS.map((s) => (
              <li
                key={s}
                aria-current={s === step ? "step" : undefined}
                className={`border-t-2 pt-2 text-sm ${s === step ? "border-paper font-medium" : "border-[color:var(--hairline)] text-muted"}`}
              >
                {s}
              </li>
            ))}
          </ol>
          <p className="mb-4 flex h-5 justify-between text-xs text-muted">
            <span>{revealed.messages.length === 0 ? "Waiting for the resident" : ""}</span>
            {selectedSummary?.agentMode === "scripted" && <span>Scripted mode</span>}
          </p>
          {revealed.skillGap && (
            <div className="mb-4">
              <p className="text-sm font-medium">No skill for this council</p>
              <p className="truncate text-xs text-muted">Logged as a skill gap: {revealed.skillGap}</p>
            </div>
          )}

          {/* FACTS */}
          <h3 className="mb-2 text-xs text-muted">Facts</h3>
          <ul className="mb-4 grid grid-cols-2 gap-2">
            {Object.values(revealed.facts)
              .filter((f) => f && f.key !== "council")
              .map((f) =>
                f ? (
                  <li
                    key={f.key}
                    className={`min-w-0 rounded-[3px] border border-[color:var(--hairline)] bg-ink-raise p-2 ${landed.has(f.key) ? "fact-land" : ""}`}
                  >
                    <div className="flex justify-between gap-2 text-sm">
                      <span className="truncate">{f.key}</span>
                      <span className="font-medium">{String(f.value)}</span>
                    </div>
                    {(f.quoteEn ?? f.quote) && (
                      <div className="mt-1 truncate text-xs text-muted">&ldquo;{f.quoteEn ?? f.quote}&rdquo;</div>
                    )}
                    {f.quote && f.quoteEn && f.quote !== f.quoteEn && (
                      <div className="truncate text-xs text-muted">
                        <bdi>«{f.quote}»</bdi>
                      </div>
                    )}
                  </li>
                ) : null,
              )}
            {Object.keys(revealed.facts).filter((k) => k !== "council").length === 0 && (
              <li className="text-xs text-muted">No facts yet.</li>
            )}
          </ul>

          {/* SKILLS */}
          <h3 className="mb-2 text-xs text-muted">Skills</h3>
          <ul className="mb-4 space-y-1">
            {caseSkills.map((s) => {
                const result = revealed.skillResults[s.id];
                const label = !s.enabled
                  ? "not enabled"
                  : result
                    ? skillLabel(result.status, "fact" in result ? result.fact : undefined)
                    : "not checked";
                return (
                  <li key={s.id} className="flex justify-between gap-4 text-sm">
                    <span>
                      {s.title}
                      {result?.status === "applies" && (
                        <span className="block">
                          <SourceLink version={s.version} url={s.sourceUrl} />
                        </span>
                      )}
                    </span>
                    <span key={label} className={`fact-land shrink-0 ${result?.status === "applies" ? "font-medium" : "text-muted"}`}>
                      {label}
                    </span>
                  </li>
                );
              })}
          </ul>

          {/* CASEWORKER TRAY */}
          <h3 className="mb-2 flex justify-between text-xs text-muted">
            Caseworker tray
            {liveQueue.length > 0 && selectedSummary && <StatusTag status={selectedSummary.status} />}
          </h3>
          <ul className="space-y-2">
            {revealed.drafts.length === 0 && <li className="text-xs text-muted">No drafted items yet.</li>}
            {revealed.drafts.map((draft, i) => {
              const agreed = revealed.consentDraftIds?.includes(draft.id);
              const queueItem = liveQueue.find((q) => q.draft.id === draft.id);
              const approved =
                revealed.approvedQueueIds.includes(queueItem?.id ?? "") || queueItem?.state === "approved";
              return (
                <li
                  key={draft.id}
                  className="fact-land flex items-center justify-between gap-4 rounded-panel border border-[color:var(--hairline)] bg-ink-raise p-3"
                  style={{ animationDelay: `${i * 120}ms` }}
                >
                  <div>
                    <div className="text-sm">{draft.title}</div>
                    <SourceLink version={draft.version} url={draft.sourceUrl} />
                    <div key={String(agreed)} className={`fact-land text-xs ${agreed ? "" : "text-muted"}`}>
                      {agreed ? "Resident agreed to share this" : "Waiting for the resident to agree"}
                    </div>
                  </div>
                  {queueItem && approved && <span className="shrink-0 text-xs text-signal-green">Reviewed by caseworker</span>}
                  {queueItem && !approved && !isCaseworker && <span className="shrink-0 text-xs text-muted">Referral received</span>}
                  {isCaseworker && queueItem && !approved && (
                    <button
                      onClick={() => approve(queueItem.id)}
                      className="shrink-0 rounded-panel border border-[color:var(--hairline)] px-4 py-2 text-sm font-medium hover:bg-ink"
                    >
                      Approve
                    </button>
                  )}
                </li>
              );
            })}
          </ul>

          {caseSkills
            .filter((s) => showDevin && s.origin === "devin")
            .map((s) => {
              const run = devinRuns.find((r) => r.skillId === s.id);
              return run ? <DevinPanel key={s.id} run={run} skill={s} canEnable={isCaseworker} /> : null;
            })}
        </aside>
        </div>
      </div>
    </div>
  );
}
