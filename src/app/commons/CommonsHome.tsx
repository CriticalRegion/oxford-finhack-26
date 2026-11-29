"use client";

// Community: one resident's scam report, confirmed once by a caseworker, warns every resident's inbox.
// Everything on this page is read from stored case events; the two "simulate" buttons post through the real routes.
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import type { Case, CasesResponse, CouncilMessage } from "@contracts/types";
import { findLoops } from "@/lib/commons/netting";
import { STREET_INVOICES } from "@/lib/commons/seed";

const RULE = "border-[color:var(--hairline)]";
const BAR = `flex h-7 shrink-0 items-center justify-between gap-4 border-b ${RULE} bg-ink-raise px-4 font-mono text-[11px] uppercase tracking-wider text-muted`;
const pounds = (pence: number) => `£${(pence / 100).toLocaleString("en-GB", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
const ref = (id: string) => id.replace(/^case-/, "").toUpperCase();
const NETTING = findLoops(STREET_INVOICES);
const msg = (e: Case["events"][number]) => e.data as unknown as CouncilMessage & { report?: { caseId: string; seq: number } };

// FAKE: two invented scam messages, so the flow can be shown without a second phone.
const SCAMS = [
  { label: "Fake council tax refund text", text: "Demo Council: you are owed a council tax refund of £284. Claim within 24 hours at dc-refund-claim.example and confirm your card details." },
  { label: "Fake bailiff phone call", text: "A caller says they are a bailiff for Demo Council and that your goods will be taken today unless you pay £390 by bank transfer over the phone." },
];
const warning = (text: string) =>
  `Scam warning from Demo Council. A resident in your area reported this: "${text.slice(0, 150)}". Demo Council did not send it. Do not click, reply or pay. We never ask for card details, security codes or payment by message or phone. If you have already paid or given details, call your bank on the number on your card. Not sure about a message? Report it in your inbox.`.slice(0, 500);

async function post(path: string, body: unknown) {
  const res = await fetch(path, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) });
  if (!res.ok) throw new Error(String(res.status));
}

export function CommonsHome() {
  const [cases, setCases] = useState<Case[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(false);

  const load = useCallback(async () => {
    try {
      const list = (await (await fetch("/api/cases", { cache: "no-store" })).json()) as CasesResponse;
      const full = await Promise.all(
        list.cases.filter((c) => c.subject === "household").map(async (c) => (await (await fetch(`/api/cases/${c.id}`, { cache: "no-store" })).json()) as Case),
      );
      setCases(full);
    } catch {
      // keep the last known state; the next poll retries
    }
  }, []);
  useEffect(() => {
    const first = setTimeout(load, 0);
    const t = setInterval(load, 3000);
    return () => {
      clearTimeout(first);
      clearInterval(t);
    };
  }, [load]);

  const reports = cases.flatMap((c) => c.events.filter((e) => e.type === "scam_reported").map((e) => ({ caseId: c.id, seq: e.seq, at: e.at, text: String(e.data.text ?? "") })));
  const warnings = (cases[0]?.events ?? []).filter((e) => e.type === "council_message" && msg(e).kind === "scam_warning");
  const confirmed = new Set(warnings.flatMap((e) => (msg(e).report ? [`${msg(e).report!.caseId}:${msg(e).report!.seq}`] : [])));
  const pending = reports.filter((r) => !confirmed.has(`${r.caseId}:${r.seq}`));
  const warnedCount = (c: Case) => c.events.filter((e) => e.type === "council_message" && msg(e).kind === "scam_warning").length;
  const delivered = cases.reduce((n, c) => n + warnedCount(c), 0);

  async function run(work: () => Promise<void>) {
    setBusy(true);
    setError(false);
    try {
      await work();
    } catch {
      setError(true);
    }
    await load();
    setBusy(false);
  }
  const simulate = (i: number) => {
    const untouched = cases.filter((c) => !c.events.some((e) => e.type === "scam_reported"));
    const reporter = untouched[(i * 5 + 3) % Math.max(untouched.length, 1)] ?? cases[0];
    return run(() => post(`/api/cases/${reporter.id}/scam-report`, { text: SCAMS[i].text }));
  };
  const confirm = (r: (typeof reports)[number]) =>
    run(() => post("/api/messages/broadcast", { kind: "scam_warning", sentBy: "caseworker", report: { caseId: r.caseId, seq: r.seq }, text: warning(r.text) }));

  const stepNow = pending.length > 0 ? 2 : 1;
  const step = (n: number, title: string, hint: string) => (
    <div className={`flex items-center gap-3 border-b ${RULE} px-4 py-2 ${n === stepNow ? "bg-ink-raise" : ""}`}>
      <span
        className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full font-mono text-sm ${
          n === stepNow ? "bg-accent text-ink" : `border ${RULE} text-muted`
        }`}
      >
        {n}
      </span>
      <div className="min-w-0">
        <div className="text-base font-medium">{title}</div>
        <div className="text-xs text-muted">{hint}</div>
      </div>
    </div>
  );

  const stat = [
    [reports.length, "reports from residents"],
    [warnings.length, "caseworker confirmations, one click each"],
    [delivered, "warnings in residents' inboxes"],
    [Math.max(delivered - reports.length, 0), "residents warned without contacting the council"],
  ] as const;

  return (
    <div data-surface="ink" className="flex min-h-screen w-screen flex-col text-paper lg:h-screen">
      <header className={`shrink-0 border-b ${RULE}`}>
        <div className="flex h-12 items-stretch">
          <div className={`flex w-[280px] shrink-0 items-baseline gap-3 border-r ${RULE} px-4 pt-2.5`}>
            <span className="text-lg font-medium">Frontline</span>
            <span className="font-mono text-[11px] uppercase tracking-wider text-muted">Community</span>
          </div>
          <p className="flex min-w-0 flex-1 items-center px-4 text-sm">One resident spots a scam. A caseworker checks it once. Every resident in the area is warned.</p>
          <Link href="/home/case-ctr-001" className={`flex items-center border-l ${RULE} px-4 font-mono text-[11px] uppercase tracking-wider text-muted underline`}>
            Resident dashboard
          </Link>
          <Link href="/console?role=caseworker" className={`flex items-center border-l ${RULE} px-4 font-mono text-[11px] uppercase tracking-wider text-muted underline`}>
            Council console
          </Link>
        </div>
        <p className={`border-t ${RULE} px-4 py-1 text-xs text-muted`}>Synthetic residents and invented scam messages for Demo Council. No real person is shown. Warnings go to the in-app inbox only; no text or email is sent.</p>
      </header>

      <div className="grid min-h-0 flex-1 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
        <section className={`flex min-h-0 flex-col border-r ${RULE}`}>
          <div className={`grid grid-cols-4 border-b ${RULE} font-mono`}>
            {stat.map(([value, label]) => (
              <div key={label} className={`border-r ${RULE} px-4 py-2`}>
                <div className="text-2xl leading-tight">{value}</div>
                <div className="font-sans text-xs text-muted">{label}</div>
              </div>
            ))}
          </div>
          {step(1, "A resident gets a scam message and reports it", "Press one of these to play a resident reporting a scam from their inbox.")}
          <div className={`flex flex-wrap items-center gap-3 border-b ${RULE} px-4 py-3`}>
            {SCAMS.map((s, i) => (
              <button key={s.label} disabled={busy || cases.length === 0} onClick={() => simulate(i)} className={`rounded-[3px] px-4 py-2 text-sm font-medium disabled:opacity-50 ${stepNow === 1 ? "bg-accent text-ink hover:opacity-90" : `border ${RULE} hover:bg-ink-raise`}`}>
                Simulate: {s.label.toLowerCase()}
              </button>
            ))}
            {error && <span className="text-xs">That did not go through. Try again.</span>}
          </div>
          {step(2, "A caseworker checks it once", pending.length > 0 ? `${pending.length} waiting. One click confirms it and warns everyone.` : "Nothing is waiting for a caseworker right now.")}
          <ul className="shrink-0">
            {pending.length === 0 && <li className={`border-b ${RULE} px-4 py-2 text-xs text-muted`}>Residents can also report from their own dashboard or the assistant.</li>}
            {pending.map((r) => (
              <li key={`${r.caseId}:${r.seq}`} className={`fact-land flex items-center justify-between gap-4 border-b ${RULE} px-4 py-2`}>
                <div className="min-w-0">
                  <div className="font-mono text-xs text-muted">{ref(r.caseId)} reported at {new Date(r.at).toTimeString().slice(0, 5)}</div>
                  <div className="text-sm">&ldquo;{r.text}&rdquo;</div>
                </div>
                <button disabled={busy} onClick={() => confirm(r)} className="shrink-0 rounded-[3px] bg-accent px-3 py-1.5 text-sm font-medium text-ink hover:opacity-90 disabled:opacity-50">
                  Caseworker: confirm and warn everyone
                </button>
              </li>
            ))}
          </ul>
          {step(3, "Every resident in the area is warned in their inbox", `${cases.filter((c) => warnedCount(c) > 0).length} of ${cases.length} residents warned so far. Each tile is one household.`)}
          <ul className="grid shrink-0 grid-cols-4 gap-2 p-4 xl:grid-cols-7">
            {cases.map((c) => {
              const reported = reports.some((r) => r.caseId === c.id);
              const n = warnedCount(c);
              return (
                <li key={c.id} className={`rounded-[3px] border px-3 py-3 ${n > 0 ? "border-accent bg-ink-raise" : RULE}`} style={{ transition: "border-color 600ms var(--ease), background-color 600ms var(--ease)" }}>
                  <div className="font-mono text-sm">{ref(c.id)}</div>
                  <div className={`text-xs ${reported ? "font-medium text-accent" : "text-muted"}`}>{reported ? "spotted and reported it" : "resident"}</div>
                  <div className={`mt-1 text-sm ${n > 0 ? "text-accent" : "text-muted"}`}>{n > 0 ? `Warned: ${n} in inbox` : "Not warned yet"}</div>
                </li>
              );
            })}
          </ul>
          <div className={BAR}>
            <span>What each resident received</span>
            <span>{warnings.length}</span>
          </div>
          <ul className="min-h-0 flex-1 overflow-y-auto">
            {warnings.length === 0 && <li className="px-4 py-2 text-xs text-muted">No warning has been sent yet. Simulate a scam above, then confirm it.</li>}
            {[...warnings].reverse().map((e) => (
              <li key={e.seq} className={`fact-land grid grid-cols-[56px_1fr] gap-x-3 border-b ${RULE} px-4 py-2`}>
                <span className="font-mono text-xs text-muted">{new Date(e.at).toTimeString().slice(0, 5)}</span>
                <span className="text-sm">{msg(e).text}</span>
              </li>
            ))}
          </ul>
        </section>

        <section className="flex min-h-0 flex-col overflow-y-auto">
          <div className={BAR}>
            <span>Why this saves the council money</span>
          </div>
          <ul className={`space-y-2 border-b ${RULE} px-4 py-3 text-sm`}>
            <li>A scam aimed at one street reaches many households. Without this, each one contacts the council separately to ask if it is real.</li>
            <li>Here the council answers once: one report, one caseworker click, and every resident has the answer and the advice in their inbox.</li>
            <li>The reports show which messages are going round and where, so prevention work goes to the streets being targeted instead of everywhere.</li>
            <li className="text-xs text-muted">The counts on the left are taken from stored events. We do not put a pound figure on this: we have no sourced cost for a scam enquiry.</li>
          </ul>
          <div className={BAR}>
            <span>The advice every warning carries</span>
          </div>
          <ul className={`space-y-1 border-b ${RULE} px-4 py-3 text-sm`}>
            <li>Do not click, reply or pay.</li>
            <li>Demo Council never asks for card details, security codes or payment by message or phone.</li>
            <li>If you have already paid or given details, call your bank on the number on your card.</li>
            <li>Not sure about a message? Report it from your inbox.</li>
          </ul>
          <div className={BAR}>
            <span>Watch it arrive</span>
          </div>
          <div className={`space-y-2 border-b ${RULE} px-4 py-3 text-sm`}>
            <p>Every warning lands in each resident&rsquo;s inbox within a few seconds. Keep one open in another window and press the buttons on the left.</p>
            <p className="flex flex-wrap gap-3">
              <a href="/home/case-ctr-001" target="_blank" rel="noreferrer" className="rounded-[3px] bg-accent px-3 py-1.5 font-medium text-ink">
                Open a resident&rsquo;s dashboard
              </a>
              <a href="/resident/case-ctr-001" target="_blank" rel="noreferrer" className={`rounded-[3px] border ${RULE} px-3 py-1.5`}>
                Open the phone assistant
              </a>
            </p>
          </div>
          <div className={BAR}>
            <span>Also for street businesses</span>
            <span>{NETTING.loops.length} debt loops</span>
          </div>
          <p className="px-4 py-3 text-sm">
            Businesses that owe each other in a circle can cancel {pounds(NETTING.clearedPence)} with {pounds(0)} moved, if every owner agrees. A real scheme would need legal review.{" "}
            <Link href="/commons/loops" className="text-accent underline">
              Open the loops
            </Link>
          </p>
        </section>
      </div>
    </div>
  );
}
