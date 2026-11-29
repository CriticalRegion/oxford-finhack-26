"use client";

// The last few status changes across the street, newest first. A row appears only after the list poll
// returned the new status, so the feed never runs ahead of the store.
import { useState } from "react";
import type { CaseStatus, CaseSummary } from "@contracts/types";
import { StatusTag } from "@/components/StatusTag";

interface Row { key: number; id: string; status: CaseStatus }
interface Seen { signature: string; statuses: Record<string, CaseStatus>; rows: Row[]; next: number }

export function Feed({ cases, left = 0 }: { cases: CaseSummary[]; left?: number }) {
  const [seen, setSeen] = useState<Seen | null>(null);
  const signature = cases.map((c) => `${c.id}=${c.status}`).join("|");
  if (cases.length > 0 && seen?.signature !== signature) {
    // Derived from the polled list during render: compare with the last list and keep what changed.
    // A case going back to New is a demo reset, not news.
    const changed = seen ? cases.filter((c) => c.status !== "New" && seen.statuses[c.id] !== undefined && seen.statuses[c.id] !== c.status) : [];
    let next = seen?.next ?? 0;
    setSeen({
      signature,
      statuses: Object.fromEntries(cases.map((c) => [c.id, c.status])),
      rows: [...changed.map((c) => ({ key: next++, id: c.id, status: c.status })), ...(seen?.rows ?? [])].slice(0, 6),
      next,
    });
  }
  if (!seen || seen.rows.length === 0) return null;
  return (
    <div className="city-feed pointer-events-none absolute top-14 w-[250px] text-xs" style={{ left: left + 16 }}>
      <p className="mb-1 text-muted">Latest status changes</p>
      <ul>
        {seen.rows.map((r, i) => (
          <li key={r.key} className="flex justify-between gap-3 border-t border-[color:var(--hairline)] bg-ink px-2 py-1" style={{ opacity: 1 - i * 0.13 }}>
            <span className="text-muted">{r.id.replace(/^case-/, "").toUpperCase()}</span>
            <StatusTag status={r.status} />
          </li>
        ))}
      </ul>
    </div>
  );
}
