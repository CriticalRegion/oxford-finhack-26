"use client";

import { useState } from "react";

const RULE = "border-[color:var(--hairline)]";

export interface WorkloadCounts {
  handled: number;
  said: number;
  asked: number;
  facts: number;
  routes: number;
  selfServe: number;
  awaiting: number;
  reviewed: number;
}

function Cell({ value, label, note }: { value: string | number; label: string; note?: string }) {
  return (
    <div className={`min-w-0 border-r ${RULE} px-4 py-2`}>
      <div className="font-mono text-xl leading-tight">{value}</div>
      <div className="text-xs">{label}</div>
      {note && <div className="text-xs text-muted">{note}</div>}
    </div>
  );
}

export function Workload({ counts }: { counts: WorkloadCounts }) {
  // FAKE: the minutes per intake call are an assumption the operator types in, not a measurement.
  const [minutes, setMinutes] = useState(20);
  const spared = counts.handled * minutes;
  return (
    <div>
      <div className={`grid grid-cols-7 border-b ${RULE}`}>
        <Cell value={counts.handled} label="Conversations the agent handled" note="No member of staff on the line" />
        <Cell value={counts.said} label="Resident messages read" />
        <Cell value={counts.asked} label="Questions the agent asked" note="Only for facts a rule needs" />
        <Cell value={counts.facts} label="Facts gathered" note="Each with the resident's own words" />
        <Cell value={counts.routes} label="Routes of help found and drafted" note="With rule version and source" />
        <Cell value={counts.selfServe} label="Steps residents do themselves" note="Official provider linked, no caseworker" />
        <Cell
          value={`${counts.reviewed} of ${counts.awaiting + counts.reviewed}`}
          label="Items reviewed by a caseworker"
          note="One decision each, on a finished draft"
        />
      </div>
      <div className="flex items-center gap-4 px-4 py-3">
        <label className="flex items-center gap-2 text-sm">
          Staff minutes an intake call takes
          <input
            type="number"
            min={0}
            max={240}
            value={minutes}
            onChange={(e) => setMinutes(Math.max(0, Number(e.target.value) || 0))}
            className={`w-20 rounded-[3px] border ${RULE} bg-ink px-2 py-1 text-right font-mono text-sm`}
          />
        </label>
        <p className="text-sm">
          Intake time staff did not spend:{" "}
          <span className="font-mono text-accent">
            {Math.floor(spared / 60)} h {spared % 60} min
          </span>
        </p>
        <p className="min-w-0 text-xs text-muted">
          {counts.handled} conversations × {minutes} minutes. The minutes are your assumption, not something we measured; every
          other number on this tab is counted from the stored events.
        </p>
      </div>
    </div>
  );
}
