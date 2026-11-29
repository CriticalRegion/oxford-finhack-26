"use client";

import { motion } from "motion/react";
import type { Strings } from "./strings";
import { LABEL, SPRING } from "./ui";

function Tick() {
  return (
    <svg viewBox="0 0 16 16" aria-hidden="true" className="size-4 shrink-0" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M3.5 8.5l3 3 6-6.5" />
    </svg>
  );
}

// Tell us, Check, Your plan. Each step is a short track; finished and current steps are filled with ink, the
// current one also carries the weight. Told by fill, weight and a tick, never by colour.
export function ProgressRail({ step, t, planLabel }: { step: 1 | 2 | 3; t: Strings; planLabel: string }) {
  const labels = [t.stepTell, t.stepCheck, planLabel];
  return (
    <ol aria-label={t.progress} className="grid shrink-0 grid-cols-3 gap-2 border-b border-(--hairline) px-4 pb-3">
      {labels.map((label, i) => {
        const n = i + 1;
        const current = n === step;
        const done = n < step;
        return (
          <li key={n} aria-current={current ? "step" : undefined}>
            <span className="relative block h-1 overflow-hidden rounded-full bg-(--hairline)">
              {(done || current) && (
                <motion.span
                  initial={{ scaleX: 0 }}
                  animate={{ scaleX: 1 }}
                  transition={SPRING}
                  className="absolute inset-0 origin-left rounded-full bg-ink rtl:origin-right"
                />
              )}
            </span>
            <span className={`mt-2 flex items-center gap-1 ${LABEL} ${current ? "font-medium text-ink" : "text-muted"}`}>
              {done ? <Tick /> : <span>{n}</span>}
              <span>{label}</span>
              {done && <span className="sr-only">({t.done})</span>}
            </span>
          </li>
        );
      })}
    </ol>
  );
}
