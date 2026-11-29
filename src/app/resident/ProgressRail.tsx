"use client";

import { motion } from "motion/react";
import type { Strings } from "./strings";
import { LABEL } from "./ui";

function Tick() {
  return (
    <svg viewBox="0 0 16 16" aria-hidden="true" className="size-4 shrink-0" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M3.5 8.5l3 3 6-6.5" />
    </svg>
  );
}

// Tell us, Check, Sent. The current step is marked by weight and one solid ink bar that slides along the rail;
// finished steps keep a thin ink line and a tick. Nothing here is told by colour.
export function ProgressRail({ step, t }: { step: 1 | 2 | 3; t: Strings }) {
  const labels = [t.stepTell, t.stepCheck, t.stepSent];
  return (
    <ol aria-label={t.progress} className="grid shrink-0 grid-cols-3 gap-2 border-b border-(--hairline) px-4 pb-2">
      {labels.map((label, i) => {
        const n = i + 1;
        const current = n === step;
        const done = n < step;
        return (
          <li key={n} aria-current={current ? "step" : undefined} className="relative pt-2">
            <span className={`absolute inset-x-0 top-0 h-px ${done ? "bg-ink" : "bg-(--hairline)"}`} />
            {current && <motion.span layoutId="rail-bar" className="absolute inset-x-0 top-0 h-1 bg-ink" />}
            <span className={`flex items-center gap-1 ${LABEL} ${current ? "font-medium text-ink" : "text-muted"}`}>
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
