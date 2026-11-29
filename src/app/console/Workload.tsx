"use client";

// Council impact: what the agent's work is worth to the council, in officer hours and pounds.
// Everything marked "counted" comes from stored cases and events. The three boxes are assumptions the
// council types in, and every figure that uses one says so. Nothing here forecasts arrears collected.
import { useState, type ReactNode } from "react";

const RULE = "border-[color:var(--hairline)]";
const pounds = (pence: number) =>
  `£${(pence / 100).toLocaleString("en-GB", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
const wholePounds = (n: number) => `£${Math.round(n).toLocaleString("en-GB")}`;
const hoursMinutes = (minutes: number) => `${Math.floor(minutes / 60)} h ${Math.round(minutes % 60)} min`;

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

const HEAD = "font-mono text-[11px] uppercase tracking-wider text-muted";

// An assumption the council can change. It sits inside the sum it feeds, so its effect is visible.
function Box({ value, onChange, label, width = "w-20" }: { value: number; onChange: (n: number) => void; label: string; width?: string }) {
  return (
    <input
      type="number"
      min={0}
      value={value}
      aria-label={label}
      title={`${label} (your assumption: change it)`}
      onChange={(e) => onChange(Math.max(0, Number(e.target.value) || 0))}
      className={`${width} rounded-[3px] border border-accent bg-ink px-2 py-1 text-right font-mono text-base text-paper`}
    />
  );
}

function Tile({ label, value, accent, children }: { label: string; value: string; accent?: boolean; children: ReactNode }) {
  return (
    <div className={`border-r ${RULE} px-5 py-4 last:border-r-0`}>
      <p className={HEAD}>{label}</p>
      <p className={`mt-1 font-mono text-[34px] leading-tight ${accent ? "text-accent" : "text-paper"}`}>{value}</p>
      <p className="mt-1 text-xs leading-relaxed text-muted">{children}</p>
    </div>
  );
}

function Counted({ value, children }: { value: string | number; children: ReactNode }) {
  return (
    <li className="flex items-baseline gap-2">
      <span className="font-mono text-sm text-paper">{value}</span>
      <span className="text-xs text-muted">{children}</span>
    </li>
  );
}

export function Workload({ counts }: { counts: WorkloadCounts }) {
  // FAKE: these three are assumptions the council types in, not measurements.
  const [minutes, setMinutes] = useState(20);
  const [hourly, setHourly] = useState(25);
  const [monthly, setMonthly] = useState(1000);

  const freedMinutes = counts.handled * minutes;
  const saved = (freedMinutes / 60) * hourly;
  const yearHours = (monthly * 12 * minutes) / 60;
  const yearCost = yearHours * hourly;
  const decisions = counts.awaiting + counts.reviewed;
  const nothingYet = counts.handled === 0;

  return (
    <div className="text-paper">
      {/* The three numbers a revenues manager asks for first. */}
      <div className={`grid grid-cols-3 border-b ${RULE}`}>
        <Tile label="Officer time not spent on intake calls" value={hoursMinutes(freedMinutes)}>
          The agent held <span className="font-mono text-paper">{counts.handled}</span> {counts.handled === 1 ? "conversation" : "conversations"} with no officer
          on the line (counted), at your {minutes} minutes a call.
        </Tile>
        <Tile label="Staff cost not spent" value={pounds(Math.round(saved * 100))} accent>
          That time at your £{hourly} an hour. The officer&rsquo;s part of each case is now one click on a finished draft.
        </Tile>
        <Tile label="Missed council tax with a finished case" value={pounds(counts.arrearsWithRoutePence)}>
          The flagged amounts on cases that now have a referral in a caseworker&rsquo;s tray (counted). This is not money collected.
        </Tile>
      </div>

      {nothingYet && (
        <p className={`border-b ${RULE} bg-ink-raise px-5 py-2 text-xs text-muted`}>
          Nothing is counted yet. Start a conversation on a phone, or the simulation, and these fill in as cases are stored.
        </p>
      )}

      <div className={`grid grid-cols-[1.25fr_1fr] border-b ${RULE}`}>
        {/* The sum, with the assumptions inside it. */}
        <div className={`border-r ${RULE} px-5 py-4`}>
          <p className={HEAD}>How the saving is worked out</p>
          <p className="mt-3 flex flex-wrap items-center gap-x-2 gap-y-2 font-mono text-base">
            <span className={`rounded-[3px] border ${RULE} px-2 py-1`}>{counts.handled}</span>
            <span className="font-sans text-xs text-muted">conversations ×</span>
            <Box value={minutes} onChange={setMinutes} label="Minutes of officer time one intake call takes" />
            <span className="font-sans text-xs text-muted">minutes each ×</span>
            <span className="text-muted">£</span>
            <Box value={hourly} onChange={setHourly} label="Cost of an intake officer, pounds an hour" />
            <span className="font-sans text-xs text-muted">an hour =</span>
            <span className="text-accent">{pounds(Math.round(saved * 100))}</span>
          </p>
          <p className="mt-2 text-xs text-muted">
            The outlined boxes are your assumptions: change them and every figure follows. The conversation count comes from the stored cases.
          </p>

          <p className={`mt-4 ${HEAD}`}>Officer time on one case</p>
          <div className="mt-2 space-y-2 text-xs">
            <div className="flex items-center gap-3">
              <span className="w-32 shrink-0 text-muted">Without Frontline</span>
              <span className="h-3 flex-1 rounded-[2px] bg-[color:var(--hairline)]"><span className="block h-3 w-full rounded-[2px] bg-paper/60" /></span>
              <span className="w-44 shrink-0 font-mono text-paper">{minutes} min intake call</span>
            </div>
            <div className="flex items-center gap-3">
              <span className="w-32 shrink-0 text-muted">With Frontline</span>
              <span className="h-3 flex-1 rounded-[2px] bg-[color:var(--hairline)]"><span className="block h-3 w-[4%] rounded-[2px] bg-accent" /></span>
              <span className="w-44 shrink-0 font-mono text-paper">one click to review</span>
            </div>
          </div>
        </div>

        {/* The same sum at the council's own volume. */}
        <div className="px-5 py-4">
          <p className={HEAD}>The same sum over a year</p>
          <p className="mt-3 flex flex-wrap items-center gap-x-2 gap-y-2 text-xs text-muted">
            If the agent takes the intake call for
            <Box value={monthly} onChange={setMonthly} label="Missed payments a month" width="w-24" />
            missed payments a month:
          </p>
          <div className="mt-3 grid grid-cols-2 gap-4">
            <div>
              <p className="font-mono text-2xl text-paper">{Math.round(yearHours).toLocaleString("en-GB")} h</p>
              <p className="text-xs text-muted">of officer time a year</p>
            </div>
            <div>
              <p className="font-mono text-2xl text-accent">{wholePounds(yearCost)}</p>
              <p className="text-xs text-muted">of staff cost a year</p>
            </div>
          </div>
          <p className="mt-3 text-xs text-muted">
            A projection from your three numbers ({monthly.toLocaleString("en-GB")} × 12 × {minutes} min × £{hourly}), not a measurement.
          </p>
        </div>
      </div>

      <div className="px-5 py-3">
        <p className={HEAD}>Also counted on this street</p>
        <ul className="mt-2 grid grid-cols-3 gap-x-8 gap-y-1.5">
          <Counted value={decisions}>caseworker decisions, each one click on a finished draft ({counts.reviewed} made)</Counted>
          <Counted value={counts.selfServe}>steps residents take themselves with the official provider, no caseworker</Counted>
          <Counted value={counts.medianReferralMs === null ? "none yet" : `${Math.round(counts.medianReferralMs / 1000)} s`}>
            median from a resident&rsquo;s first message to a finished referral
          </Counted>
          <Counted value={counts.said}>resident messages read and answered without staff</Counted>
          <Counted value={counts.reminders}>payment reminders sent before a payment is missed</Counted>
          <Counted value={counts.warningsDelivered}>scam warnings delivered, from {counts.scamReports} resident {counts.scamReports === 1 ? "report" : "reports"}</Counted>
        </ul>
        <p className="mt-3 text-xs text-muted">
          Frontline never takes a share of money recovered, and nothing on this screen is a forecast of arrears collected.
        </p>
      </div>
    </div>
  );
}
