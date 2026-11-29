"use client";

// The full request behind one caseworker-tray item: what the council is being asked, why the agent
// raised it, what it rests on, the rule, the resident's consent and the review state.
// It loads the stored case itself, so everything shown is what the server holds, not a preview.
import { useEffect, useRef, useState, type ReactNode } from "react";
import type { Case, Fact, FactKey, SkillInfo } from "@contracts/types";
import { skills as registry } from "@/lib/skills";

const RULE = "border-[color:var(--hairline)]";

const KIND: Record<string, string> = {
  referral: "Referral to the benefits team",
  discount_request: "Discount request",
  arrangement_request: "Payment arrangement request",
  follow_up: "Follow-up with the council",
  deferral_request: "Deferral request",
  self_help: "Step the resident does themselves",
};

const FACT: Record<FactKey, string> = {
  council: "Billing council",
  liable_for_bill: "Responsible for the bill",
  age_band: "Age band",
  on_universal_credit: "Receives Universal Credit",
  adults_in_home: "Adults in the home",
  income_dropped: "Income has dropped",
  other_debts: "Has other debts",
  uc_weeks_since_claim: "Weeks since the Universal Credit claim",
  heard_from_council: "Has heard from the council",
};

const LANG: Record<string, string> = { en: "English", es: "Spanish", ar: "Arabic" };
const SIGNAL: Record<string, string> = {
  missed_council_tax_instalment: "Missed council tax instalment",
  payroll_shortfall_forecast: "Payroll shortfall in the cash forecast",
};

const pounds = (pence: number) => `£${(pence / 100).toLocaleString("en-GB", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
const time = (iso?: string) => (iso ? new Date(iso).toLocaleTimeString("en-GB") : "");
const day = (iso?: string) => (iso ? new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" }) : "");

function shown(value: Fact["value"]): string {
  if (value === true) return "Yes";
  if (value === false) return "No";
  if (value === "unsure") return "Not sure";
  if (value === "working_age") return "Working age";
  if (value === "pension_age") return "Pension age";
  return String(value);
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className={`border-b ${RULE}`}>
      <h3 className="bg-ink-raise px-5 py-1.5 font-mono text-[11px] uppercase tracking-wider text-muted">{title}</h3>
      <div className="px-5 py-3 text-sm leading-relaxed">{children}</div>
    </section>
  );
}

function FactRow({ fact }: { fact: Fact }) {
  return (
    <li className={`border-b ${RULE} py-2 last:border-b-0`}>
      <div className="flex items-baseline justify-between gap-4">
        <span>{FACT[fact.key] ?? fact.key}</span>
        <span className="font-mono">{shown(fact.value)}</span>
      </div>
      {fact.source === "resident" ? (
        <div className="mt-1 text-xs text-muted">
          {fact.quoteEn && <p>“{fact.quoteEn}”</p>}
          {fact.quote && fact.quote !== fact.quoteEn && <p dir="auto">«{fact.quote}»</p>}
          <p className="mt-0.5">{fact.status === "confirmed" ? "The resident's words. Confirmed by the resident before sending." : "The resident's words. Not yet confirmed by the resident."}</p>
        </div>
      ) : (
        <p className="mt-1 text-xs text-muted">From the council&apos;s own record.</p>
      )}
    </li>
  );
}

export function TrayDetail({
  caseId, draftId, skills, canApprove, onApprove, onClose,
}: {
  caseId: string;
  draftId: string;
  skills: SkillInfo[];
  canApprove: boolean;
  onApprove: (queueId: string) => void | Promise<void>;
  onClose: () => void;
}) {
  const [kase, setKase] = useState<Case | null>(null);
  const [failed, setFailed] = useState(false);
  const closeRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    let live = true;
    const load = async () => {
      try {
        const res = await fetch(`/api/cases/${caseId}`, { cache: "no-store" });
        if (!res.ok) throw new Error(String(res.status));
        const next = (await res.json()) as Case;
        if (live) { setKase(next); setFailed(false); }
      } catch {
        if (live) setFailed(true);
      }
    };
    void load();
    const timer = setInterval(load, 1500);
    return () => { live = false; clearInterval(timer); };
  }, [caseId]);

  useEffect(() => {
    closeRef.current?.focus();
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") { e.stopPropagation(); onClose(); } };
    window.addEventListener("keydown", onKey, true);
    return () => window.removeEventListener("keydown", onKey, true);
  }, [onClose]);

  const queueItem = kase?.queue.find((q) => q.draft.id === draftId);
  const draft = queueItem?.draft ?? kase?.drafts.find((d) => d.id === draftId);
  const skill = draft ? registry.find((s) => s.id === draft.skillId) : undefined;
  const info = draft ? skills.find((s) => s.id === draft.skillId) : undefined;
  const result = draft && kase ? kase.skillResults[draft.skillId] : undefined;
  const needed = new Set<FactKey>(skill?.requiredFacts ?? []);
  const facts = kase ? Object.values(kase.facts).filter((f): f is Fact => !!f) : [];
  const relied = facts.filter((f) => needed.has(f.key));
  const context = facts.filter((f) => !needed.has(f.key) && f.source === "resident");
  const agreed = !!kase?.consent?.draftIds.includes(draftId);
  const sentAt = kase?.events.findLast((e) => e.type === "submitted_for_review")?.at;
  const notes = kase?.events.filter((e) => e.type === "note_added").map((e) => String(e.data.text ?? "")) ?? [];
  const gaps = kase?.events.filter((e) => e.type === "skill_gap_logged").map((e) => String(e.data.need ?? "")) ?? [];
  const approved = queueItem?.state === "approved";

  const state = approved
    ? { text: "Reviewed by caseworker", tone: "text-signal-green" }
    : queueItem
      ? { text: "Referral received · waiting for review", tone: "text-signal-green" }
      : agreed
        ? { text: "Resident agreed · not sent yet", tone: "text-paper" }
        : { text: "Drafted · waiting for the resident to agree", tone: "text-muted" };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center" role="presentation">
      <button aria-label="Close" tabIndex={-1} onClick={onClose} className="absolute inset-0 cursor-default bg-[rgba(4,10,20,0.72)]" />
      <div
        role="dialog"
        aria-modal="true"
        aria-label={draft ? `Request: ${draft.title}` : "Request"}
        className={`relative flex max-h-[88vh] w-[720px] max-w-[94vw] flex-col border ${RULE} bg-ink text-paper shadow-[0_24px_64px_rgba(0,0,0,0.6)]`}
      >
        <header className={`flex shrink-0 items-start justify-between gap-6 border-b ${RULE} px-5 py-4`}>
          <div className="min-w-0">
            <p className="font-mono text-[11px] uppercase tracking-wider text-accent">
              {draft ? KIND[draft.kind] ?? draft.kind : "Request"} · {caseId.replace(/^case-/, "").toUpperCase()}
            </p>
            <h2 className="mt-1 text-xl font-medium">
              {draft?.title ?? (failed ? "This request could not be loaded" : "Loading the request")}
              {draft?.amountPence != null && <span className="ms-3 font-mono text-lg">{pounds(draft.amountPence)}</span>}
            </h2>
            {draft && <p className={`mt-1 text-sm ${state.tone}`}>{state.text}</p>}
          </div>
          <button
            ref={closeRef}
            onClick={onClose}
            className={`shrink-0 border ${RULE} px-3 py-1 font-mono text-[11px] uppercase tracking-wider text-muted hover:text-paper`}
          >
            Close <kbd className="ms-1 opacity-70">Esc</kbd>
          </button>
        </header>

        {kase && draft && (
          <div className="min-h-0 flex-1 overflow-y-auto">
            <Section title="What the council is being asked">
              <p className="whitespace-pre-wrap">{draft.body}</p>
            </Section>

            {result?.status === "applies" && (
              <Section title="Why the agent raised it">
                <p>{result.why}</p>
              </Section>
            )}

            <Section title="What it rests on">
              <div className={`border-b ${RULE} pb-2`}>
                <div className="flex items-baseline justify-between gap-4">
                  <span>{SIGNAL[kase.signal.type] ?? kase.signal.type}</span>
                  <span className="font-mono">{kase.signal.amountPence != null ? pounds(kase.signal.amountPence) : ""}</span>
                </div>
                <p className="mt-1 text-xs text-muted">
                  {kase.signal.note}. Flagged from the council&apos;s records on {day(kase.signal.occurredAt)}. Synthetic case.
                </p>
              </div>
              {relied.length > 0 ? (
                <ul>{relied.map((f) => <FactRow key={f.key} fact={f} />)}</ul>
              ) : (
                <p className="pt-2 text-xs text-muted">This request needs no facts from the resident: it follows from the council&apos;s own record above.</p>
              )}
            </Section>

            {context.length > 0 && (
              <Section title="What else the resident said">
                <ul>{context.map((f) => <FactRow key={f.key} fact={f} />)}</ul>
              </Section>
            )}

            {(notes.length > 0 || gaps.length > 0) && (
              <Section title="From the agent, for the caseworker">
                {notes.map((n, i) => <p key={`n-${i}`} className="mb-2 last:mb-0">{n}</p>)}
                {gaps.length > 0 && (
                  <div className="mt-2 text-xs text-muted">
                    <p>Raised by the resident, and not covered by any rule the agent has:</p>
                    <ul className="mt-1 list-disc ps-5">{gaps.map((g, i) => <li key={`g-${i}`}>{g}</li>)}</ul>
                  </div>
                )}
              </Section>
            )}

            <Section title="The rule it was checked against">
              <p>{info?.title ?? skill?.title ?? draft.skillId}</p>
              <p className="mt-1 text-xs text-muted">
                Rule {draft.version}
                {draft.sourceUrl ? (
                  <>
                    {" · published source: "}
                    <a href={draft.sourceUrl} target="_blank" rel="noreferrer" className="break-all underline hover:no-underline">{draft.sourceUrl}</a>
                  </>
                ) : (
                  " · Officer discretion, no published rule"
                )}
              </p>
              <p className="mt-1 text-xs text-muted">
                The rule is code with tests, written by {(info?.origin ?? skill?.origin) === "devin" ? "a Devin session" : "the team"}. The agent chose what to ask; the rule decided that this may apply.
              </p>
            </Section>

            <Section title="The resident's consent">
              {agreed ? (
                <p>The resident saw this request and agreed to share it at <span className="font-mono">{time(kase.consent?.at)}</span>. The conversation was in {LANG[kase.lang] ?? kase.lang}.</p>
              ) : kase.consent ? (
                <p>The resident agreed to share other items but not this one. It has not been sent.</p>
              ) : (
                <p>The resident has not agreed yet. Nothing has been sent.</p>
              )}
            </Section>

            <Section title="Review">
              {approved ? (
                <p>Reviewed by a caseworker at <span className="font-mono">{time(queueItem?.decidedAt)}</span>.</p>
              ) : queueItem ? (
                <p>Received in the caseworker queue{sentAt ? <> at <span className="font-mono">{time(sentAt)}</span></> : null}. Waiting for review.</p>
              ) : (
                <p>Not in the caseworker queue yet.</p>
              )}
              <p className="mt-1 text-xs text-muted">Approving records that a caseworker has reviewed this request. The council decides the outcome.</p>
            </Section>
          </div>
        )}

        {failed && !kase && <p className="px-5 py-6 text-sm text-muted">The case could not be loaded. Close this and try again.</p>}

        {draft && (
          <footer className={`flex shrink-0 items-center justify-between gap-4 border-t ${RULE} bg-ink-raise px-5 py-3`}>
            <span className="font-mono text-[11px] uppercase tracking-wider text-muted">Demo Council · synthetic case</span>
            {canApprove && queueItem && !approved ? (
              <button
                onClick={() => void onApprove(queueItem.id)}
                className="rounded-[3px] bg-accent px-5 py-2 text-sm font-medium text-ink hover:opacity-90"
              >
                Approve this request
              </button>
            ) : (
              <span className={`text-sm ${state.tone}`}>{state.text}</span>
            )}
          </footer>
        )}
      </div>
    </div>
  );
}
