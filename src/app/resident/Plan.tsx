"use client";

import type { ReactNode } from "react";
import { motion } from "motion/react";
import type { Case } from "@contracts/types";
import { ListenButton } from "@/components/voice";
import { CheckLink } from "./CheckLink";
import { Conversation, Isolated, lastAgentMessage } from "./Conversation";
import type { Copy } from "./copy";
import { Marker, Perforation, Step } from "./Receipt";
import { SelfHelpSection, selfHelpSteps } from "./SelfHelp";
import { RECEIVED_LABEL, sessionRef, type Strings } from "./strings";
import { CARD, HEADING, LABEL, SMALL, SPRING, SPRING_SOFT, STAGGER } from "./ui";

// Each part of the plan arrives a beat after the one above it. Inside <MotionConfig reducedMotion="user">,
// so with reduced motion they fade in without moving.
function Part({ order, className, children }: { order: number; className?: string; children: ReactNode }) {
  return (
    <motion.div initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ ...SPRING, delay: 0.1 + order * STAGGER }} className={className}>
      {children}
    </motion.div>
  );
}

// "Your plan": the phone's last screen, shown once the queue holds this case's items. Every finding ends one
// of three ways and the plan says which: steps the person can do themselves today, what was sent for the
// council to decide, and what happens next. Still a ticket. The status label is the server's own; nothing
// here says what the council will decide, and the self-help steps are suggestions, not promises.
// The page keeps polling, so the plan moves on by itself when a caseworker reviews the items.
export function Plan({ kase, t, x, opening }: { kase: Case; t: Strings; x: Copy; opening: string }) {
  const label = kase.outcomeLabel ?? RECEIVED_LABEL;
  const localLabel = t.outcomeLabels[label];
  // "approved" is the queue's word for an item a caseworker has reviewed. It is never shown on screen.
  const isReviewed = (state: string) => state === "approved";
  const reviewed = kase.queue.every((item) => isReviewed(item.state));
  const steps = selfHelpSteps(kase);
  const said = lastAgentMessage(kase.messages);

  return (
    <div className="space-y-6">
      <motion.div initial={{ opacity: 0, y: 14, scale: 0.98 }} animate={{ opacity: 1, y: 0, scale: 1 }} transition={SPRING_SOFT} className={`relative overflow-hidden rounded-3xl ${CARD}`}>
        <div role="status" className="px-5 pb-5 pt-5">
          <p className={`font-medium text-(--r-accent) ${LABEL}`}>{x.stepPlan}</p>
          <h1 className={`mt-1 flex items-center gap-3 ${HEADING}`}>
            {/* An outlined green dot for "Referral received", solid once a caseworker has reviewed every item. */}
            <span aria-hidden="true" className={`size-3 shrink-0 rounded-full border-2 border-signal-green ${reviewed ? "bg-signal-green" : ""}`} />
            <bdi dir="ltr" lang="en">
              {label}
            </bdi>
          </h1>
          {localLabel && <p className={`mt-1 text-muted ${SMALL}`}>{localLabel}</p>}
          <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
            <p className={`text-muted ${LABEL}`}>
              {t.caseRef} <bdi className="font-mono font-medium tracking-[0.08em] text-ink">{sessionRef(kase.id)}</bdi>
            </p>
            {/* Lets the plan be heard: the assistant's last message, read aloud. Renders nothing without a voice key. */}
            {said && <ListenButton caseId={kase.id} seq={said.seq} lang={said.lang} at={said.at} />}
          </div>
        </div>

        {steps.length > 0 && (
          <>
            <Perforation />
            <Part order={0} className="px-5 py-5">
              <SelfHelpSection steps={steps} t={t} x={x} note={x.diyNote} />
            </Part>
          </>
        )}

        <Perforation />

        <Part order={1} className="px-5 pb-2 pt-5">
          <h2 className="font-medium">{t.tlSent}</h2>
          <ul className="mt-1 divide-y divide-(--hairline)">
            {kase.queue.map((item) => (
              <li key={item.id} className="flex items-start gap-3 py-3">
                <Marker state={isReviewed(item.state) ? "done" : "pending"} />
                <div className="min-w-0">
                  <p dir="ltr" lang="en" className={`text-start font-medium ${SMALL}`}>
                    <Isolated text={item.draft.title} />
                  </p>
                  <p className={`text-muted ${LABEL}`}>{isReviewed(item.state) ? t.itemReviewed : t.itemWaiting}</p>
                </div>
              </li>
            ))}
          </ul>
        </Part>

        <Perforation />

        <Part order={2} className="px-5 py-5">
          <h2 className="font-medium">{x.nextTitle}</h2>
          <ol className="mt-4">
            <Step state="done" title={t.tlSent} />
            <Step state={reviewed ? "done" : "current"} title={t.tlReview} note={reviewed ? t.tlReviewDone : t.tlReviewWaiting} />
            {/* Once reviewed, the open step says where the case is now. The decision itself is the council's. */}
            <Step state={reviewed ? "current" : "pending"} title={t.tlDecide} note={reviewed ? t.tlDecideAfterReview : t.tlDecideNote} last />
          </ol>
        </Part>
      </motion.div>

      <details className="px-1">
        <summary className={`min-h-12 cursor-pointer py-3 text-muted ${SMALL}`}>{t.showConversation}</summary>
        <div className="pb-4 pt-2">
          <Conversation messages={kase.messages} t={t} x={x} opening={opening} />
        </div>
      </details>

      <div className="flex flex-col items-center gap-1">
        <a href={`/home/${kase.id}`} className={`font-medium text-(--r-accent) underline underline-offset-4 ${SMALL}`}>{x.backToDashboard}</a>
        <CheckLink label={x.checkLink} />
      </div>

      <p className={`px-1 text-center text-muted ${LABEL}`}>{t.demoNote}</p>
    </div>
  );
}

// True when the conversation has ended with only do-it-yourself steps: there is nothing for the council.
export function planNeedsNothingSent(c: Case): boolean {
  return c.awaiting === "nothing" && c.drafts.length === 0 && c.queue.length === 0 && c.messages.length > 0 && selfHelpSteps(c).length > 0;
}

// "Your plan" at the end of the conversation, when nothing needed to go to the council. The composer stays.
export function PlanCard({ kase, t, x }: { kase: Case; t: Strings; x: Copy }) {
  return (
    <motion.section initial={{ opacity: 0, y: 14, scale: 0.98 }} animate={{ opacity: 1, y: 0, scale: 1 }} transition={SPRING_SOFT} className={`mt-6 rounded-3xl px-5 py-5 ${CARD}`}>
      <p className={`font-medium text-(--r-accent) ${LABEL}`}>{x.stepPlan}</p>
      <Part order={0} className="mt-2">
        <SelfHelpSection steps={selfHelpSteps(kase)} t={t} x={x} note={x.nothingToSend} />
      </Part>
      <CheckLink label={x.checkLink} className="mt-2" />
    </motion.section>
  );
}
