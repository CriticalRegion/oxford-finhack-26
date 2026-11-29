"use client";

// The message hub from the council's side: payment reminders and scam reports. Everything here is stored
// as case events; nothing is sent by SMS or email.
import { useEffect, useRef, useState } from "react";
import type { CaseEvent, CaseSummary, CouncilMessage } from "@contracts/types";

const RULE = "border-[color:var(--hairline)]";
const BAR = `flex h-7 shrink-0 items-center justify-between gap-4 border-b ${RULE} bg-ink-raise px-4 font-mono text-[11px] uppercase tracking-wider text-muted`;
const ref = (id: string) => id.replace(/^case-/, "").toUpperCase();
const day = (iso: string) => new Date(`${iso}T12:00:00Z`).toLocaleDateString("en-GB", { day: "numeric", month: "short", timeZone: "UTC" });
const clock = (iso: string) => new Date(iso).toTimeString().slice(0, 5);
const SOON_DAYS = 3;

export interface HubEvents { caseId: string; events: CaseEvent[] }
type Due = CaseSummary;
const message = (e: CaseEvent) => e.data as unknown as CouncilMessage & { report?: { caseId: string; seq: number } };

export function hubCounts(hub: HubEvents[]) {
  const sent = hub.flatMap((h) => h.events.filter((e) => e.type === "council_message"));
  return {
    reminders: sent.filter((e) => message(e).kind === "reminder").length,
    warningsDelivered: sent.filter((e) => message(e).kind === "scam_warning").length,
    reports: hub.reduce((n, h) => n + h.events.filter((e) => e.type === "scam_reported").length, 0),
  };
}
export function pendingReports(hub: HubEvents[]) {
  const confirmed = new Set(
    hub.flatMap((h) => h.events.flatMap((e) => (e.type === "council_message" && message(e).report ? [`${message(e).report!.caseId}:${message(e).report!.seq}`] : []))),
  );
  return hub.flatMap((h) =>
    h.events
      .filter((e) => e.type === "scam_reported" && !confirmed.has(`${h.caseId}:${e.seq}`))
      .map((e) => ({ caseId: h.caseId, seq: e.seq, at: e.at, text: String(e.data.text ?? "") })),
  );
}

async function post(path: string, body: unknown) {
  const res = await fetch(path, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) });
  if (!res.ok) throw new Error(`${res.status}`);
}

export function MessagesDialog({
  cases,
  hub,
  canSend,
  onChanged,
  onClose,
}: {
  cases: CaseSummary[];
  hub: HubEvents[];
  canSend: boolean;
  onChanged: () => void;
  onClose: () => void;
}) {
  const closeRef = useRef<HTMLButtonElement>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    closeRef.current?.focus();
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") { e.stopPropagation(); onClose(); } };
    window.addEventListener("keydown", onKey, true);
    return () => window.removeEventListener("keydown", onKey, true);
  }, [onClose]);

  const households = (cases as Due[]).filter((c) => c.subject === "household");
  const lastReminder = (id: string) =>
    hub.find((h) => h.caseId === id)?.events.filter((e) => e.type === "council_message" && message(e).kind === "reminder").at(-1);
  // FAKE: "today" for the schedule is the day the demo runs; there is no real scheduler behind the button.
  const daysTo = (iso: string) => Math.round((Date.parse(`${iso}T00:00:00Z`) - Date.parse(new Date().toISOString().slice(0, 10) + "T00:00:00Z")) / 86400000);
  const rows = households
    .filter((c) => c.nextInstalmentDue)
    .sort((a, b) => a.nextInstalmentDue!.localeCompare(b.nextInstalmentDue!));
  const due = rows.filter((c) => daysTo(c.nextInstalmentDue!) >= 0 && daysTo(c.nextInstalmentDue!) <= SOON_DAYS && !lastReminder(c.id));
  const pending = pendingReports(hub);
  const warnings = (hub.find((h) => households.some((c) => c.id === h.caseId))?.events ?? [])
    .filter((e) => e.type === "council_message" && message(e).kind === "scam_warning")
    .reverse();

  const reminderText = (c: Due) =>
    `Reminder from Demo Council: your next council tax instalment is due on ${day(c.nextInstalmentDue!)}. If you cannot pay it, reply here and we will check what help applies before anything else happens.`;

  async function run(work: () => Promise<void>) {
    setBusy(true);
    setError(null);
    try {
      await work();
    } catch {
      setError("That was not sent. Nothing changed. Try again.");
    }
    setBusy(false);
    onChanged();
  }
  const remind = (list: Due[], sentBy: CouncilMessage["sentBy"]) =>
    run(async () => {
      for (const c of list) await post(`/api/cases/${c.id}/messages`, { kind: "reminder", text: reminderText(c), sentBy });
    });
  const confirm = (r: { caseId: string; seq: number; text: string }) =>
    run(() =>
      post("/api/messages/broadcast", {
        kind: "scam_warning",
        sentBy: "caseworker",
        report: { caseId: r.caseId, seq: r.seq },
        text: `Scam warning from Demo Council. People in this area are being sent this message: "${r.text.slice(0, 150)}". Demo Council did not send it. Do not click the link or reply to it. We never ask for card details, security codes or payment by message. If you have already given your details, call your bank on the number on your card. Not sure about a message? Report it here.`.slice(0, 500),
      }),
    );

  // FAKE: stands in for a resident tapping "Report" on their phone, so the flow can be shown without a second device.
  const simulateReport = () =>
    run(() =>
      post(`/api/cases/${households.find((c) => c.id.startsWith("case-sim"))?.id ?? households[0]?.id}/scam-report`, {
        text: "Demo Council: you are owed a council tax refund of £284. Claim within 24 hours at dc-refund-claim.example and confirm your card details.",
      }),
    );

  const button = `shrink-0 rounded-[3px] border ${RULE} px-3 py-1 text-sm hover:bg-ink-raise disabled:opacity-50`;
  const primary = "shrink-0 rounded-[3px] bg-accent px-3 py-1 text-sm font-medium text-ink hover:opacity-90 disabled:opacity-50";

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center" role="presentation">
      <button aria-label="Close" tabIndex={-1} onClick={onClose} className="absolute inset-0 cursor-default bg-[rgba(4,10,20,0.72)]" />
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Messages to residents"
        className={`relative flex max-h-[86vh] w-[1320px] max-w-[94vw] flex-col border ${RULE} bg-ink text-paper shadow-[0_24px_64px_rgba(0,0,0,0.6)]`}
      >
        <header className={`flex shrink-0 items-center justify-between gap-6 border-b ${RULE} bg-ink-raise px-5 py-3`}>
          <div>
            <h2 className="text-lg font-medium">Messages to residents</h2>
            <p className="font-mono text-[11px] uppercase tracking-wider text-muted">
              Delivered to each resident&rsquo;s Frontline inbox · no SMS or email is sent in this demo
            </p>
          </div>
          <button ref={closeRef} onClick={onClose} className={`shrink-0 border ${RULE} px-3 py-1 font-mono text-[11px] uppercase tracking-wider text-muted hover:text-paper`}>
            Close <kbd className="ms-1 opacity-70">Esc</kbd>
          </button>
        </header>
        {error && <div className={`border-b ${RULE} px-5 py-2 text-xs`}>{error}</div>}

        <div className="grid min-h-0 flex-1 grid-cols-2">
          <section className={`flex min-h-0 flex-col border-r ${RULE}`}>
            <div className={BAR}>
              <span>Payment reminders, before a payment is missed</span>
              <span>{due.length} due within {SOON_DAYS} days</span>
            </div>
            <div className={`flex items-center justify-between gap-4 border-b ${RULE} px-4 py-2`}>
              <p className="text-xs text-muted">
                The schedule reminds every household {SOON_DAYS} days before an instalment. Here the operator runs it by hand;
                a live council would run it each morning.
              </p>
              {canSend && (
                <button disabled={busy || due.length === 0} onClick={() => remind(due, "schedule")} className={primary}>
                  Send due reminders ({due.length})
                </button>
              )}
            </div>
            <ul className="min-h-0 flex-1 overflow-y-auto">
              {rows.length === 0 && <li className={`border-b ${RULE} px-4 py-2 text-xs text-muted`}>No instalment dates are seeded yet.</li>}
              {rows.map((c) => {
                const last = lastReminder(c.id);
                const days = daysTo(c.nextInstalmentDue!);
                return (
                  <li key={c.id} className={`grid grid-cols-[84px_1fr_auto] items-center gap-x-3 border-b ${RULE} px-4 py-1.5`}>
                    <span className="font-mono text-xs">{ref(c.id)}</span>
                    <span className="min-w-0 text-sm">
                      Instalment due {day(c.nextInstalmentDue!)}
                      <span className="ms-2 text-xs text-muted">
                        {days < 0 ? "date passed" : days === 0 ? "today" : `in ${days} ${days === 1 ? "day" : "days"}`}
                        {last ? `, reminded ${clock(last.at)} by ${message(last).sentBy === "schedule" ? "the schedule" : "a caseworker"}` : ""}
                      </span>
                    </span>
                    {canSend && (
                      <button disabled={busy} onClick={() => remind([c], "caseworker")} className={button}>
                        {last ? "Send again" : "Send reminder"}
                      </button>
                    )}
                  </li>
                );
              })}
            </ul>
          </section>

          <section className="flex min-h-0 flex-col">
            <div className={BAR}>
              <span>Scam reports from residents</span>
              <span>{pending.length} waiting</span>
            </div>
            {canSend && (
              <div className={`flex items-center justify-between gap-4 border-b ${RULE} px-4 py-2`}>
                <p className="text-xs text-muted">
                  Residents report from their dashboard or the assistant. For the demo, one can be simulated here.
                </p>
                <button disabled={busy} onClick={simulateReport} className={button}>
                  Simulate a resident&rsquo;s report
                </button>
              </div>
            )}
            <ul className="shrink-0">
              {pending.length === 0 && (
                <li className={`border-b ${RULE} px-4 py-2 text-xs text-muted`}>
                  No report is waiting. Residents report a suspicious message from their phone.
                </li>
              )}
              {pending.map((r) => (
                <li key={`${r.caseId}:${r.seq}`} className={`fact-land flex items-center justify-between gap-4 border-b ${RULE} px-4 py-2`}>
                  <div className="min-w-0">
                    <div className="font-mono text-xs text-muted">
                      {clock(r.at)} {ref(r.caseId)} reported
                    </div>
                    <div className="text-sm">&ldquo;{r.text}&rdquo;</div>
                  </div>
                  {canSend && (
                    <button disabled={busy} onClick={() => confirm(r)} className={primary}>
                      Confirm and warn everyone
                    </button>
                  )}
                </li>
              ))}
            </ul>
            <div className={BAR}>
              <span>Warnings sent to every resident</span>
              <span>{warnings.length}</span>
            </div>
            <ul className="min-h-0 flex-1 overflow-y-auto">
              {warnings.length === 0 && <li className={`border-b ${RULE} px-4 py-2 text-xs text-muted`}>None yet.</li>}
              {warnings.map((e) => (
                <li key={e.seq} className={`grid grid-cols-[56px_1fr] gap-x-3 border-b ${RULE} px-4 py-2`}>
                  <span className="font-mono text-xs text-muted">{clock(e.at)}</span>
                  <span className="text-xs">{message(e).text}</span>
                </li>
              ))}
            </ul>
          </section>
        </div>
        <footer className={`border-t ${RULE} px-5 py-2 font-mono text-[11px] uppercase tracking-wider text-muted`}>
          Demo Council · synthetic cases · one caseworker click per warning, however many residents it reaches
        </footer>
      </div>
    </div>
  );
}
