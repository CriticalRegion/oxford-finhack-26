"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import type { CaseStatus, CaseSummary } from "@contracts/types";
import { STATUS_LABEL } from "@/components/StatusTag";
import { CityMap } from "./console/map/CityMap";

const COLUMN = 600; // px, the text column the map sits beside
const WIDE = "(min-width: 1100px)";
const subscribeWide = (onChange: () => void) => {
  const mq = matchMedia(WIDE);
  mq.addEventListener("change", onChange);
  return () => mq.removeEventListener("change", onChange);
};

// One count per on-screen status label, in the order a case moves through them.
const STAGES: CaseStatus[] = ["New", "Assessing", "Needs review", "Action recorded"];
const stageOf = (s: CaseStatus): CaseStatus =>
  s === "Awaiting response" ? "Assessing" : s === "Closed" ? "Action recorded" : s;

export function Street({ initial }: { initial: CaseSummary[] }) {
  const router = useRouter();
  const [cases, setCases] = useState(initial);
  const [noMap, setNoMap] = useState(false);
  // The 3D street is for a desk or a projector. A phone gets the text and the two doors only.
  const wide = useSyncExternalStore(subscribeWide, () => matchMedia(WIDE).matches, () => false);

  useEffect(() => {
    let cancelled = false;
    const t = setInterval(async () => {
      try {
        const res = await fetch("/api/cases", { cache: "no-store" });
        if (res.ok && !cancelled) setCases(((await res.json()) as { cases: CaseSummary[] }).cases);
      } catch {
        // keep the last list; the next poll tries again
      }
    }, 2000);
    return () => {
      cancelled = true;
      clearInterval(t);
    };
  }, []);

  const first = cases.find((c) => c.subject === "household") ?? cases[0];
  return (
    <div data-surface="ink" className="relative flex min-h-screen w-full lg:h-screen lg:overflow-hidden">
      {wide && !noMap && (
        <div className="absolute inset-0 flex">
          <CityMap
            cases={cases}
            selectedId=""
            onSelect={() => router.push("/console?role=caseworker")}
            onFail={() => setNoMap(true)}
            inset={{ left: COLUMN }}
          />
        </div>
      )}
      <main
        className="relative z-10 flex w-full flex-col justify-between gap-12 border-[color:var(--hairline)] bg-ink p-8 sm:p-12 min-[1100px]:border-r"
        style={wide ? { width: COLUMN } : undefined}
      >
        <div>
          <p className="text-sm text-muted">Demo Council</p>
          <h1 className="mt-2 text-3xl font-medium leading-[1.2]">Frontline</h1>
          <p className="mt-6 text-lg leading-[1.4]">
            An AI caseworker for money emergencies. When a council flags a missed payment, one agent talks to the
            household in their own language, works out every route of help that applies, and hands a caseworker
            one package to review.
          </p>
        </div>

        <dl className="grid grid-cols-2 gap-x-8 gap-y-6">
          {STAGES.map((stage) => {
            const n = cases.filter((c) => stageOf(c.status) === stage).length;
            return (
              <div key={stage} className="border-t border-[color:var(--hairline)] pt-3">
                {/* keyed by the number, so it lands again each time the stored count changes */}
                <dd key={n} className="fact-land text-2xl font-medium leading-[1.2]">{n}</dd>
                <dt className="text-sm text-muted">{STATUS_LABEL[stage]}</dt>
              </div>
            );
          })}
        </dl>

        <div>
          <div className="flex flex-col gap-3 sm:flex-row">
            <Link
              href="/console?role=caseworker"
              className="flex min-h-12 items-center justify-center rounded-panel bg-paper px-6 text-base font-medium text-ink"
            >
              Open the duty desk
            </Link>
            {first && (
              <Link
                href={`/resident/${first.id}`}
                className="flex min-h-12 items-center justify-center rounded-panel border border-[color:var(--hairline)] px-6 text-base font-medium"
              >
                Open as a resident
              </Link>
            )}
          </div>
          <p className="mt-6 text-xs text-muted">
            Synthetic cases on a real map. No real household or business is shown. The council rules the agent applies
            are real and published; every person, amount and case here is invented.
          </p>
        </div>
      </main>
    </div>
  );
}
