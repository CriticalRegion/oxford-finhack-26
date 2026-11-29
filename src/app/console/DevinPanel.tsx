"use client";

import { useState } from "react";
import type { SkillInfo } from "@contracts/types";
import type { DevinRun } from "./devinRuns";

const linkClass = "underline hover:no-underline focus-visible:no-underline";

function preRunLabel(startedAt: string | null) {
  if (!startedAt) return "Pre-run, replayed";
  const at = new Date(startedAt);
  const time = at.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" });
  const day = at.toDateString() === new Date().toDateString() ? "today" : `on ${at.toLocaleDateString("en-GB")}`;
  return `Pre-run ${day} at ${time}, replayed`;
}

export function DevinPanel({ run, skill, canEnable }: { run: DevinRun; skill: SkillInfo; canEnable: boolean }) {
  const [error, setError] = useState<string | null>(null);
  const reviewedBy = skill.reviewedBy ?? run.reviewedBy;

  async function enable() {
    setError(null);
    try {
      const res = await fetch(`/api/skills/${skill.id}/enable`, { method: "POST" });
      if (res.status === 409) setError("Enable refused. No reviewer is recorded for this skill.");
      else if (!res.ok) setError("Enable failed. Nothing changed. Try again.");
    } catch {
      setError("Enable failed. Nothing changed. Try again.");
    }
  }

  const lines = [
    run.sourceUrl && (
      <>
        Read the council&rsquo;s page:{" "}
        <a href={run.sourceUrl} target="_blank" rel="noreferrer" className={linkClass}>
          source ↗
        </a>
      </>
    ),
    run.files.length > 0 && (
      <>Wrote {run.files.map((f) => `${f.path.split("/").pop()} (${f.added} lines)`).join(", ")}</>
    ),
    run.tests && (
      <>
        {run.tests.passed} of {run.tests.total} tests pass
      </>
    ),
    run.prUrl && (
      <>
        Opened a{" "}
        <a href={run.prUrl} target="_blank" rel="noreferrer" className={linkClass}>
          pull request ↗
        </a>
        {run.sessionUrl && (
          <>
            {" "}
            from this{" "}
            <a href={run.sessionUrl} target="_blank" rel="noreferrer" className={linkClass}>
              session ↗
            </a>
          </>
        )}
      </>
    ),
  ].filter(Boolean);

  return (
    <div className="mt-4 border-t border-[color:var(--hairline)] pt-3">
      <h3 className="flex justify-between text-xs text-muted">
        <span>Devin: {skill.id}</span>
        <span>{preRunLabel(run.startedAt)}</span>
      </h3>
      {error && <div className="mt-2 border border-[color:var(--hairline)] p-2 text-xs">{error}</div>}
      <ol className="mt-2 space-y-1 text-sm">
        {lines.map((line, i) => (
          <li key={i} className="fact-land break-words" style={{ animationDelay: `${i * 500}ms` }}>
            {line}
          </li>
        ))}
      </ol>
      <div className="mt-3 flex items-center justify-between gap-4">
        <span className="text-xs text-muted">
          {skill.enabled
            ? `Enabled. Reviewed by ${reviewedBy ?? "a caseworker"}`
            : reviewedBy
              ? `Reviewed by ${reviewedBy}. Not enabled yet`
              : "Not reviewed by a person yet. Not enabled"}
        </span>
        {canEnable && !skill.enabled && (
          <button
            onClick={enable}
            className="shrink-0 rounded-panel border border-[color:var(--hairline)] px-4 py-2 text-sm font-medium hover:bg-ink-raise"
          >
            Enable skill
          </button>
        )}
      </div>
    </div>
  );
}
