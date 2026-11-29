"use client";

import { useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import type { Lang } from "@contracts/types";
import { AssistantMark } from "./AssistantMark";
import type { Copy } from "./copy";
import { EnvelopeIcon } from "./Inbox";
import { LANGS, SCRIPTED_LABEL, SYNTHETIC_LABEL, sessionRef, type Strings } from "./strings";
import { LABEL, SMALL, SOFT_SHADOW, SPRING, PILL_TAG, type Phase } from "./ui";

function Globe() {
  return (
    <svg viewBox="0 0 20 20" aria-hidden="true" className="size-5 shrink-0" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round">
      <circle cx="10" cy="10" r="7.25" />
      <path d="M2.75 10h14.5M10 2.75c2.2 2.3 2.2 12.2 0 14.5M10 2.75c-2.2 2.3-2.2 12.2 0 14.5" />
    </svg>
  );
}

interface Props {
  caseId: string;
  lang: Lang;
  onLang: (lang: Lang) => void;
  t: Strings;
  x: Copy;
  scripted: boolean;
  phase: Phase;
  unread: number;        // council messages this browser has not shown yet
  inboxOpen: boolean;
  onInbox: () => void;
}

// Always on screen: the assistant's mark and name (it carries the fictional council's name), what it is
// doing right now, the language control, the case reference and the honesty tags.
export function Header({ caseId, lang, onLang, t, x, scripted, phase, unread, inboxOpen, onInbox }: Props) {
  const [open, setOpen] = useState(false);
  const status = phase === "reading" ? x.reading : phase === "checking" ? x.checking : x.ready;

  return (
    <header className="relative z-20 shrink-0 px-4 pb-3 pt-[max(1rem,env(safe-area-inset-top))]">
      <div className="flex items-center gap-3">
        <AssistantMark working={phase !== "ready"} />
        <div className="min-w-0 flex-1">
          <p className="font-medium leading-[1.25] rtl:leading-[1.5]">{x.assistantName}</p>
          <p role="status" className={`flex items-center gap-2 text-muted ${LABEL}`}>
            <AnimatePresence mode="wait" initial={false}>
              <motion.span
                key={phase}
                initial={{ opacity: 0, y: 4 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -4 }}
                transition={{ duration: 0.16 }}
                className={phase === "ready" ? "" : "text-(--r-accent)"}
              >
                {status}
              </motion.span>
            </AnimatePresence>
          </p>
        </div>

        {/* The council inbox. The badge counts messages not yet opened in this browser. */}
        <button
          type="button"
          aria-haspopup="dialog"
          aria-expanded={inboxOpen}
          aria-label={unread > 0 ? `${x.inboxTitle} (${unread} ${x.inboxNew})` : x.inboxTitle}
          onClick={onInbox}
          className="relative -me-1 flex size-11 shrink-0 items-center justify-center rounded-full border border-(--hairline) bg-white"
        >
          <EnvelopeIcon />
          <AnimatePresence>
            {unread > 0 && (
              <motion.span
                key="badge"
                aria-hidden="true"
                initial={{ opacity: 0, scale: 0.4 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.4 }}
                transition={SPRING}
                className="absolute -end-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-(--r-accent) px-1 text-[11px] font-medium leading-none text-white ring-2 ring-paper-warm"
              >
                {unread > 9 ? "9+" : unread}
              </motion.span>
            )}
          </AnimatePresence>
        </button>

        <div className="relative shrink-0">
          <button
            type="button"
            aria-haspopup="menu"
            aria-expanded={open}
            aria-label={x.changeLanguage}
            onClick={() => setOpen(!open)}
            className={`flex h-11 items-center gap-2 rounded-full border border-(--hairline) bg-white px-3 font-medium ${SMALL}`}
          >
            <Globe />
            <span className="uppercase">{lang}</span>
          </button>
          <AnimatePresence>
            {open && (
              <motion.div
                role="menu"
                initial={{ opacity: 0, y: -6, scale: 0.96 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: -6, scale: 0.96 }}
                transition={SPRING}
                className={`absolute end-0 top-full z-30 mt-2 w-44 rounded-2xl border border-(--hairline) bg-white p-1 ${SOFT_SHADOW}`}
              >
                {LANGS.map((l) => (
                  <button
                    key={l.code}
                    type="button"
                    role="menuitemradio"
                    aria-checked={l.code === lang}
                    lang={l.code}
                    onClick={() => {
                      onLang(l.code);
                      setOpen(false);
                    }}
                    className={`flex min-h-11 w-full items-center justify-between rounded-xl px-3 text-start ${SMALL} ${
                      l.code === lang ? "bg-(--r-accent-soft) font-medium text-(--r-accent)" : "text-ink"
                    }`}
                  >
                    <span>{l.label}</span>
                    {l.code === lang && (
                      <svg viewBox="0 0 16 16" aria-hidden="true" className="size-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                        <path d="M3.5 8.5l3 3 6-6.5" />
                      </svg>
                    )}
                  </button>
                ))}
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-2">
        {/* Back to the resident's dashboard, where the plan, messages and next instalment live. */}
        <a href={`/home/${caseId}`} className={`${PILL_TAG} flex items-center gap-1 border-(--r-accent) font-medium text-(--r-accent)`}>
          <svg viewBox="0 0 16 16" aria-hidden="true" className="size-3.5 shrink-0 rtl:-scale-x-100" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M10 3.5L5.5 8l4.5 4.5" />
          </svg>
          {x.dashboard}
        </a>
        <span className={`${PILL_TAG} font-medium text-ink`}>
          {t.caseRef} <bdi className="font-mono">{sessionRef(caseId)}</bdi>
        </span>
        <span dir="ltr" lang="en" title={t.synthetic} className={PILL_TAG}>
          {SYNTHETIC_LABEL}
        </span>
        {scripted && (
          <span dir="ltr" lang="en" title={t.scripted} className={PILL_TAG}>
            {SCRIPTED_LABEL}
          </span>
        )}
      </div>
    </header>
  );
}
