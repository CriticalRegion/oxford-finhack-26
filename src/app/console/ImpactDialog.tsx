"use client";

// Council impact as a pop-out over the console, opened from the header or with the W key.
// The figures and the two assumption boxes are Workload's; this file only frames them.
import { useEffect, useRef } from "react";
import { Workload, type WorkloadCounts } from "./Workload";

const RULE = "border-[color:var(--hairline)]";

export function ImpactDialog({ counts, onClose }: { counts: WorkloadCounts; onClose: () => void }) {
  const closeRef = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    closeRef.current?.focus();
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") { e.stopPropagation(); onClose(); } };
    window.addEventListener("keydown", onKey, true);
    return () => window.removeEventListener("keydown", onKey, true);
  }, [onClose]);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center" role="presentation">
      <button aria-label="Close" tabIndex={-1} onClick={onClose} className="absolute inset-0 cursor-default bg-[rgba(4,10,20,0.72)]" />
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Council impact"
        className={`relative flex w-[1240px] max-w-[94vw] flex-col border ${RULE} bg-ink text-paper shadow-[0_24px_64px_rgba(0,0,0,0.6)]`}
      >
        <header className={`flex shrink-0 items-center justify-between gap-6 border-b ${RULE} bg-ink-raise px-5 py-3`}>
          <div>
            <h2 className="text-lg font-medium">Council impact</h2>
            <p className="font-mono text-[11px] uppercase tracking-wider text-muted">
              What the agent&apos;s work is worth to the council · counted from stored cases; outlined boxes are your assumptions
            </p>
          </div>
          <button
            ref={closeRef}
            onClick={onClose}
            className={`shrink-0 border ${RULE} px-3 py-1 font-mono text-[11px] uppercase tracking-wider text-muted hover:text-paper`}
          >
            Close <kbd className="ms-1 opacity-70">Esc</kbd>
          </button>
        </header>
        <div className="max-h-[78vh] overflow-y-auto">
          <Workload counts={counts} />
        </div>
        <footer className={`border-t ${RULE} px-5 py-2 font-mono text-[11px] uppercase tracking-wider text-muted`}>
          Demo Council · synthetic cases
        </footer>
      </div>
    </div>
  );
}
