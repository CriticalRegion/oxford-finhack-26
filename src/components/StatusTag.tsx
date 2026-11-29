import type { CaseStatus } from "@contracts/types";

export const STATUS_LABEL: Record<CaseStatus, string> = {
  New: "Missed payment",
  Assessing: "Agent working",
  "Awaiting response": "Agent working",
  "Needs review": "Referral received",
  "Action recorded": "Reviewed by caseworker",
  Closed: "Reviewed by caseworker",
};

const STATUS_COLOR: Record<CaseStatus, string> = {
  New: "bg-signal-red",
  Assessing: "bg-signal-amber",
  "Awaiting response": "bg-signal-amber",
  "Needs review": "bg-signal-green",
  "Action recorded": "bg-signal-green",
  Closed: "bg-signal-green",
};

export function StatusTag({ status, label }: { status: CaseStatus; label?: string }) {
  const outline = status === "Needs review";
  return (
    <span className="inline-flex items-center gap-2 text-xs">
      <span
        className={`inline-block h-2 w-2 rounded-full ${outline ? "border border-signal-green bg-transparent" : STATUS_COLOR[status]}`}
      />
      {label ?? STATUS_LABEL[status]}
    </span>
  );
}
