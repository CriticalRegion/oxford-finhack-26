"use client";

import { useState } from "react";

const RULE = "border-[color:var(--hairline)]";
const pounds = (pence: number) =>
  `£${(pence / 100).toLocaleString("en-GB", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

export interface WorkloadCounts {
  handled: number;
  said: number;
  asked: number;
  facts: number;
  routes: number;
  selfServe: number;
  reminders: number;
  warningsDelivered: number;
  scamReports: number;
  awaiting: number;
  reviewed: number;
  arrearsWithRoutePence: number;
  medianReferralMs: number | null;
}

function Line({ value, children }: { value: string | number; children: React.ReactNode }) {
  return (
    <p className="flex items-baseline gap-3 py-0.5">
      <span className="w-28 shrink-0 whitespace-nowrap text-right font-mono text-base">{value}</span>
      <span className="min-w-0 text-xs">{children}</span>
    </p>
  );
}

function Assumption({ label, value, onChange, unit }: { label: string; value: number; onChange: (n: number) => void; unit: string }) {
  return (
    <label className="flex items-center gap-2 py-0.5 text-xs text-muted">
      <input
        type="number"
        min={0}
        value={value}
        onChange={(e) => onChange(Math.max(0, Number(e.target.value) || 0))}
        className={`w-28 shrink-0 rounded-[3px] border ${RULE} bg-ink px-2 py-0.5 text-right font-mono text-sm text-paper`}
      />
      <span>
        {unit}: {label}
      </span>
    </label>
  );
}

export function Workload({ counts }: { counts: WorkloadCounts }) {
  // FAKE: both inputs are assumptions the council types in, not measurements.
  const [minutes, setMinutes] = useState(20);
  const [hourly, setHourly] = useState(25);
  const spared = counts.handled * minutes;
  const decisions = counts.awaiting + counts.reviewed;
  const head = "mb-1 font-mono text-[11px] uppercase tracking-wider text-accent";
  return (
    <div className="grid h-full grid-cols-3">
      <div className={`border-r ${RULE} px-4 py-2`}>
        <h3 className={head}>Time</h3>
        <Line value={counts.handled}>conversations held by the agent, no member of staff on the line</Line>
        <Line value={counts.medianReferralMs === null ? "none yet" : `${Math.round(counts.medianReferralMs / 1000)} s`}>
          median from a resident&rsquo;s first message to a finished referral
        </Line>
        <Assumption value={minutes} onChange={setMinutes} unit="minutes" label="staff time one intake call takes (your assumption)" />
        <Line value={`${Math.floor(spared / 60)} h ${spared % 60} min`}>
          <span className="text-accent">of intake staff did not have to do</span> ({counts.handled} × {minutes} min)
        </Line>
      </div>
      <div className={`border-r ${RULE} px-4 py-2`}>
        <h3 className={head}>Money</h3>
        <Line value={pounds(counts.arrearsWithRoutePence)}>
          of missed council tax now has a referral in the council&rsquo;s tray (from the flagged amounts)
        </Line>
        <Assumption value={hourly} onChange={setHourly} unit="£ an hour" label="cost of the staff who take intake calls (your assumption)" />
        <Line value={pounds(Math.round((spared / 60) * hourly * 100))}>
          <span className="text-accent">of staff cost not spent on intake</span> ({Math.floor(spared / 60)} h {spared % 60} min × £{hourly})
        </Line>
        <p className="py-0.5 text-xs text-muted">Frontline never takes a share of money recovered.</p>
      </div>
      <div className="px-4 py-2">
        <h3 className={head}>Resources</h3>
        <Line value={decisions}>caseworker decisions needed, each one click on a finished draft ({counts.reviewed} made)</Line>
        <Line value={counts.selfServe}>steps residents do themselves with the official provider, no caseworker</Line>
        <Line value={counts.reminders}>payment reminders sent to residents&rsquo; inboxes before a payment is missed</Line>
        <Line value={counts.warningsDelivered}>scam warnings delivered, from {counts.scamReports} resident reports and one caseworker click each</Line>
        <Line value={counts.said}>resident messages read and answered without staff</Line>
        <Line value={counts.asked}>questions asked, only for facts a rule needs; {counts.facts} facts gathered with the resident&rsquo;s words</Line>

      </div>
    </div>
  );
}
