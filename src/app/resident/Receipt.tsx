"use client";

import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import type { Case, Message } from "@contracts/types";
import { Conversation, Isolated, lastAgentMessage } from "./Conversation";
import { RECEIVED_LABEL, sessionRef, type Strings } from "./strings";
import { DURATION, EASE, HEADING, LABEL, RISE, SMALL, STAGGER } from "./ui";

type StepState = "done" | "current" | "pending";

// A step marker, told by shape and weight, never colour: a filled ink disc with a tick (done), an ink ring
// with a dot (current), an empty ring (pending). When a step completes while the page is open, the tick draws in.
function Marker({ state }: { state: StepState }) {
  const still = useReducedMotion();
  return (
    <span className="relative flex size-6 shrink-0 items-center justify-center">
      <AnimatePresence initial={false} mode="wait">
        {state === "done" ? (
          <motion.span
            key="done"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="flex size-6 items-center justify-center rounded-full bg-ink text-paper-warm"
          >
            <svg viewBox="0 0 16 16" aria-hidden="true" className="size-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <motion.path
                d="M3.5 8.5l3 3 6-6.5"
                initial={still ? false : { pathLength: 0 }}
                animate={{ pathLength: 1 }}
                transition={{ duration: 0.4, delay: 0.1, ease: EASE }}
              />
            </svg>
          </motion.span>
        ) : state === "current" ? (
          <span key="current" className="flex size-6 items-center justify-center rounded-full border-2 border-ink">
            <span className="size-2 rounded-full bg-ink" />
          </span>
        ) : (
          <span key="pending" className="size-6 rounded-full border border-muted" />
        )}
      </AnimatePresence>
    </span>
  );
}

interface StepProps {
  state: StepState;
  title: string;
  note?: string;
  last?: boolean;
}

function Step({ state, title, note, last }: StepProps) {
  return (
    <li aria-current={state === "current" ? "step" : undefined} className="flex gap-3">
      <div className="flex flex-col items-center">
        <Marker state={state} />
        {!last && <span className={`w-px flex-1 ${state === "done" ? "bg-ink" : "bg-(--hairline)"}`} />}
      </div>
      <div className={last ? "" : "pb-6"}>
        <p className={state === "current" ? "font-medium" : state === "pending" ? "text-muted" : ""}>{title}</p>
        {note && <p className={`text-muted ${SMALL}`}>{note}</p>}
      </div>
    </li>
  );
}

// Shown once the queue holds this case's items, so the green dot never appears before the write is stored.
// The label is the server's own (MASTER_PROMPT s9) and is about receipt only: the council decides the outcome.
// The page keeps polling, so the timeline moves on by itself when a caseworker reviews the items.
export function Receipt({ kase, t, opening }: { kase: Case; t: Strings; opening: string }) {
  const label = kase.outcomeLabel ?? RECEIVED_LABEL;
  const localLabel = t.outcomeLabels[label];
  // "approved" is the queue's word for an item a caseworker has reviewed. It is never shown on screen.
  const isReviewed = (state: string) => state === "approved";
  const reviewed = kase.queue.every((item) => isReviewed(item.state));
  const part = (order: number) => ({ ...RISE, transition: { delay: order * STAGGER, duration: DURATION, ease: EASE } });

  return (
    <div className="space-y-8">
      <motion.div role="status" {...part(0)}>
        <h1 className={`flex items-center gap-3 ${HEADING}`}>
          {/* DESIGN.md: an outlined green dot for "Referral received", solid once a caseworker has reviewed every item. */}
          <span
            aria-hidden="true"
            className={`size-3 shrink-0 rounded-full border-2 border-signal-green ${reviewed ? "bg-signal-green" : ""}`}
          />
          <bdi dir="ltr" lang="en">
            {label}
          </bdi>
        </h1>
        {localLabel && <p className={`mt-1 text-muted ${SMALL}`}>{localLabel}</p>}
        <p className="mt-3">{t.receiptHas}</p>
        <p className={`mt-1 text-muted ${SMALL}`}>
          {t.caseRef} <bdi>{sessionRef(kase.id)}</bdi>
        </p>
      </motion.div>

      <motion.ol {...part(1)}>
        <Step state="done" title={t.tlSent} />
        <Step state={reviewed ? "done" : "current"} title={t.tlReview} note={reviewed ? t.tlReviewDone : t.tlReviewWaiting} />
        <Step state="pending" title={t.tlDecide} note={t.tlDecideNote} last />
      </motion.ol>

      <motion.section {...part(2)}>
        <h2 className="font-medium">{t.whatWasSent}</h2>
        <ul className="mt-2 divide-y divide-(--hairline) border-y border-(--hairline)">
          {kase.queue.map((item) => (
            <li key={item.id} className="flex items-start gap-3 py-3">
              <Marker state={isReviewed(item.state) ? "done" : "pending"} />
              <div className="min-w-0">
                <p dir="ltr" lang="en" className="text-start font-medium">
                  <Isolated text={item.draft.title} />
                </p>
                <p className={`text-muted ${LABEL}`}>{isReviewed(item.state) ? t.itemReviewed : t.itemWaiting}</p>
              </div>
            </li>
          ))}
        </ul>
      </motion.section>

      <details className="border-t border-(--hairline) pt-2">
        <summary className={`min-h-12 cursor-pointer py-3 text-muted ${SMALL}`}>{t.showConversation}</summary>
        <div className="pb-4 pt-2">
          <Conversation messages={kase.messages} t={t} opening={opening} />
        </div>
      </details>

      <p className={`text-muted ${LABEL}`}>{t.demoNote}</p>
    </div>
  );
}

// Shown under the conversation when the agent has handed the case to a person.
export function HandedOver({ messages, t }: { messages: Message[]; t: Strings }) {
  const said = lastAgentMessage(messages);
  // The agent's last message is normally the newest bubble; repeat it only if something came after it.
  const repeat = said && messages[messages.length - 1] !== said ? said : null;

  return (
    <motion.section {...RISE} role="status" className="mt-6 rounded-panel border border-ink p-4">
      {repeat && (
        <p dir="auto" lang={repeat.lang} className="mb-2 whitespace-pre-wrap [overflow-wrap:anywhere]">
          <Isolated text={repeat.text} />
        </p>
      )}
      <p className="font-medium">{t.handedNote}</p>
    </motion.section>
  );
}
