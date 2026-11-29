"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import type { Case, CasesResponse, CouncilMessage } from "@contracts/types";
import { findLoops } from "@/lib/commons/netting";
import { STREET_INVOICES } from "@/lib/commons/seed";

const RULE = "border-[color:var(--hairline)]";
const BAR = `flex h-7 shrink-0 items-center justify-between gap-4 border-b ${RULE} bg-ink-raise px-4 font-mono text-[11px] uppercase tracking-wider text-muted`;
const pounds = (pence: number) =>
  `£${(pence / 100).toLocaleString("en-GB", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

const NETTING = findLoops(STREET_INVOICES);

interface Warning { at: string; text: string }

export function CommonsHome() {
  const [warnings, setWarnings] = useState<Warning[]>([]);
  const [residents, setResidents] = useState(0);
  const [reports, setReports] = useState(0);

  useEffect(() => {
    let cancelled = false;
    async function load() {
      try {
        const list = (await (await fetch("/api/cases", { cache: "no-store" })).json()) as CasesResponse;
        const full = await Promise.all(
          list.cases.map(async (c) => (await (await fetch(`/api/cases/${c.id}`, { cache: "no-store" })).json()) as Case),
        );
        if (cancelled) return;
        // A warning goes to every case, so the first case's events hold the whole list.
        setWarnings(
          (full[0]?.events ?? [])
            .filter((e) => e.type === "council_message" && (e.data as unknown as CouncilMessage).kind === "scam_warning")
            .map((e) => ({ at: e.at, text: (e.data as unknown as CouncilMessage).text }))
            .reverse(),
        );
        setResidents(
          full.reduce(
            (n, c) =>
              n + c.events.filter((e) => e.type === "council_message" && (e.data as unknown as CouncilMessage).kind === "scam_warning").length,
            0,
          ),
        );
        setReports(full.reduce((n, c) => n + c.events.filter((e) => e.type === "scam_reported").length, 0));
      } catch {
        // keep the last known state; the next poll retries
      }
    }
    load();
    const t = setInterval(load, 4000);
    return () => {
      cancelled = true;
      clearInterval(t);
    };
  }, []);

  return (
    <div data-surface="ink" className="flex min-h-screen w-screen flex-col text-paper">
      <header className={`shrink-0 border-b ${RULE}`}>
        <div className="flex h-12 items-stretch">
          <div className={`flex w-[280px] shrink-0 items-baseline gap-3 border-r ${RULE} px-4 pt-2.5`}>
            <span className="text-lg font-medium">Frontline</span>
            <span className="font-mono text-[11px] uppercase tracking-wider text-muted">Community</span>
          </div>
          <p className="flex min-w-0 flex-1 items-center px-4 text-sm">
            Residents and street businesses acting together, so one person&rsquo;s problem is dealt with once for everyone.
          </p>
          <Link href="/home/case-ctr-001" className={`flex items-center border-l ${RULE} px-4 font-mono text-[11px] uppercase tracking-wider text-muted underline`}>
            Resident dashboard
          </Link>
          <Link href="/console?role=caseworker" className={`flex items-center border-l ${RULE} px-4 font-mono text-[11px] uppercase tracking-wider text-muted underline`}>
            Council console
          </Link>
        </div>
        <p className={`border-t ${RULE} px-4 py-1 text-xs text-muted`}>
          Synthetic residents, businesses and invoices for Demo Council. No real person or business is shown.
        </p>
      </header>

      <div className="grid min-h-0 flex-1 grid-cols-2">
        <section className={`flex flex-col border-r ${RULE}`}>
          <div className={BAR}>
            <span>Scam warnings: one report protects everyone</span>
            <span>{warnings.length} sent</span>
          </div>
          <div className={`grid grid-cols-3 border-b ${RULE} font-mono`}>
            {[
              [reports, "suspicious messages reported by residents"],
              [warnings.length, "confirmed by a caseworker, one click each"],
              [residents, "warnings delivered to inboxes"],
            ].map(([value, label]) => (
              <div key={String(label)} className={`border-r ${RULE} px-4 py-2`}>
                <div className="text-2xl leading-tight">{value}</div>
                <div className="font-sans text-xs text-muted">{label}</div>
              </div>
            ))}
          </div>
          <p className={`border-b ${RULE} px-4 py-2 text-sm`}>
            A resident reports a suspicious message from their phone. A caseworker checks it once. Every resident is then
            warned in their Frontline inbox, so the council answers the question one time, not once per household.
          </p>
          <ul className="min-h-0 flex-1 overflow-y-auto">
            {warnings.length === 0 && (
              <li className={`border-b ${RULE} px-4 py-2 text-xs text-muted`}>
                No warning has been sent yet. Report one from a resident&rsquo;s phone, then confirm it on the console.
              </li>
            )}
            {warnings.map((w, i) => (
              <li key={i} className={`fact-land grid grid-cols-[72px_1fr] gap-x-3 border-b ${RULE} px-4 py-2`}>
                <span className="font-mono text-xs text-muted">{new Date(w.at).toTimeString().slice(0, 8)}</span>
                <span className="text-sm">{w.text}</span>
              </li>
            ))}
          </ul>
        </section>

        <section className="flex flex-col">
          <div className={BAR}>
            <span>Debt loops between street businesses</span>
            <span>{NETTING.loops.length} found</span>
          </div>
          <div className={`grid grid-cols-3 border-b ${RULE} font-mono`}>
            {[
              [pounds(STREET_INVOICES.reduce((n, d) => n + d.amountPence, 0)), "unpaid invoices on the street"],
              [pounds(NETTING.clearedPence), "would cancel if the owners agree"],
              [pounds(0), "moved"],
            ].map(([value, label]) => (
              <div key={String(label)} className={`border-r ${RULE} px-4 py-2`}>
                <div className="text-2xl leading-tight">{value}</div>
                <div className="font-sans text-xs text-muted">{label}</div>
              </div>
            ))}
          </div>
          <p className={`border-b ${RULE} px-4 py-2 text-sm`}>
            When businesses owe each other in a circle, the smallest amount in the circle cancels on every side and nobody is
            better or worse off. Nothing is cancelled unless every owner in the loop agrees. A real scheme would need legal
            review first.{" "}
            <Link href="/commons/loops" className="text-accent underline">
              Open the loops
            </Link>
          </p>
          <div className={BAR}>
            <span>Not built yet</span>
          </div>
          <p className="px-4 py-2 text-xs text-muted">
            Bargaining as one for a better price, and new powers added on request. These are on the roadmap; nothing on this
            page pretends to do them.
          </p>
        </section>
      </div>
    </div>
  );
}
