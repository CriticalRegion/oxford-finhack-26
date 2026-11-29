"use client";

import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { motion } from "motion/react";
import type { ActionDraft, Case } from "@contracts/types";
import { Conversation, Isolated, lastAgentMessage } from "./Conversation";
import type { Copy } from "./copy";
import { SelfHelpSection, selfHelpSteps } from "./SelfHelp";
import { residentFacts, type Strings } from "./strings";
import { BUTTON_ACCENT, BUTTON_QUIET, CARD, HEADING, LABEL, SMALL, SPRING, SPRING_SOFT, STAGGER } from "./ui";

interface CardProps {
  draft: ActionDraft;
  t: Strings;
  order: number;
  ticked: boolean;
  disabled: boolean;
  onTick: (on: boolean) => void;
}

// One thing that would be sent: an accent tick toggle to share it or not, its title, what it says,
// and where the rule comes from.
function DraftCard({ draft, t, order, ticked, disabled, onTick }: CardProps) {
  const [open, setOpen] = useState(false);
  const bodyId = useId();
  const long = draft.body.length > 110;

  return (
    <motion.li
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ ...SPRING, delay: 0.1 + order * STAGGER }}
      className={`rounded-3xl px-4 pb-1 pt-2 ${CARD} ${ticked ? "" : "opacity-70"}`}
    >
      {/* Title and body are in English: this is exactly what the council would receive. */}
      <label className="flex min-h-12 cursor-pointer items-center gap-3">
        <input
          type="checkbox"
          checked={ticked}
          disabled={disabled}
          onChange={(e) => onTick(e.target.checked)}
          aria-label={`${t.include}: ${draft.title}`}
          className="peer sr-only"
        />
        <span
          aria-hidden="true"
          className={`flex size-7 shrink-0 items-center justify-center rounded-full border-2 peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-(--r-accent) ${
            ticked ? "border-(--r-accent) bg-(--r-accent) text-white" : "border-muted bg-white text-transparent"
          }`}
        >
          <svg viewBox="0 0 16 16" className="size-4" fill="none" stroke="currentColor" strokeWidth="2.25" strokeLinecap="round" strokeLinejoin="round">
            <motion.path d="M3.5 8.5l3 3 6-6.5" initial={false} animate={{ pathLength: ticked ? 1 : 0 }} transition={{ duration: 0.25 }} />
          </svg>
        </span>
        <span dir="ltr" lang="en" className="min-w-0 flex-1 text-start font-medium">
          <Isolated text={draft.title} />
        </span>
      </label>
      <p
        id={bodyId}
        dir="ltr"
        lang="en"
        className={`whitespace-pre-wrap text-start text-muted [overflow-wrap:anywhere] ${SMALL} ${open ? "" : "line-clamp-2"}`}
      >
        <Isolated text={draft.body} />
      </p>
      <div className={`flex items-center justify-between gap-3 text-muted ${LABEL}`}>
        {typeof draft.sourceUrl === "string" ? (
          <a href={draft.sourceUrl} target="_blank" rel="noopener noreferrer" className="inline-block py-3 text-(--r-accent) underline underline-offset-4">
            {t.rule} <bdi>{draft.version}</bdi> {"\u00b7"} {t.source} <span aria-hidden="true">{t.arrow}</span>
          </a>
        ) : (
          <span className="inline-block py-3">{t.noPublishedRule}</span>
        )}
        {long && (
          <button type="button" aria-expanded={open} aria-controls={bodyId} onClick={() => setOpen(!open)} className="shrink-0 py-3 font-medium text-ink">
            {open ? t.less : t.more}
          </button>
        )}
      </div>
    </motion.li>
  );
}

interface Props {
  kase: Case;
  t: Strings;
  x: Copy;
  opening: string;
  busy: boolean;                              // a request is running: no second tap
  sent: boolean;                              // the queue write has just succeeded: the button becomes a tick
  isTicked: (draftId: string) => boolean;
  onTick: (draftId: string, on: boolean) => void;
  notice: ReactNode;                          // why the last Send or Not now failed, if it did
  onAgree: () => void;
  onDecline: () => void;
  children: ReactNode;                        // the message bar, for putting something right instead
}

// The review sheet, a bottom sheet over the dimmed conversation: what the assistant understood (each fact
// beside the person's own words), what would be sent and why, then the choice, pinned at the bottom.
// Nothing here claims an outcome. The council decides.
export function ConsentSheet({ kase, t, x, opening, busy, sent, isTicked, onTick, notice, onAgree, onDecline, children }: Props) {
  const titleId = useId();
  const title = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    title.current?.focus({ preventScroll: true });
  }, []);

  const facts = residentFacts(t, kase.facts);
  const said = lastAgentMessage(kase.messages);
  const noneTicked = !kase.drafts.some((d) => isTicked(d.id));

  return (
    <motion.section
      aria-labelledby={titleId}
      initial={{ y: "100%" }}
      animate={{ y: 0 }}
      exit={{ y: "100%" }}
      transition={SPRING_SOFT}
      className="absolute inset-x-0 bottom-0 top-10 flex flex-col overflow-hidden rounded-t-[28px] bg-paper-warm shadow-[0_-16px_48px_rgba(12,22,38,0.22)]"
    >
      <div aria-hidden="true" className="flex shrink-0 justify-center pb-1 pt-2">
        <span className="h-1 w-10 rounded-full bg-(--hairline)" />
      </div>

      <div className="min-h-0 flex-1 space-y-8 overflow-y-auto overflow-x-hidden px-4 pb-6 pt-3">
        <div>
          <h1 id={titleId} ref={title} tabIndex={-1} className={`outline-none ${HEADING}`}>
            {t.consentTitle}
          </h1>
          {said && (
            <p dir="auto" lang={said.lang} className="mt-3 whitespace-pre-wrap text-muted [overflow-wrap:anywhere]">
              <Isolated text={said.text} />
            </p>
          )}
        </div>

        <section>
          <h2 className="font-medium">{t.understoodTitle}</h2>
          {facts.length === 0 ? (
            <p className="mt-2 text-muted">{t.understoodEmpty}</p>
          ) : (
            <ul className={`mt-3 divide-y divide-(--hairline) rounded-3xl ${CARD}`}>
              {facts.map((fact) => (
                // The person's own words sit under the fact they produced.
                <li key={fact.key} className="px-4 py-3">
                  <p className={SMALL}>{fact.label}</p>
                  {fact.quote && (
                    <p className={`mt-1 border-s-2 border-(--r-accent) ps-2 text-muted [overflow-wrap:anywhere] ${LABEL}`}>
                      {t.quoteOpen}
                      <bdi lang={kase.lang}>
                        <Isolated text={fact.quote} />
                      </bdi>
                      {t.quoteClose}
                    </p>
                  )}
                </li>
              ))}
            </ul>
          )}
          <p className={`mt-3 text-muted ${SMALL}`}>{t.correctHint}</p>
        </section>

        <section>
          <h2 className="font-medium">{t.wouldSendTitle}</h2>
          <p className={`mt-1 text-muted ${SMALL}`}>{x.sentLead}</p>
          {t.inEnglishNote && <p className={`mt-1 text-muted ${SMALL}`}>{t.inEnglishNote}</p>}
          <ul className="mt-3 space-y-3">
            {kase.drafts.map((draft, i) => (
              <DraftCard
                key={draft.id}
                draft={draft}
                t={t}
                order={i}
                ticked={isTicked(draft.id)}
                disabled={busy}
                onTick={(on) => onTick(draft.id, on)}
              />
            ))}
          </ul>
        </section>

        {/* The full steps, with the numbers to call: the same cards the plan shows after sending. */}
        <SelfHelpSection steps={selfHelpSteps(kase)} t={t} x={x} note={x.notSent} />

        <section>{children}</section>

        <details className="border-t border-(--hairline) pt-2">
          <summary className={`min-h-12 cursor-pointer py-3 text-muted ${SMALL}`}>{t.showConversation}</summary>
          <div className="pb-4 pt-2">
            <Conversation messages={kase.messages} t={t} x={x} opening={opening} />
          </div>
        </details>
      </div>

      <div className="shrink-0 border-t border-(--hairline) bg-white px-4 pb-[max(0.5rem,env(safe-area-inset-bottom))] pt-3">
        <p className={`text-center text-muted ${LABEL}`}>{t.councilDecides}</p>
        <div className="mt-3 flex justify-center">
          {/* When the queue write succeeds the button closes into a tick, then the receipt takes over. */}
          <motion.button
            type="button"
            layout
            transition={SPRING}
            whileTap={{ scale: 0.97 }}
            onClick={onAgree}
            disabled={(busy && !sent) || noneTicked}
            aria-label={x.sendToCouncil}
            className={`flex items-center justify-center ${BUTTON_ACCENT} ${sent ? "w-12 px-0! disabled:opacity-100" : "w-full"}`}
          >
            {sent ? (
              <motion.svg
                initial={{ scale: 0.3, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                transition={{ ...SPRING, delay: 0.1 }}
                viewBox="0 0 16 16"
                aria-hidden="true"
                className="size-6 shrink-0"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.25"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="M3.5 8.5l3 3 6-6.5" />
              </motion.svg>
            ) : (
              <motion.span layout="position">{x.sendToCouncil}</motion.span>
            )}
          </motion.button>
        </div>
        <button type="button" onClick={onDecline} disabled={busy} className={`w-full ${BUTTON_QUIET} ${SMALL}`}>
          {t.notNow}
        </button>
        {noneTicked && (
          <p role="status" className={`pb-2 text-center text-muted ${LABEL}`}>
            {t.noneTicked}
          </p>
        )}
        {notice}
      </div>
    </motion.section>
  );
}
