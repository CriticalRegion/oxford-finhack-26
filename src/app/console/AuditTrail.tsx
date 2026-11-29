import type { ActionDraft, CaseEvent, Fact } from "@contracts/types";

const RULE = "border-[color:var(--hairline)]";
const pounds = (pence: number) =>
  `£${(pence / 100).toLocaleString("en-GB", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
const list = (v: unknown) => (Array.isArray(v) ? v : []);
const text = (v: unknown) => (typeof v === "string" ? v : "");

function summary(e: CaseEvent): string {
  const d = e.data;
  switch (e.type) {
    case "signal_received":
      return `${text(d.type).replaceAll("_", " ")}${typeof d.amountPence === "number" ? `, ${pounds(d.amountPence)}` : ""}`;
    case "agent_engaged":
      return "The agent picked up the case";
    case "resident_said":
    case "agent_said":
      return `“${text(d.textEn) || text(d.text)}”`;
    case "question_asked":
      return `Asked for ${text(d.fact)}: “${text(d.textEn) || text(d.text)}”`;
    case "facts_proposed":
    case "facts_confirmed":
      return (list(d.facts) as Fact[]).map((f) => `${f.key} = ${String(f.value)}`).join(", ");
    case "skill_checked":
      return `${text(d.skillId)}: ${text(d.status).replaceAll("_", " ")}${d.fact ? ` ${text(d.fact)}` : ""}`;
    case "actions_drafted":
      return `${list(d.drafts).length} drafted: ${(list(d.drafts) as ActionDraft[]).map((x) => x.title).join("; ")}`;
    case "consent_requested":
      return `${list(d.draftIds).length} items shown to the resident for consent`;
    case "consent_given":
      return `The resident agreed to share ${list(d.draftIds).length} items`;
    case "consent_declined":
      return "The resident chose not now. Nothing was sent";
    case "submitted_for_review":
      return `${list(d.queueIds).length} items placed in the caseworker tray`;
    case "item_approved":
      return `A caseworker reviewed ${text(d.queueId)}`;
    case "skill_gap_logged":
      return text(d.need);
    case "handed_to_human":
      return text(d.reason);
    case "skill_enabled":
      return `${text(d.skillId)} enabled, reviewed by ${text(d.reviewedBy)}`;
    default:
      return Object.entries(d)
        .map(([k, v]) => `${k} = ${typeof v === "object" ? JSON.stringify(v) : String(v)}`)
        .join(", ");
  }
}

export function AuditTrail({ events }: { events: CaseEvent[] }) {
  if (events.length === 0) return <p className="p-4 text-sm text-muted">No events stored for this case yet.</p>;
  return (
    <ul>
      {events.map((e) => (
        <li key={e.seq} className={`grid grid-cols-[32px_72px_88px_176px_1fr] gap-x-3 border-b ${RULE} px-4 py-1`}>
          <span className="font-mono text-xs text-muted">{e.seq}</span>
          <span className="font-mono text-xs text-muted">{new Date(e.at).toTimeString().slice(0, 8)}</span>
          <span className={`font-mono text-xs uppercase ${e.actor === "agent" ? "text-accent" : ""}`}>{e.actor}</span>
          <span className="truncate font-mono text-xs">{e.type}</span>
          <span className="truncate text-xs">{summary(e)}</span>
        </li>
      ))}
    </ul>
  );
}
