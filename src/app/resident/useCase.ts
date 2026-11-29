"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { Case } from "@contracts/types";

export type CaseState =
  | { status: "loading" }
  | { status: "missing" }
  | { status: "ready"; data: Case };

const POLL_MS = 1500;

// Polls GET /api/cases/:id. The server is the source of truth: everything on the page renders from this.
export function useCase(caseId: string) {
  const [state, setState] = useState<CaseState>({ status: "loading" });
  const issued = useRef(0);   // number of the newest request sent
  const applied = useRef(0);  // number of the request whose answer is on screen
  const latest = useRef<Case | null>(null);

  // Fetches once and returns the newest case known, or null if there is none.
  const refresh = useCallback(async (): Promise<Case | null> => {
    const mine = ++issued.current;
    try {
      const res = await fetch(`/api/cases/${encodeURIComponent(caseId)}`, { cache: "no-store" });
      if (res.status === 404) {
        if (mine > applied.current) {
          applied.current = mine;
          latest.current = null;
          setState({ status: "missing" });
        }
        return latest.current;
      }
      if (!res.ok) return latest.current;
      const data = (await res.json()) as Case;
      // A slow answer must never overwrite a newer one.
      if (mine > applied.current) {
        applied.current = mine;
        latest.current = data;
        setState({ status: "ready", data });
      }
    } catch {
      // Offline or the server is restarting: keep what is on screen and try again on the next tick.
    }
    return latest.current;
  }, [caseId]);

  useEffect(() => {
    // Both fetches run from timers, so state is only ever set from a callback.
    const first = setTimeout(() => void refresh(), 0);
    const timer = setInterval(() => void refresh(), POLL_MS);
    return () => {
      clearTimeout(first);
      clearInterval(timer);
    };
  }, [refresh]);

  return { state, refresh };
}

export type PostResult<T> = { ok: true; data: T } | { ok: false; error: string | null };

// POSTs JSON. On a non-OK response, `error` is the `error` string from the JSON body when there is one.
export async function postJson<T>(url: string, body: unknown): Promise<PostResult<T>> {
  try {
    const res = await fetch(url, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(body),
    });
    const json: unknown = await res.json().catch(() => null);
    if (!res.ok) return { ok: false, error: errorFrom(json) };
    return { ok: true, data: json as T };
  } catch {
    return { ok: false, error: null };
  }
}

function errorFrom(json: unknown): string | null {
  if (typeof json !== "object" || json === null || !("error" in json)) return null;
  const { error } = json as { error: unknown };
  return typeof error === "string" && error.trim() ? error : null;
}
