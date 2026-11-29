"use client";

import { useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import type { ActionDraft, Case } from "@contracts/types";
import type { Copy } from "./copy";
import { stepTitle } from "./SelfHelp";
import type { Strings } from "./strings";
import { LABEL, SMALL, SOFT_SHADOW, SPRING } from "./ui";

interface Applying {
  id: string;
  action: ActionDraft;
  why: string;
}

// The "help found" tray, read straight from case.skillResults. It counts the skills that say help may
// apply, shows one pill per item with the draft's own title, and a muted pill while others still need an
// answer. It never shows an amount, and it stays hidden until something has been checked.
export function HelpTray({ results, t, x }: { results: Case["skillResults"]; t: Strings; x: Copy }) {
  const [open, setOpen] = useState(false);
  const applying: Applying[] = Object.entries(results).flatMap(([id, r]) =>
    r.status === "applies" ? [{ id, action: r.action, why: r.why }] : [],
  );
  // Do-it-yourself steps come first, so their marker is in view beside the items that go to the council.
  applying.sort((a, b) => Number(b.action.kind === "self_help") - Number(a.action.kind === "self_help"));
  const checking = Object.values(results).filter((r) => r.status === "needs_fact").length;
  if (applying.length === 0 && checking === 0) return null;
  const count = applying.length;

  return (
    <motion.section
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: 16 }}
      transition={SPRING}
      aria-label={x.helpTitle}
      className={`absolute inset-x-3 bottom-full mb-2 overflow-hidden rounded-3xl border border-(--hairline) bg-white ${SOFT_SHADOW}`}
    >
      <button
        type="button"
        aria-expanded={open}
        disabled={count === 0}
        onClick={() => setOpen(!open)}
        className="flex min-h-12 w-full items-center gap-3 px-3 text-start"
      >
        <span className="relative flex size-7 shrink-0 items-center justify-center overflow-hidden rounded-full bg-(--r-accent) text-sm font-medium text-white">
          {/* The number ticks up when another skill says help may apply. */}
          <AnimatePresence mode="popLayout" initial={false}>
            <motion.span key={count} initial={{ y: 14, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: -14, opacity: 0 }} transition={SPRING}>
              {count}
            </motion.span>
          </AnimatePresence>
        </span>
        <span className={`min-w-0 flex-1 font-medium ${SMALL}`}>
          {count === 0 ? x.helpChecking : count === 1 ? x.helpOne : x.helpMany}
        </span>
        {count > 0 && (
          <motion.svg animate={{ rotate: open ? 180 : 0 }} viewBox="0 0 16 16" aria-hidden="true" className="size-4 shrink-0 text-muted" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M3.5 10l4.5-4.5L12.5 10" />
          </motion.svg>
        )}
      </button>

      {!open && (
        <ul className="flex gap-2 overflow-x-auto px-3 pb-3">
          {applying.map((item) => (
            <motion.li key={item.id} layout initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} transition={SPRING} className="shrink-0">
              <span className={`flex items-center gap-2 whitespace-nowrap rounded-full bg-(--r-accent-soft) px-3 py-1 font-medium text-(--r-accent) ${LABEL}`}>
                <bdi dir="ltr" lang="en">
                  {stepTitle(item.action.title)}
                </bdi>
                {/* A step the person does themselves, not something sent to the council. */}
                {item.action.kind === "self_help" && <span className="rounded-full border border-(--r-accent) px-2 font-normal">{x.diyMarker}</span>}
              </span>
            </motion.li>
          ))}
          {checking > 0 && (
            <li className="shrink-0">
              <span className={`block whitespace-nowrap rounded-full border border-dashed border-(--hairline) px-3 py-1 text-muted ${LABEL}`}>
                {x.checkingMore.replace("{n}", String(checking))}
              </span>
            </li>
          )}
        </ul>
      )}

      <AnimatePresence initial={false}>
        {open && (
          <motion.ul
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={SPRING}
            className="max-h-72 divide-y divide-(--hairline) overflow-y-auto border-t border-(--hairline)"
          >
            {applying.map((item) => (
              <li key={item.id} className="px-4 py-3">
                <p dir="ltr" lang="en" className={`text-start font-medium ${SMALL}`}>
                  {stepTitle(item.action.title)}
                </p>
                {/* The skill's own reason. Left out if it carries a figure: amounts belong on the review sheet. */}
                {!/£|\bGBP\b/.test(item.why) && !item.why.includes("%") && (
                  <p dir="ltr" lang="en" className={`mt-1 text-start text-muted ${LABEL}`}>
                    {item.why}
                  </p>
                )}
                <p className={`mt-1 text-muted ${LABEL}`}>
                  {typeof item.action.sourceUrl === "string" ? (
                    <a href={item.action.sourceUrl} target="_blank" rel="noopener noreferrer" className="inline-block py-1 text-(--r-accent) underline underline-offset-4">
                      {t.rule} <bdi>{item.action.version}</bdi> {"\u00b7"} {t.source} <span aria-hidden="true">{t.arrow}</span>
                    </a>
                  ) : (
                    t.noPublishedRule
                  )}
                </p>
              </li>
            ))}
          </motion.ul>
        )}
      </AnimatePresence>
    </motion.section>
  );
}
