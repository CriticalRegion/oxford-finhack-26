"use client";

// The resident's dashboard: one screen with where the case stands, what the council has sent, the plan,
// and one-tap doors to the assistant, the self-check and Commons. Read from GET /api/cases/:id.
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import type { ActionDraft, Case, CouncilMessage } from "@contracts/types";
import { ResidentNav } from "./ResidentNav";

const RULE = "border-[color:var(--hairline)]";
const CARD = `flex min-h-0 flex-col rounded-panel border ${RULE} bg-paper`;
const HEAD = `flex items-center justify-between gap-3 border-b ${RULE} px-4 py-2 text-sm font-medium`;
const PRIMARY = "inline-flex min-h-11 items-center justify-center rounded-panel bg-accent px-5 text-sm font-medium text-paper";
const QUIET = `inline-flex min-h-11 items-center justify-center rounded-panel border ${RULE} px-4 text-sm`;
const pounds = (pence: number) =>
  `£${(pence / 100).toLocaleString("en-GB", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
const day = (iso: string) =>
  new Date(iso.length === 10 ? `${iso}T12:00:00Z` : iso).toLocaleDateString("en-GB", { day: "numeric", month: "long", timeZone: "UTC" });
const when = (iso: string) => new Date(iso).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" });
const KIND: Record<CouncilMessage["kind"], string> = { reminder: "Payment reminder", scam_warning: "Scam warning", note: "Note" };

function standing(c: Case): { title: string; next: string; button: string } {
  if (c.status === "Action recorded" || c.status === "Closed")
    return { title: c.outcomeLabel ?? "Reviewed by caseworker", next: "A caseworker has reviewed what you sent. The council decides and will tell you the outcome.", button: "Open your plan" };
  if (c.status === "Needs review")
    return { title: c.outcomeLabel ?? "Referral received", next: "Demo Council has what you agreed to send. A caseworker reviews each item.", button: "Open your plan" };
  if (c.awaiting === "resident_consent")
    return { title: "Ready for you to check", next: "The assistant has found what may help. Check it and choose whether to send it.", button: "Check and send" };
  if (c.status === "Assessing" || c.status === "Awaiting response")
    return { title: "The assistant is waiting for your answer", next: "One or two more answers and it can check what help applies.", button: "Continue with the assistant" };
  return { title: "A council tax payment was missed", next: "Tell the assistant what happened. It takes about two minutes and nothing is sent unless you agree.", button: "Talk to the assistant" };
}

export function HomeApp({ caseId }: { caseId: string }) {
  const [c, setCase] = useState<Case | null>(null);
  const [missing, setMissing] = useState(false);
  const [report, setReport] = useState("");
  const [reportState, setReportState] = useState<"idle" | "sending" | "sent" | "failed">("idle");

  const load = useCallback(async () => {
    try {
      const res = await fetch(`/api/cases/${caseId}`, { cache: "no-store" });
      if (res.status === 404) return setMissing(true);
      if (res.ok) setCase((await res.json()) as Case);
    } catch {
      // keep what is on screen; the next poll retries
    }
  }, [caseId]);
  useEffect(() => {
    const first = setTimeout(load, 0);
    const t = setInterval(load, 2000);
    return () => {
      clearTimeout(first);
      clearInterval(t);
    };
  }, [load]);

  async function sendReport() {
    if (!report.trim()) return;
    setReportState("sending");
    try {
      const res = await fetch(`/api/cases/${caseId}/scam-report`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ text: report.trim().slice(0, 500) }),
      });
      setReportState(res.ok ? "sent" : "failed");
      if (res.ok) setReport("");
    } catch {
      setReportState("failed");
    }
    load();
  }

  if (missing) return <p className="p-6 text-sm">We could not find that case reference.</p>;
  if (!c) return <p className="p-6 text-sm text-muted">Loading your dashboard</p>;

  const ref = c.id.replace(/^case-/, "").toUpperCase();
  const s = standing(c);
  const messages = c.events
    .filter((e) => e.type === "council_message")
    .map((e) => ({ seq: e.seq, at: e.at, ...(e.data as unknown as CouncilMessage) }))
    .reverse();
  const reported = c.events.filter((e) => e.type === "scam_reported").length;
  const own: ActionDraft[] = Object.values(c.skillResults).flatMap((r) =>
    r.status === "applies" && r.action.kind === "self_help" ? [r.action] : [],
  );
  const withCouncil =
    c.queue.length > 0
      ? c.queue.map((q) => ({ id: q.id, title: q.draft.title, state: q.state === "approved" ? "Reviewed by caseworker" : "Waiting for a caseworker" }))
      : c.drafts.filter((d) => d.kind !== "self_help").map((d) => ({ id: d.id, title: d.title, state: "Waiting for you to agree" }));
  const talk = `/resident/${c.id}`;

  return (
    <div className="flex min-h-screen flex-col bg-paper-warm text-ink lg:h-screen">
      <header className={`shrink-0 border-b ${RULE} bg-paper`}>
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-x-6 gap-y-1 px-4 py-3">
          <div className="flex items-baseline gap-3">
            <span className="text-lg font-medium">Your council tax</span>
            <span className="font-mono text-[11px] uppercase tracking-wider text-muted">Demo Council</span>
          </div>
          <ResidentNav current="dashboard" caseId={c.id} />
          <div className="flex items-center gap-2 font-mono text-xs text-muted">
            <span className={`rounded-full border ${RULE} px-3 py-1`}>Case ref {ref}</span>
            <span className={`rounded-full border ${RULE} px-3 py-1`}>Synthetic case</span>
          </div>
        </div>
      </header>

      <main className="mx-auto grid min-h-0 w-full max-w-7xl flex-1 gap-4 p-4 lg:grid-cols-3 lg:grid-rows-[auto_minmax(0,1fr)]">
        <section className={`${CARD} lg:col-span-2`}>
          <div className="flex flex-wrap items-center justify-between gap-4 p-4">
            <div className="min-w-0">
              <p className="font-mono text-[11px] uppercase tracking-wider text-muted">Where things stand</p>
              <p className="text-xl font-medium leading-tight">{s.title}</p>
              <p className="mt-1 max-w-xl text-sm">{s.next}</p>
            </div>
            <Link href={talk} className={PRIMARY}>
              {s.button}
            </Link>
          </div>
        </section>

        <section className={CARD}>
          <dl className="grid grid-cols-2 gap-x-4 p-4">
            <div>
              <dt className="font-mono text-[11px] uppercase tracking-wider text-muted">Missed payment</dt>
              <dd className="font-mono text-xl">{c.signal.amountPence != null ? pounds(c.signal.amountPence) : "none"}</dd>
              <dd className="text-xs text-muted">{day(c.signal.occurredAt)}</dd>
            </div>
            <div>
              <dt className="font-mono text-[11px] uppercase tracking-wider text-muted">Next instalment due</dt>
              <dd className="font-mono text-xl">{c.nextInstalmentDue ? day(c.nextInstalmentDue) : "not set"}</dd>
              <dd className="text-xs text-muted">We remind you three days before</dd>
            </div>
          </dl>
        </section>

        <section className={CARD}>
          <h2 className={HEAD}>
            Messages from Demo Council <span className="font-mono text-xs text-muted">{messages.length}</span>
          </h2>
          <ul className="min-h-0 flex-1 overflow-y-auto">
            {messages.length === 0 && <li className="px-4 py-3 text-sm text-muted">No messages yet. Reminders and warnings from the council appear here.</li>}
            {messages.map((m) => (
              <li key={m.seq} className={`border-b ${RULE} px-4 py-2`}>
                <p className="flex items-baseline justify-between gap-3 text-xs">
                  <span className={`font-medium ${m.kind === "scam_warning" ? "text-signal-red" : ""}`}>{KIND[m.kind] ?? "Message"}</span>
                  <span className="font-mono text-muted">{when(m.at)}</span>
                </p>
                <p className="text-sm">{m.text}</p>
                <p className="text-xs text-muted">{m.sentBy === "schedule" ? "Sent automatically" : "Sent by a caseworker"}</p>
              </li>
            ))}
          </ul>
        </section>

        <section className={CARD}>
          <h2 className={HEAD}>
            Your plan <span className="font-mono text-xs text-muted">{own.length + withCouncil.length}</span>
          </h2>
          <div className="min-h-0 flex-1 overflow-y-auto">
            {own.length + withCouncil.length === 0 && (
              <p className="px-4 py-3 text-sm text-muted">Nothing yet. Your plan appears here once the assistant has checked what applies.</p>
            )}
            {own.length > 0 && <p className="px-4 pt-3 font-mono text-[11px] uppercase tracking-wider text-muted">Do this yourself today</p>}
            {own.map((a) => (
              <details key={a.id} className={`border-b ${RULE} px-4 py-2`}>
                <summary className="cursor-pointer text-sm font-medium">{a.title}</summary>
                <p className="mt-1 text-sm">{a.body}</p>
                {a.sourceUrl && (
                  <a href={a.sourceUrl} target="_blank" rel="noreferrer" className="text-xs underline">
                    official source ↗
                  </a>
                )}
              </details>
            ))}
            {withCouncil.length > 0 && <p className="px-4 pt-3 font-mono text-[11px] uppercase tracking-wider text-muted">With Demo Council</p>}
            {withCouncil.map((w) => (
              <p key={w.id} className={`flex items-baseline justify-between gap-3 border-b ${RULE} px-4 py-2 text-sm`}>
                <span>{w.title}</span>
                <span className="shrink-0 text-xs text-muted">{w.state}</span>
              </p>
            ))}
          </div>
        </section>

        <section className={CARD}>
          <h2 className={HEAD}>Report a suspicious message</h2>
          <div className="flex min-h-0 flex-1 flex-col gap-2 overflow-y-auto p-4">
            <label className="text-sm font-medium" htmlFor="report">
              Had a message you are not sure about?
            </label>
            <textarea
              id="report"
              value={report}
              onChange={(e) => {
                setReport(e.target.value);
                setReportState("idle");
              }}
              rows={4}
              placeholder="Paste or type the message"
              className={`rounded-panel border ${RULE} bg-paper-warm p-2 text-sm`}
            />
            <button onClick={sendReport} disabled={reportState === "sending" || !report.trim()} className={`${QUIET} disabled:opacity-50`}>
              Report to Demo Council
            </button>
            <p className="text-xs text-muted" role="status">
              {reportState === "sent"
                ? "Reported. A caseworker checks it once, and if it is a scam everyone is warned."
                : reportState === "failed"
                  ? "That did not send. Try again."
                  : reported > 0
                    ? `You have reported ${reported}. Demo Council never asks for a password, a code or a payment by message.`
                    : "Demo Council never asks for a password, a code or a payment by message."}
            </p>
            <Link href="/commons" className="mt-auto text-sm underline">
              See the warnings your neighbours&rsquo; reports have triggered
            </Link>
          </div>
        </section>
      </main>
    </div>
  );
}
