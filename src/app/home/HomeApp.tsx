"use client";

// The resident's dashboard: one screen with where the case stands, what the council has sent, the plan,
// and one-tap doors to the assistant, the self-check and Commons. Read from GET /api/cases/:id.
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import type { ActionDraft, Case, CasesResponse, CouncilMessage, Lang } from "@contracts/types";
import { useChosenLang } from "@/app/resident/useLang";
import { COPY, LANG_LABEL, LOCALE, type Copy } from "./copy";
import { ResidentNav } from "./ResidentNav";

const RULE = "border-[color:var(--hairline)]";
const CARD = `flex min-h-0 flex-col overflow-hidden rounded-[14px] border ${RULE} border-t-4 border-t-accent bg-white shadow-[0_8px_24px_rgba(29,78,216,0.10)]`;
const HEAD = `flex items-center justify-between gap-3 border-b ${RULE} bg-accent/[0.10] px-4 py-3 text-base font-medium text-accent`;
const PRIMARY = "inline-flex min-h-11 items-center justify-center rounded-panel bg-accent px-5 text-sm font-medium text-paper";
const QUIET = `inline-flex min-h-11 items-center justify-center rounded-panel border ${RULE} px-4 text-sm`;
const pounds = (pence: number) =>
  `£${(pence / 100).toLocaleString("en-GB", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
const day = (iso: string, lang: Lang) =>
  new Date(iso.length === 10 ? `${iso}T12:00:00Z` : iso).toLocaleDateString(LOCALE[lang], { day: "numeric", month: "long", timeZone: "UTC" });
const when = (iso: string) => new Date(iso).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" });

function standing(c: Case, t: Copy): { title: string; next: string; button: string } {
  if (c.status === "Action recorded" || c.status === "Closed") return { title: t.reviewedTitle, next: t.reviewedNext, button: t.openPlan };
  if (c.status === "Needs review") return { title: t.receivedTitle, next: t.receivedNext, button: t.openPlan };
  if (c.awaiting === "resident_consent") return { title: t.consentTitle, next: t.consentNext, button: t.consentButton };
  if (c.status === "Assessing" || c.status === "Awaiting response")
    return { title: t.waitingTitle, next: t.waitingNext, button: t.waitingButton };
  return { title: t.newTitle, next: t.newNext, button: t.newButton };
}

export function HomeApp({ caseId }: { caseId: string }) {
  const [c, setCase] = useState<Case | null>(null);
  const [missing, setMissing] = useState(false);
  const [routes, setRoutes] = useState<string[]>([]);
  useEffect(() => {
    fetch("/api/cases", { cache: "no-store" })
      .then((r) => r.json())
      .then((d: CasesResponse) => setRoutes(d.skills.filter((k) => k.enabled && k.subject === "household").map((k) => k.title)))
      .catch(() => {});
  }, []);
  const [chosen, chooseLang] = useChosenLang(caseId);
  const lang: Lang = chosen ?? "en";
  const t = COPY[lang];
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

  if (missing) return <p className="p-6 text-sm">{t.notFound}</p>;
  if (!c) return <p className="p-6 text-sm text-muted">{t.loading}</p>;

  const ref = c.id.replace(/^case-/, "").toUpperCase();
  const s = standing(c, t);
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
      ? c.queue.map((q) => ({ id: q.id, title: q.draft.title, state: q.state === "approved" ? t.reviewed : t.waitCaseworker }))
      : c.drafts.filter((d) => d.kind !== "self_help").map((d) => ({ id: d.id, title: d.title, state: t.waitYou }));
  const talk = `/resident/${c.id}`;

  return (
    <div lang={lang} dir={lang === "ar" ? "rtl" : "ltr"} className="flex min-h-screen flex-col bg-accent/[0.08] text-ink lg:h-screen">
      <header className="on-ink shrink-0">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-x-6 gap-y-1 px-4 py-3">
          <div className="flex items-baseline gap-3">
            <span className="text-lg font-medium">{t.title}</span>
            <span className="font-mono text-[11px] uppercase tracking-wider text-muted">Demo Council</span>
          </div>
          <ResidentNav current="dashboard" caseId={c.id} t={t} />
          <div className="flex items-center gap-2 font-mono text-xs text-muted">
            <span role="group" aria-label={t.language} className={`flex overflow-hidden rounded-full border ${RULE} font-sans`}>
              {(Object.keys(LANG_LABEL) as Lang[]).map((l) => (
                <button
                  key={l}
                  lang={l}
                  aria-pressed={l === lang}
                  onClick={() => chooseLang(l)}
                  className={`px-3 py-1 ${l === lang ? "bg-paper text-ink" : ""}`}
                >
                  {LANG_LABEL[l]}
                </button>
              ))}
            </span>
            <span className={`rounded-full border ${RULE} px-3 py-1`}>
              {t.caseRef} {ref}
            </span>
            <span className={`rounded-full border ${RULE} px-3 py-1`}>Synthetic case</span>
          </div>
        </div>
      </header>

      <main className="mx-auto grid min-h-0 w-full max-w-7xl flex-1 gap-4 p-4 lg:grid-cols-3 lg:grid-rows-[auto_minmax(0,1fr)]">
        <section className={`${CARD} border-accent border-s-[6px] bg-accent/10 lg:col-span-2`}>
          <div className="flex flex-wrap items-center justify-between gap-4 p-4">
            <div className="min-w-0">
              <p className="font-mono text-[11px] uppercase tracking-wider text-muted">{t.where}</p>
              <p className="text-2xl font-medium leading-tight">{s.title}</p>
              <p className="mt-1 max-w-xl text-sm">{s.next}</p>
            </div>
            <Link href={talk} className={PRIMARY}>
              {s.button}
            </Link>
          </div>
        </section>

        <section className="on-ink flex flex-col justify-center rounded-[14px] shadow-[0_8px_24px_rgba(12,22,38,0.25)]">
          <dl className="grid grid-cols-2 gap-x-4 p-4">
            <div>
              <dt className="font-mono text-[11px] uppercase tracking-wider text-muted">{t.missed}</dt>
              <dd className="font-mono text-xl">{c.signal.amountPence != null ? pounds(c.signal.amountPence) : t.none}</dd>
              <dd className="text-xs text-muted">{day(c.signal.occurredAt, lang)}</dd>
            </div>
            <div>
              <dt className="font-mono text-[11px] uppercase tracking-wider text-muted">{t.nextDue}</dt>
              <dd className="font-mono text-xl">{c.nextInstalmentDue ? day(c.nextInstalmentDue, lang) : t.notSet}</dd>
              <dd className="text-xs text-muted">{t.remind}</dd>
            </div>
          </dl>
        </section>

        <section className={CARD}>
          <h2 className={HEAD}>
            {t.messages} <span className="font-mono text-xs text-muted">{messages.length}</span>
          </h2>
          <ul className="min-h-0 flex-1 overflow-y-auto">
            {messages.length === 0 && <li className="px-4 py-3 text-sm text-muted">{t.noMessages}</li>}
            {messages.map((m) => (
              <li key={m.seq} className={`border-b ${RULE} px-4 py-3 hover:bg-accent/[0.04]`}>
                <p className="flex items-baseline justify-between gap-3 text-xs">
                  <span
                    className={`rounded-full px-2 py-0.5 font-medium ${
                      m.kind === "scam_warning" || m.text.startsWith("Scam alert")
                        ? "bg-signal-red/10 text-signal-red"
                        : m.kind === "reminder"
                          ? "bg-accent/10 text-accent"
                          : "bg-ink/[0.06]"
                    }`}
                  >
                    {m.kind === "note" && m.text.startsWith("Scam alert") ? t.scamAlert : (t[m.kind] ?? t.note)}
                  </span>
                  <span className="font-mono text-muted">{when(m.at)}</span>
                </p>
                <p className="text-sm" dir="ltr" lang="en">
                  {m.text}
                </p>
                <p className="text-xs text-muted">
                  {m.sentBy === "schedule" ? t.auto : t.byCaseworker}
                  {t.inEnglish ? ` · ${t.inEnglish}` : ""}
                </p>
              </li>
            ))}
          </ul>
        </section>

        <section className={CARD}>
          <h2 className={HEAD}>
            {t.plan} <span className="font-mono text-xs text-muted">{own.length + withCouncil.length}</span>
          </h2>
          <div className="min-h-0 flex-1 overflow-y-auto">
            {own.length + withCouncil.length === 0 && (
              <>
                <p className="px-4 pt-3 text-sm text-muted">{t.noPlan}</p>
                <ol className="space-y-2 px-4 py-3">
                  {t.steps.map((step, i) => (
                    <li key={step} className="flex items-baseline gap-3 text-sm">
                      <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-accent font-mono text-xs text-paper">{i + 1}</span>
                      {step}
                    </li>
                  ))}
                </ol>
                {routes.length > 0 && (
                  <div className={`border-t ${RULE} px-4 py-3`}>
                    <p className="font-mono text-[11px] uppercase tracking-wider text-muted">{t.canCheck}</p>
                    <ul className="mt-2 flex flex-wrap gap-2" dir="ltr" lang="en">
                      {routes.map((r) => (
                        <li key={r} className="rounded-full bg-accent/10 px-3 py-1 text-xs text-accent">
                          {r}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </>
            )}
            {own.length > 0 && <p className="px-4 pt-3 font-mono text-[11px] uppercase tracking-wider text-muted">{t.own}</p>}
            {own.map((a) => (
              <details key={a.id} className={`border-b ${RULE} px-4 py-2`}>
                <summary className="cursor-pointer text-sm font-medium">
                  <bdi lang="en">{a.title}</bdi>
                  {t.inEnglish ? <span className="ms-2 text-xs font-normal text-muted">{t.inEnglish}</span> : null}
                </summary>
                <p className="mt-1 text-sm" dir="ltr" lang="en">
                  {a.body}
                </p>
                {a.sourceUrl && (
                  <a href={a.sourceUrl} target="_blank" rel="noreferrer" className="text-xs underline">
                    {t.source}
                  </a>
                )}
              </details>
            ))}
            {withCouncil.length > 0 && <p className="px-4 pt-3 font-mono text-[11px] uppercase tracking-wider text-muted">{t.withCouncil}</p>}
            {withCouncil.map((w) => (
              <p key={w.id} className={`flex items-baseline justify-between gap-3 border-b ${RULE} px-4 py-2 text-sm`}>
                <bdi lang="en">{w.title}</bdi>
                <span className="shrink-0 text-xs text-muted">{w.state}</span>
              </p>
            ))}
          </div>
        </section>

        <section className={CARD}>
          <h2 className={HEAD}>{t.reportHead}</h2>
          <div className="flex min-h-0 flex-1 flex-col gap-2 overflow-y-auto p-4">
            <label className="text-sm font-medium" htmlFor="report">
              {t.reportLabel}
            </label>
            <textarea
              id="report"
              value={report}
              onChange={(e) => {
                setReport(e.target.value);
                setReportState("idle");
              }}
              rows={4}
              placeholder={t.placeholder}
              className={`rounded-panel border ${RULE} bg-paper-warm p-2 text-sm`}
            />
            <button onClick={sendReport} disabled={reportState === "sending" || !report.trim()} className={`${QUIET} disabled:opacity-50`}>
              {t.reportButton}
            </button>
            <p className="text-xs text-muted" role="status">
              {reportState === "sent"
                ? t.reportedNow
                : reportState === "failed"
                  ? t.failed
                  : reported > 0
                    ? `${t.youReported} ${reported}. ${t.never}`
                    : t.never}
            </p>
            <Link href="/commons" className="text-sm font-medium text-accent underline">
              {t.neighbours}
            </Link>
          </div>
          <div className={`mt-auto shrink-0 border-t ${RULE} bg-ink/[0.04] px-4 py-3`}>
            <p className="font-mono text-[11px] uppercase tracking-wider text-muted">{t.safeHead}</p>
            <ul className="mt-1 list-disc space-y-1 ps-5 text-sm">
              {t.safe.map((tip) => (
                <li key={tip}>{tip}</li>
              ))}
            </ul>
          </div>
        </section>
      </main>
    </div>
  );
}
