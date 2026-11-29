"use client";

import { motion } from "motion/react";
import type { Lang } from "@contracts/types";
import { COUNCIL_NAME, LANGS, SCRIPTED_LABEL, SYNTHETIC_LABEL, sessionRef, type Strings } from "./strings";
import { LABEL, TAG } from "./ui";

interface Props {
  caseId: string;
  lang: Lang;
  onLang: (lang: Lang) => void;
  t: Strings;
  scripted: boolean;
}

// Always on screen: the fictional council's name, the language control, the case reference and the honesty tags.
export function Header({ caseId, lang, onLang, t, scripted }: Props) {
  return (
    <header className="shrink-0 px-4 pb-2 pt-2">
      <div className="flex items-center justify-between gap-3">
        <p className="shrink-0 font-medium">
          <bdi>{COUNCIL_NAME}</bdi>
        </p>
        <div
          role="group"
          aria-label={t.language}
          className="grid min-w-0 flex-1 grid-cols-3 overflow-hidden rounded-panel border border-ink sm:max-w-64"
        >
          {LANGS.map((l, i) => {
            const active = l.code === lang;
            return (
              <button
                key={l.code}
                type="button"
                lang={l.code}
                aria-pressed={active}
                onClick={() => onLang(l.code)}
                className={`relative min-h-12 px-1 text-sm leading-[1.2] ${i > 0 ? "border-s border-ink" : ""} ${
                  active ? "font-medium text-paper-warm" : "text-ink"
                }`}
              >
                {/* One ink block slides to the chosen language. */}
                {active && <motion.span layoutId="lang-block" className="absolute inset-0 bg-ink" />}
                <span className="relative">{l.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      <div className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1">
        <p className={`me-auto text-muted ${LABEL}`}>
          {t.caseRef} <bdi>{sessionRef(caseId)}</bdi>
        </p>
        <span dir="ltr" lang="en" title={t.synthetic} className={TAG}>
          {SYNTHETIC_LABEL}
        </span>
        {scripted && (
          <span dir="ltr" lang="en" title={t.scripted} className={TAG}>
            {SCRIPTED_LABEL}
          </span>
        )}
      </div>
    </header>
  );
}
