"use client";

import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { motion } from "motion/react";
import type { ActionDraft, Case } from "@contracts/types";
import { Conversation, Isolated, lastAgentMessage } from "./Conversation";
import { residentFacts, type Strings } from "./strings";
import { BUTTON_INK, BUTTON_PAPER, DURATION, EASE, HEADING, LABEL, RISE, SMALL, STAGGER } from "./ui";

interface CardProps {
  draft: ActionDraft;
  t: Strings;
  order: number;
  ticked: boolean;
  disabled: boolean;
  onTick: (on: boolean) => void;
}

// One thing that would be sent: a tick box to share it or not, its title, what it says, and where the rule comes from.
function DraftCard({ draft, t, order, ticked, disabled, onTick }: CardProps) {
  const [open, setOpen] = useState(false);
  const bodyId = useId();
  const long = draft.body.length > 110;

  return (
    <motion.li
      {...RISE}
      transition={{ delay: order * STAGGER, duration: DURATION, ease: EASE }}
      className={`rounded-panel border bg-paper px-4 pb-1 pt-2 ${ticked ? "border-ink" : "border-(--hairline)"}`}
    >
      {/* Title and body are in English: this is exactly what the council would receive. */}
      <label className="flex min-h-12 cursor-pointer items-center gap-3">
        <input
          type="checkbox"
          checked={ticked}
          disabled={disabled}
          onChange={(e) => onTick(e.target.checked)}
          aria-label={`${t.include}: ${draft.title}`}
          className="size-6 shrink-0 accent-ink"
        />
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
          <a
            href={draft.sourceUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-block py-3 hover:underline focus-visible:underline"
          >
            {t.rule} <bdi>{draft.version}</bdi> {"\u00b7"} {t.source} <span aria-hidden="true">{t.arrow}</span>
          </a>
        ) : (
          <span className="inline-block py-3">{t.noPublishedRule}</span>
        )}
        {long && (
          <button
            type="button"
            aria-expanded={open}
            aria-controls={bodyId}
            onClick={() => setOpen(!open)}
            className="shrink-0 py-3 font-medium text-ink underline underline-offset-4"
          >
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
  opening: string;
  busy: boolean;                              // a request is running: no second tap
  isTicked: (draftId: string) => boolean;
  onTick: (draftId: string, on: boolean) => void;
  notice: ReactNode;                          // why the last Send or Not now failed, if it did
  onAgree: () => void;
  onDecline: () => void;
  children: ReactNode;                        // the message box, for putting something right instead
}

// The review sheet, shown when the agent is waiting for consent: what it understood (each fact beside the
// person's own words), what would be sent and why, then the choice. The choice stays pinned at the bottom.
// Nothing here claims an outcome. The council decides.
export function ConsentSheet({ kase, t, opening, busy, isTicked, onTick, notice, onAgree, onDecline, children }: Props) {
  const titleId = useId();
  const title = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    title.current?.focus({ preventScroll: true });
  }, []);

  const facts = residentFacts(t, kase.facts);
  const said = lastAgentMessage(kase.messages);
  const noneTicked = !kase.drafts.some((d) => isTicked(d.id));

  return (
    <section aria-labelledby={titleId} className="flex h-full flex-col border-t border-ink bg-paper-warm">
      <div className="min-h-0 flex-1 space-y-8 overflow-y-auto overflow-x-hidden px-4 py-6">
        <div>
          <h1 id={titleId} ref={title} tabIndex={-1} className={`outline-none ${HEADING}`}>
            {t.consentTitle}
          </h1>
          {said && (
            <p dir="auto" lang={said.lang} className="mt-3 whitespace-pre-wrap [overflow-wrap:anywhere]">
              <Isolated text={said.text} />
            </p>
          )}
        </div>

        <section>
          <h2 className="font-medium">{t.understoodTitle}</h2>
          {facts.length === 0 ? (
            <p className="mt-2 text-muted">{t.understoodEmpty}</p>
          ) : (
            <ul className="mt-3 space-y-3">
              {facts.map((fact) => (
                // The person's own words sit under the fact they produced, tied to it by one ink line.
                <li key={fact.key} className="border-s border-ink ps-3">
                  <p>{fact.label}</p>
                  {fact.quote && (
                    <p className={`mt-1 text-muted [overflow-wrap:anywhere] ${SMALL}`}>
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

        <section className="border-t border-(--hairline) pt-6">{children}</section>

        <details className="border-t border-(--hairline) pt-2">
          <summary className={`min-h-12 cursor-pointer py-3 text-muted ${SMALL}`}>{t.showConversation}</summary>
          <div className="pb-4 pt-2">
            <Conversation messages={kase.messages} t={t} opening={opening} />
          </div>
        </details>
      </div>

      <div className="shrink-0 border-t border-(--hairline) px-4 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-3">
        <p className={SMALL}>{t.councilDecides}</p>
        <div className="mt-2 grid grid-cols-[2fr_3fr] gap-2">
          <button type="button" onClick={onDecline} disabled={busy} className={BUTTON_PAPER}>
            {t.notNow}
          </button>
          <button type="button" onClick={onAgree} disabled={busy || noneTicked} className={BUTTON_INK}>
            {t.send}
          </button>
        </div>
        {noneTicked && (
          <p role="status" className={`mt-2 text-muted ${LABEL}`}>
            {t.noneTicked}
          </p>
        )}
        {notice}
      </div>
    </section>
  );
}
