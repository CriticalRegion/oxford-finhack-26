"use client";

import { useCallback, useState, useSyncExternalStore } from "react";
import type { Lang } from "@contracts/types";
import { isLang } from "./strings";

// The chosen language is kept in sessionStorage per case, so a reload before the first message keeps it.
const listeners = new Set<() => void>();

function subscribe(onChange: () => void) {
  listeners.add(onChange);
  return () => {
    listeners.delete(onChange);
  };
}

function read(key: string): Lang | null {
  try {
    const stored = window.sessionStorage.getItem(key);
    return isLang(stored) ? stored : null;
  } catch {
    return null; // storage is blocked: the choice still holds until the page is closed
  }
}

// Returns the language the person picked for this case (null until they pick one) and a setter.
export function useChosenLang(caseId: string): [Lang | null, (lang: Lang) => void] {
  const key = `frontline:resident-lang:${caseId}`;
  const stored = useSyncExternalStore(subscribe, () => read(key), () => null);
  const [picked, setPicked] = useState<Lang | null>(null);

  const choose = useCallback(
    (lang: Lang) => {
      try {
        window.sessionStorage.setItem(key, lang);
      } catch {
        // storage is blocked: `picked` carries the choice instead
      }
      setPicked(lang);
      listeners.forEach((notify) => notify());
    },
    [key],
  );

  return [picked ?? stored, choose];
}
