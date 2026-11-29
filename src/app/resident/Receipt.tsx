"use client";

import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import type { Message } from "@contracts/types";
import { Isolated, lastAgentMessage } from "./Conversation";
import type { Strings } from "./strings";
import { CARD, POP, SMALL, SPRING, SPRING_SOFT } from "./ui";

type StepState = "done" | "current" | "pending";

// A step marker, told by shape and weight, never colour: a filled ink disc with a tick (done), an ink ring
// with a dot (current), an empty ring (pending). When a step completes while the page is open, the tick draws in.
export function Marker({ state }: { state: StepState }) {
  const still = useReducedMotion();
  return (
    <span className="relative flex size-6 shrink-0 items-center justify-center">
      <AnimatePresence initial={false} mode="wait">
        {state === "done" ? (
          <motion.span
            key="done"
            initial={{ scale: 0.6, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={SPRING}
            className="flex size-6 items-center justify-center rounded-full bg-ink text-paper-warm"
          >
            <svg viewBox="0 0 16 16" aria-hidden="true" className="size-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <motion.path d="M3.5 8.5l3 3 6-6.5" initial={still ? false : { pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 0.4, delay: 0.15 }} />
            </svg>
          </motion.span>
        ) : state === "current" ? (
          <span key="current" className="flex size-6 items-center justify-center rounded-full border-2 border-ink bg-white">
            <span className="size-2 rounded-full bg-ink" />
          </span>
        ) : (
          <span key="pending" className="size-6 rounded-full border-2 border-(--hairline) bg-white" />
        )}
      </AnimatePresence>
    </span>
  );
}

export function Step({ state, title, note, last }: { state: StepState; title: string; note?: string; last?: boolean }) {
  return (
    <li aria-current={state === "current" ? "step" : undefined} className="flex gap-3">
      <div className="flex flex-col items-center">
        <Marker state={state} />
        {!last && (
          <span className="relative w-0.5 flex-1 overflow-hidden rounded-full bg-(--hairline)">
            {/* The line fills as the step above it completes. */}
            <motion.span initial={false} animate={{ scaleY: state === "done" ? 1 : 0 }} transition={SPRING_SOFT} className="absolute inset-0 origin-top bg-ink" />
          </span>
        )}
      </div>
      <div className={last ? "" : "pb-6"}>
        <p className={state === "current" ? "font-medium" : state === "pending" ? "text-muted" : ""}>{title}</p>
        {note && <p className={`text-muted ${SMALL}`}>{note}</p>}
      </div>
    </li>
  );
}

// The perforation across the ticket: a dashed line with a notch cut into each edge.
export function Perforation() {
  return (
    <div aria-hidden="true" className="relative">
      <span className="absolute -start-3 top-1/2 size-6 -translate-y-1/2 rounded-full border border-(--hairline) bg-paper-warm" />
      <span className="absolute -end-3 top-1/2 size-6 -translate-y-1/2 rounded-full border border-(--hairline) bg-paper-warm" />
      <div className="mx-5 border-t border-dashed border-muted/40" />
    </div>
  );
}

// Shown under the conversation when the agent has handed the case to a person.
export function HandedOver({ messages, t }: { messages: Message[]; t: Strings }) {
  const said = lastAgentMessage(messages);
  // The agent's last message is normally the newest bubble; repeat it only if something came after it.
  const repeat = said && messages[messages.length - 1] !== said ? said : null;

  return (
    <motion.section {...POP} role="status" className={`mt-6 rounded-3xl p-4 ${CARD}`}>
      {repeat && (
        <p dir="auto" lang={repeat.lang} className="mb-2 whitespace-pre-wrap [overflow-wrap:anywhere]">
          <Isolated text={repeat.text} />
        </p>
      )}
      <p className="font-medium">{t.handedNote}</p>
    </motion.section>
  );
}
