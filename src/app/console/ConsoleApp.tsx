"use client";

import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import QRCode from "qrcode";
import type { ActionDraft, Case, CaseEvent, CaseStatus, CaseSummary, Fact, SkillInfo } from "@contracts/types";
import { findLoops } from "@/lib/commons/netting";
import { STREET_INVOICES } from "@/lib/commons/seed";
import { StatusTag } from "@/components/StatusTag";
import { SourceLink } from "@/components/SourceLink";
import { AuditTrail } from "./AuditTrail";
import { DevinPanel } from "./DevinPanel";
import { TrayDetail } from "./TrayDetail";
import type { DevinRun } from "./devinRuns";
import { MapLayer } from "./MapLayer";
import { ImpactDialog } from "./ImpactDialog";
import { hubCounts, MessagesDialog, pendingReports, type HubEvents } from "./MessagesDialog";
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

const RULE = "border-[color:var(--hairline)]";
const TONE = {
  red: "bg-signal-red",
  amber: "bg-signal-amber",
  outline: "border border-signal-green",
  green: "bg-signal-green",
} as const;

const SIGNAL_TITLE = {
  missed_council_tax_instalment: "Missed council-tax instalment",
  payroll_shortfall_forecast: "Payroll shortfall forecast",
} as const;
const pounds = (pence: number) =>
  `£${(pence / 100).toLocaleString("en-GB", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

// Steps the resident takes themselves: found by a skill, never sent to the council.
function selfHelp(c: Pick<CaseSummary, "skillResults">): ActionDraft[] {
  return Object.values(c.skillResults).flatMap((r) =>
    r.status === "applies" && r.action.kind === "self_help" ? [r.action] : [],
  );
}
const routesFound = (c: CaseSummary) => c.drafts.filter((d) => d.kind !== "self_help").length + selfHelp(c).length;

// FAKE: the cafe case is tied to the synthetic "cafe" in the Commons invoices.
const CAFE_LOOPS = findLoops(STREET_INVOICES).loops.filter((l) => l.members.includes("cafe"));
const CAFE_CANCELLED = CAFE_LOOPS.reduce((sum, l) => sum + l.amountPence, 0);

function clock(ms: number) {
  const s = Math.max(0, Math.round(ms / 1000));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
}

function Bar({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <div className={`flex h-7 shrink-0 items-center justify-between gap-4 border-b ${RULE} bg-ink-raise px-4 font-mono text-[11px] uppercase tracking-wider text-muted`}>
      <span className="truncate">{title}</span>
      {children}
    </div>
  );
}

function Tick({ label, value, tone, note, title }: { label: string; value: ReactNode; tone?: keyof typeof TONE; note?: string; title?: string }) {
  return (
    <div title={title ?? label} className={`flex min-w-0 flex-1 flex-col justify-center border-r ${RULE} px-4`}>
      <dt className="flex items-center gap-2 truncate text-[11px] uppercase tracking-wider text-muted">
        {tone && <span className={`inline-block h-2 w-2 shrink-0 rounded-full ${TONE[tone]}`} />}
        {label}
      </dt>
      <dd className="flex items-baseline gap-2 text-lg leading-tight">
        {value}
        {note && <span className="text-[11px] text-muted">{note}</span>}
      </dd>
    </div>
  );
}

export function ConsoleApp({ initialCaseIds, devinRuns }: { initialCaseIds: string[]; devinRuns: DevinRun[] }) {
  const searchParams = useSearchParams();
  const router = useRouter();
  const isCaseworker = searchParams.get("role") === "caseworker";
  const showDevin = searchParams.get("devin") === "1";
  const showBusiness = searchParams.get("business") === "1";

  const [allCases, setCases] = useState<CaseSummary[]>([]);
  const cases = showBusiness ? allCases : allCases.filter((c) => c.subject !== "business");
  const [skills, setSkills] = useState<SkillInfo[]>([]);
  const [selectedId, setSelectedId] = useState<string>(initialCaseIds[0] ?? "");
  const [revealed, setRevealed] = useState<RevealedState>(EMPTY_REVEALED);
  const [fetchError, setFetchError] = useState(false);
  const [approveError, setApproveError] = useState(false);
  const [liveQueue, setLiveQueue] = useState<Case["queue"]>([]);
  const [now, setNow] = useState(() => new Date());
  const [qrSrc, setQrSrc] = useState<string | null>(null);
  const [tab, setTab] = useState<"transcript" | "audit">("transcript");
  const [messagesOpen, setMessagesOpen] = useState(false);
  const [hub, setHub] = useState<HubEvents[]>([]);
  const [hubTick, setHubTick] = useState(0);
  const [impactOpen, setImpactOpen] = useState(false);   // Council impact is a pop-out, opened from the header or with W
  const [openDrafts, setOpenDrafts] = useState<string[]>([]);
  const [detailDraftId, setDetailDraftId] = useState<string | null>(null);   // the tray item open in the pop-out

  const seenSeqRef = useRef(0);
  const pendingRef = useRef<CaseEvent[]>([]);
  const revealedRef = useRef<RevealedState>(EMPTY_REVEALED);
  const transcriptRef = useRef<HTMLDivElement>(null);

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

  const selectedPath = `${cases.find((c) => c.id === selectedId)?.subject === "business" ? "/cafe/" : "/home/"}${selectedId}`;
  useEffect(() => {
    if (!selectedId || typeof window === "undefined") return;
    const url = `${window.location.origin}${selectedPath}`;
    QRCode.toDataURL(url, { margin: 1, width: 380 })
      .then(setQrSrc)
      .catch(() => setQrSrc(null));
  }, [selectedId, selectedPath]);

  useEffect(() => {
    transcriptRef.current?.scrollTo({ top: transcriptRef.current.scrollHeight });
  }, [revealed.messages.length, revealed.events.length, tab]);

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
  const count = (...statuses: CaseStatus[]) => cases.filter((c) => statuses.includes(c.status)).length;
  const step = currentStep(revealed, revealed !== EMPTY_REVEALED);
  const stepIndex = STEPS.indexOf(step);
  const landed = new Set(revealed.landedFactKeys);
  const facts = Object.values(revealed.facts).filter((f): f is Fact => !!f && f.key !== "council");
  const caseSkills = skills.filter(
    (s) =>
      selectedSummary &&
      s.subject === selectedSummary.subject &&
      (s.councils === "any" || s.councils.includes(selectedSummary.councilId)),
  );
  const ownSteps = selectedSummary ? selfHelp(selectedSummary) : [];
  const trayDrafts = revealed.drafts.filter(
    (d) => d.kind !== "self_help" || liveQueue.some((q) => q.draft.id === d.id),
  );
  const nextApproval = isCaseworker
    ? liveQueue.find((q) => q.state !== "approved" && !revealed.approvedQueueIds.includes(q.id))
    : undefined;

  const [worked, setWorked] = useState<Record<string, { said: number; asked: number; facts: number; referralMs: number | null }>>({});
  const workedKey = cases
    .filter((c) => c.status !== "New")
    .map((c) => `${c.id}:${c.status}:${c.drafts.length}`)
    .join(",");
  useEffect(() => {
    let cancelled = false;
    Promise.all(
      (workedKey ? workedKey.split(",") : []).map(async (key) => {
        const id = key.split(":")[0];
        const res = await fetch(`/api/cases/${id}`, { cache: "no-store" });
        if (!res.ok) return null;
        const full = (await res.json()) as Case;
        const first = full.events.find((e) => e.type === "resident_said");
        const sent = full.events.find((e) => e.type === "submitted_for_review");
        return [
          id,
          {
            said: full.events.filter((e) => e.type === "resident_said").length,
            asked: full.events.filter((e) => e.type === "question_asked").length,
            facts: Object.keys(full.facts).filter((k) => k !== "council").length,
            referralMs: first && sent ? Date.parse(sent.at) - Date.parse(first.at) : null,
          },
        ] as const;
      }),
    )
      .then((rows) => {
        if (!cancelled) setWorked(Object.fromEntries(rows.filter((r) => r !== null)));
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [workedKey]);
  const caseIdsKey = cases.map((c) => c.id).join(",");
  useEffect(() => {
    let cancelled = false;
    async function scan() {
      try {
        const rows = await Promise.all(
          (caseIdsKey ? caseIdsKey.split(",") : []).map(async (id) => {
            const res = await fetch(`/api/cases/${id}`, { cache: "no-store" });
            if (!res.ok) return null;
            const full = (await res.json()) as Case;
            return { caseId: id, events: full.events.filter((e) => e.type === "council_message" || e.type === "scam_reported") };
          }),
        );
        if (!cancelled) setHub(rows.filter((r) => r !== null));
      } catch {
        // the next scan retries
      }
    }
    scan();
    const t = setInterval(scan, 5000);
    return () => {
      cancelled = true;
      clearInterval(t);
    };
  }, [caseIdsKey, hubTick]);
  const hubTotals = hubCounts(hub);
  const reportsWaiting = pendingReports(hub).length;

  const stats = Object.values(worked);
  const sum = (pick: (w: (typeof stats)[number]) => number) => stats.reduce((n, w) => n + pick(w), 0);
  const queue = cases.flatMap((c) => c.queue);
  const workload = {
    handled: stats.length,
    said: sum((w) => w.said),
    asked: sum((w) => w.asked),
    facts: sum((w) => w.facts),
    routes: cases.reduce((n, c) => n + routesFound(c), 0),
    selfServe: cases.reduce((n, c) => n + selfHelp(c).length, 0),
    reminders: hubTotals.reminders,
    warningsDelivered: hubTotals.warningsDelivered,
    scamReports: hubTotals.reports,
    arrearsWithRoutePence: cases
      .filter((c) => c.subject === "household" && (c.status === "Needs review" || c.status === "Action recorded"))
      .reduce((n, c) => n + (c.signal.amountPence ?? 0), 0),
    awaiting: queue.filter((q) => q.state !== "approved").length,
    reviewed: queue.filter((q) => q.state === "approved").length,
  };

  async function downloadCaseFile() {
    const res = await fetch(`/api/cases/${selectedId}`, { cache: "no-store" });
    if (!res.ok) return;
    const full = (await res.json()) as Case;
    const file = {
      note: "Synthetic demo case from Demo Council. No real person or business is described.",
      exportedAt: new Date().toISOString(),
      session: sessionRef(full.id),
      status: full.status,
      outcomeLabel: full.outcomeLabel,
      signal: full.signal,
      facts: full.facts,
      rulesApplied: caseSkills.map((k) => ({
        skillId: k.id,
        title: k.title,
        version: k.version,
        sourceUrl: k.sourceUrl,
        reviewedBy: k.reviewedBy,
        result: full.skillResults[k.id] ?? null,
      })),
      drafts: full.drafts,
      consent: full.consent,
      queue: full.queue,
      events: full.events,
    };
    const url = URL.createObjectURL(new Blob([JSON.stringify(file, null, 2)], { type: "application/json" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = `frontline-${sessionRef(full.id)}-case-file.json`;
    a.click();
    URL.revokeObjectURL(url);
  }

  const times = stats.flatMap((w) => (w.referralMs === null ? [] : [w.referralMs])).sort((a, b) => a - b);
  const midTime = times.length >> 1;
  const medianReferralMs =
    times.length === 0 ? null : times.length % 2 ? times[midTime] : (times[midTime - 1] + times[midTime]) / 2;
  const mid = times.length >> 1;
  const median = times.length === 0 ? null : times.length % 2 ? times[mid] : (times[mid - 1] + times[mid]) / 2;

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const i = cases.findIndex((c) => c.id === selectedId);
      const move = e.key === "ArrowDown" || e.key === "j" ? 1 : e.key === "ArrowUp" || e.key === "k" ? -1 : 0;
      if (move) {
        const next = cases[Math.min(Math.max(i + move, 0), cases.length - 1)];
        if (next) selectCase(next.id);
        e.preventDefault();
      } else if (e.key.toLowerCase() === "a" && nextApproval) approve(nextApproval.id);
      else if (e.key.toLowerCase() === "c") router.push("/commons");
      else if (e.key.toLowerCase() === "t") setTab(tab === "transcript" ? "audit" : "transcript");
      else if (e.key.toLowerCase() === "w") setImpactOpen((o) => !o);
      else if (e.key.toLowerCase() === "m") setMessagesOpen((o) => !o);
      else if (e.key.toLowerCase() === "d")
        setOpenDrafts((o) => (o.length ? [] : [...revealed.drafts, ...ownSteps].map((x) => x.id)));
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  return (
    <div data-surface="ink" className="flex h-screen w-screen flex-col overflow-hidden text-paper">
      <header className={`shrink-0 border-b ${RULE}`}>
        <div className="flex h-12 items-stretch">
          <div className={`flex w-[280px] shrink-0 items-baseline gap-3 border-r ${RULE} px-4 pt-2.5`}>
            <span className="text-lg font-medium">Frontline</span>
            <span className="font-mono text-[11px] uppercase tracking-wider text-muted">Demo Council</span>
          </div>
          <dl className="flex min-w-0 flex-1 items-stretch font-mono">
            <Tick label="Flagged" value={cases.length} />
            <Tick label="Missed payment" value={count("New")} tone="red" />
            <Tick label="Agent working" value={count("Assessing", "Awaiting response")} tone="amber" />
            <Tick label="Referral received" value={count("Needs review")} tone="outline" />
            <Tick label="Reviewed by caseworker" value={count("Action recorded", "Closed")} tone="green" />
            <Tick
              label="Median time to referral"
              title="From the resident's first message to the referral reaching the caseworker queue"
              value={median === null ? "none yet" : clock(median)}
              note={times.length ? `${times.length} sent` : undefined}
            />
          </dl>
          <button
            onClick={() => setMessagesOpen(true)}
            aria-haspopup="dialog"
            title="Payment reminders and scam warnings to residents' inboxes"
            className={`shrink-0 border-r ${RULE} px-4 font-mono text-[11px] uppercase tracking-wider text-accent hover:bg-ink-raise`}
          >
            Messages <kbd className="ms-1 text-muted">M</kbd>
            {reportsWaiting > 0 && <span className="ms-2 text-paper">{reportsWaiting} scam report{reportsWaiting === 1 ? "" : "s"}</span>}
          </button>
          <button
            onClick={() => setImpactOpen(true)}
            aria-haspopup="dialog"
            title="Time, money and resources, counted from stored cases"
            className={`shrink-0 border-r ${RULE} px-4 font-mono text-[11px] uppercase tracking-wider text-accent hover:bg-ink-raise`}
          >
            Council impact <kbd className="ms-1 text-muted">W</kbd>
          </button>
          <div className="flex w-[112px] shrink-0 items-center justify-center font-mono text-sm" suppressHydrationWarning>
            {now.toTimeString().slice(0, 8)}
          </div>
        </div>
        <p className={`border-t ${RULE} px-4 py-1 text-xs text-muted`}>
          Synthetic cases on a real map. No real household or business is shown.
        </p>
      </header>

      {fetchError && (
        <div className={`shrink-0 border-b ${RULE} px-4 py-1 text-xs`}>Lost the case feed. Retrying every second.</div>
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
        <aside className={`relative z-10 flex w-[280px] shrink-0 flex-col overflow-hidden border-r ${RULE} bg-ink/95`}>
          <Bar title="Cases">
            <span>{cases.length}</span>
          </Bar>
          <ul className="min-h-0 flex-1 overflow-y-auto">
            {cases.length === 0 && (
              <li className="p-4 text-xs text-muted">No flagged cases. POST /api/reset to load the demo council.</li>
            )}
            {cases.map((c) => (
              <li key={c.id} className={`border-b ${RULE}`}>
                <button
                  onClick={() => selectCase(c.id)}
                  className={`block w-full border-l-2 px-4 py-[5px] text-left leading-4 ${
                    c.id === selectedId ? "border-paper bg-ink-raise" : "border-transparent"
                  }`}
                >
                  <div className="flex items-baseline justify-between gap-2">
                    <span className="font-mono text-xs">{sessionRef(c.id)}</span>
                    <span className="truncate text-xs text-muted">
                      {c.subject === "household" ? "Household case" : "Café case"}
                    </span>
                  </div>
                  <div className="flex items-baseline justify-between gap-2">
                    <StatusTag
                      status={c.status}
                      label={c.status === "New" && c.signal.type === "payroll_shortfall_forecast" ? "Payroll shortfall forecast" : undefined}
                    />
                    <span className="shrink-0 font-mono text-xs text-muted">
                      {routesFound(c) > 0
                        ? `${routesFound(c)} ${routesFound(c) === 1 ? "route" : "routes"} found`
                        : c.signal.amountPence != null
                          ? pounds(c.signal.amountPence)
                          : ""}
                    </span>
                  </div>
                </button>
              </li>
            ))}
          </ul>
          {selectedId && (
            <div className={`shrink-0 border-t ${RULE}`}>
              <Bar title={selectedPath.startsWith("/cafe/") ? "Owner link" : "Resident link"}>
                <span>{sessionRef(selectedId)}</span>
              </Bar>
              <div className="p-3">
                {/* eslint-disable-next-line @next/next/no-img-element -- a data: URL, nothing for next/image to optimise */}
                {qrSrc && <img src={qrSrc} alt="QR link to resident page" width={190} height={190} />}
                <p className="mt-1 break-all font-mono text-xs text-muted">{selectedPath}</p>
              </div>
            </div>
          )}
        </aside>

        <div className="pointer-events-none relative z-10 flex min-w-0 flex-1 flex-col justify-end">
          {/* CONVERSATION */}
          <section className={`pointer-events-auto me-[560px] flex h-[300px] shrink-0 flex-col border-t ${RULE} bg-ink/90`}>
            <div className={`flex h-7 shrink-0 items-stretch justify-between border-b ${RULE} bg-ink-raise font-mono text-[11px] uppercase tracking-wider text-muted`}>
              <div className="flex items-stretch" role="tablist">
                {(["transcript", "audit"] as const).map((t) => (
                  <button
                    key={t}
                    role="tab"
                    aria-selected={tab === t}
                    onClick={() => setTab(t)}
                    className={`border-b-2 px-4 uppercase tracking-wider ${tab === t ? "border-paper text-paper" : "border-transparent"}`}
                  >
                    {t === "transcript" ? "Transcript" : `Audit trail ${revealed.events.length}`}
                  </button>
                ))}
              </div>
              <span className="flex items-center gap-4 px-4">
                {tab === "audit" && selectedId && (
                  <button onClick={downloadCaseFile} className="uppercase tracking-wider text-paper underline">
                    Download case file
                  </button>
                )}
                <span>
                  {selectedId ? `${sessionRef(selectedId)}, ` : ""}
                  {tab === "transcript" ? "English, as the agent reads it" : "every stored event, oldest first"}
                </span>
              </span>
            </div>
            <div ref={transcriptRef} className="min-h-0 flex-1 overflow-y-auto">
              {tab === "audit" ? (
                <AuditTrail events={revealed.events} />
              ) : revealed.messages.length === 0 ? (
                <p className="p-4 text-sm text-muted">
                  Nothing said yet. Open the resident link on a phone — the QR is on the left.
                </p>
              ) : (
                <ul>
                  {revealed.messages.map((m) => (
                    <li key={m.seq} className={`grid grid-cols-[72px_80px_1fr] gap-x-3 border-b ${RULE} px-4 py-1.5`}>
                      <span className="font-mono text-xs text-muted">{new Date(m.at).toTimeString().slice(0, 8)}</span>
                      <span className={`font-mono text-xs uppercase ${m.from === "agent" ? "text-accent" : ""}`}>
                        {m.from === "resident" ? "Resident" : "Agent"}
                      </span>
                      <div className="min-w-0">
                        <div className="text-sm">&ldquo;{m.textEn}&rdquo;</div>
                        {m.lang !== "en" && (
                          <div className="text-xs text-muted">
                            {m.lang}: <bdi lang={m.lang} dir={m.lang === "ar" ? "rtl" : "ltr"}>«{m.text}»</bdi>
                          </div>
                        )}
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </section>

          {/* AGENT PANEL */}
          <aside
            className={`pointer-events-auto absolute inset-y-0 right-0 flex w-[560px] flex-col overflow-y-auto border-l ${RULE} bg-ink/95`}
            style={{ boxShadow: "var(--shadow-float)" }}
          >
            <Bar title={`Agent ${selectedId ? sessionRef(selectedId) : ""}`}>
              {selectedSummary?.agentMode === "scripted" && <span>Scripted mode</span>}
              {selectedSummary?.agentMode === "live" && <span className="text-accent">Live model</span>}
            </Bar>
            {approveError && (
              <div className={`border-b ${RULE} px-4 py-2 text-xs`}>Approve failed. Nothing was sent. Try again.</div>
            )}

            {selectedSummary && (
              <div className={`border-b ${RULE} px-4 py-2`}>
                <p className="flex items-baseline justify-between gap-4 text-sm">
                  <span className="font-medium">{SIGNAL_TITLE[selectedSummary.signal.type]}</span>
                  {selectedSummary.signal.amountPence != null && (
                    <span className="font-mono">{pounds(selectedSummary.signal.amountPence)}</span>
                  )}
                </p>
                <p className="text-xs text-muted">
                  {selectedSummary.signal.note}. Flagged{" "}
                  {selectedSummary.signal.type === "missed_council_tax_instalment"
                    ? "from Demo Council\u2019s payment records"
                    : "by the cash-flow forecast"}{" "}
                  on{" "}
                  {new Date(selectedSummary.signal.occurredAt).toLocaleDateString("en-GB", {
                    day: "numeric",
                    month: "short",
                    timeZone: "UTC",
                  })}
                  .
                </p>
                {selectedSummary.subject === "business" && CAFE_LOOPS.length > 0 && (
                  <p className="mt-1 text-xs">
                    This business is in {CAFE_LOOPS.length} debt loops with others on the street (synthetic invoices). Clearing
                    them would cancel <span className="font-mono">{pounds(CAFE_CANCELLED)}</span> of what it owes with{" "}
                    <span className="font-mono">{pounds(0)}</span> moved.{" "}
                    <Link href="/commons/loops" className="text-accent underline">
                      Open Commons
                    </Link>
                  </p>
                )}
              </div>
            )}

            {/* STEP RAIL */}
            <ol className={`grid shrink-0 grid-cols-6 border-b ${RULE}`}>
              {STEPS.map((s, i) => (
                <li
                  key={s}
                  aria-current={i === stepIndex ? "step" : undefined}
                  className={`border-t-2 px-2 py-1.5 font-mono text-[11px] uppercase tracking-wide ${
                    i === stepIndex ? "border-accent text-accent" : i < stepIndex ? "border-paper" : "border-transparent text-muted"
                  }`}
                >
                  <span className="block text-muted">{i + 1}</span>
                  {s}
                </li>
              ))}
            </ol>
            {revealed.messages.length === 0 && (
              <p className={`border-b ${RULE} px-4 py-1.5 text-xs text-muted`}>Waiting for the resident</p>
            )}
            {revealed.skillGap && (
              <div className={`border-b ${RULE} px-4 py-2`}>
                <p className="text-sm font-medium">No skill for this council</p>
                <p className="truncate text-xs text-muted">Logged as a skill gap: {revealed.skillGap}</p>
              </div>
            )}

            {/* FACTS */}
            <Bar title="Facts, with the resident's words">
              <span>{facts.length}</span>
            </Bar>
            <ul className="shrink-0">
              {facts.map((f) => (
                <li
                  key={f.key}
                  className={`grid grid-cols-[168px_104px_1fr] items-baseline gap-x-3 border-b ${RULE} px-4 py-1 ${landed.has(f.key) ? "fact-land" : ""}`}
                >
                  <span className="truncate font-mono text-xs text-muted">{f.key}</span>
                  <span className="truncate font-mono text-sm font-medium">{String(f.value)}</span>
                  <div className="min-w-0">
                    {(f.quoteEn ?? f.quote) && (
                      <div className="truncate text-xs">&ldquo;{f.quoteEn ?? f.quote}&rdquo;</div>
                    )}
                    {f.quote && f.quoteEn && f.quote !== f.quoteEn && (
                      <div className="truncate text-xs text-muted">
                        <bdi>«{f.quote}»</bdi>
                      </div>
                    )}
                  </div>
                </li>
              ))}
              {facts.length === 0 && <li className={`border-b ${RULE} px-4 py-2 text-xs text-muted`}>No facts yet.</li>}
            </ul>

            {/* SKILLS */}
            <Bar title="Skills checked">
              <span>{caseSkills.length}</span>
            </Bar>
            <ul className="shrink-0">
              {caseSkills.map((s) => {
                const result = revealed.skillResults[s.id];
                const label = !s.enabled
                  ? "not enabled"
                  : result
                    ? skillLabel(result.status, "fact" in result ? result.fact : undefined)
                    : "not checked";
                return (
                  <li key={s.id} className={`flex items-baseline justify-between gap-4 border-b ${RULE} px-4 py-0.5`}>
                    <span className="min-w-0 text-sm">
                      {s.title}
                      {result?.status === "applies" && (
                        <span className="block">
                          <SourceLink version={s.version} url={s.sourceUrl} />
                        </span>
                      )}
                    </span>
                    <span
                      key={label}
                      className={`fact-land shrink-0 font-mono text-xs uppercase ${result?.status === "applies" ? "font-medium" : "text-muted"}`}
                    >
                      {label}
                    </span>
                  </li>
                );
              })}
            </ul>

            {/* CASEWORKER TRAY */}
            <Bar title="Caseworker tray">
              {liveQueue.length > 0 && selectedSummary && (
                <span className="font-sans normal-case tracking-normal text-paper">
                  <StatusTag status={selectedSummary.status} />
                </span>
              )}
            </Bar>
            <ul className="shrink-0">
              {trayDrafts.length === 0 && (
                <li className={`border-b ${RULE} px-4 py-2 text-xs text-muted`}>No drafted items yet.</li>
              )}
              {trayDrafts.map((draft, i) => {
                const agreed = revealed.consentDraftIds?.includes(draft.id);
                const queueItem = liveQueue.find((q) => q.draft.id === draft.id);
                const approved =
                  revealed.approvedQueueIds.includes(queueItem?.id ?? "") || queueItem?.state === "approved";
                return (
                  <li
                    key={draft.id}
                    className={`fact-land flex items-center justify-between gap-4 border-b ${RULE} px-4 py-2`}
                    style={{ animationDelay: `${i * 120}ms` }}
                  >
                    <div className="min-w-0">
                      <button
                        aria-haspopup="dialog"
                        title="Open the full request"
                        onClick={() => setDetailDraftId(draft.id)}
                        className="block text-left text-sm underline decoration-[color:var(--hairline)] underline-offset-4 hover:decoration-current"
                      >
                        {draft.title}
                        {draft.amountPence != null && <span className="ms-2 font-mono">{pounds(draft.amountPence)}</span>}
                      </button>
                      {openDrafts.includes(draft.id) && (
                        <p className={`my-1 border-l ${RULE} ps-3 text-xs`}>{draft.body}</p>
                      )}
                      <SourceLink version={draft.version} url={draft.sourceUrl} />
                      <div key={String(agreed)} className={`fact-land text-xs ${agreed ? "" : "text-muted"}`}>
                        {agreed ? "Resident agreed to share this" : "Waiting for the resident to agree"}
                      </div>
                    </div>
                    {queueItem && approved && (
                      <span className="shrink-0 text-xs text-signal-green">Reviewed by caseworker</span>
                    )}
                    {queueItem && !approved && !isCaseworker && (
                      <span className="shrink-0 text-xs text-muted">Referral received</span>
                    )}
                    {isCaseworker && queueItem && !approved && (
                      <button
                        onClick={() => approve(queueItem.id)}
                        className="shrink-0 rounded-[3px] bg-accent px-4 py-1.5 text-sm font-medium text-ink hover:opacity-90"
                      >
                        Approve
                        {queueItem.id === nextApproval?.id && <kbd className="ms-2 font-mono text-xs opacity-70">A</kbd>}
                      </button>
                    )}
                  </li>
                );
              })}
            </ul>

            {ownSteps.length > 0 && (
              <>
                <Bar title="The resident does these themselves">
                  <span>needs no caseworker</span>
                </Bar>
                <ul className="shrink-0">
                  {ownSteps.map((step) => (
                    <li key={step.id} className={`fact-land border-b ${RULE} px-4 py-2`}>
                      <div className="text-sm">{step.title}</div>
                      <SourceLink version={step.version} url={step.sourceUrl} />
                      {openDrafts.includes(step.id) && <p className={`my-1 border-l ${RULE} ps-3 text-xs`}>{step.body}</p>}
                    </li>
                  ))}
                </ul>
              </>
            )}

            {caseSkills
              .filter((s) => showDevin && s.origin === "devin")
              .map((s) => {
                const run = devinRuns.find((r) => r.skillId === s.id);
                return run ? (
                  <div key={s.id} className="px-4">
                    <DevinPanel run={run} skill={s} canEnable={isCaseworker} />
                  </div>
                ) : null;
              })}
          </aside>
        </div>
      </div>

      {messagesOpen && (
        <MessagesDialog
          cases={cases}
          hub={hub}
          canSend={isCaseworker}
          onChanged={() => setHubTick((n) => n + 1)}
          onClose={() => setMessagesOpen(false)}
        />
      )}
      {impactOpen && <ImpactDialog counts={{ ...workload, medianReferralMs }} onClose={() => setImpactOpen(false)} />}

      {detailDraftId && selectedId && (
        <TrayDetail
          caseId={selectedId}
          draftId={detailDraftId}
          skills={skills}
          canApprove={isCaseworker}
          onApprove={approve}
          onClose={() => setDetailDraftId(null)}
        />
      )}

      <footer className={`flex h-7 shrink-0 items-center justify-between border-t ${RULE} bg-ink-raise px-4 font-mono text-[11px] uppercase tracking-wider text-muted`}>
        <span className="flex gap-6">
          <span>
            <kbd className="text-paper">↑ ↓</kbd> case
          </span>
          <span>
            <kbd className="text-paper">T</kbd> transcript / audit trail
          </span>
          <span>
            <kbd className="text-paper">W</kbd> council impact: time, money, resources
          </span>
          <span>
            <kbd className="text-paper">D</kbd> read the drafts
          </span>
          <Link href="/commons" className="underline">
            <kbd className="text-paper">C</kbd> community: scam warnings
          </Link>
          {isCaseworker && (
            <span>
              <kbd className="text-paper">A</kbd> approve next item
            </span>
          )}
        </span>
        <span className="flex gap-6">
          <span>{fetchError ? "Feed lost, retrying" : "Feed every 1 s"}</span>
          <span>{isCaseworker ? "Caseworker view" : "Observer view"}</span>
        </span>
      </footer>
    </div>
  );
}
