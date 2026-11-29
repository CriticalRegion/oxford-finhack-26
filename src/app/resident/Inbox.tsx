"use client";

import { useCallback, useEffect, useId, useRef, useState, useSyncExternalStore } from "react";
import { motion } from "motion/react";
import type { Case, CouncilMessage, Lang } from "@contracts/types";
import type { Copy } from "./copy";
import { COUNCIL_NAME, type Strings } from "./strings";
import { BUTTON_ACCENT, CARD, HEADING, LABEL, SMALL, SOFT_SHADOW, SPRING, SPRING_SOFT, STAGGER } from "./ui";
import { postJson } from "./useCase";

// The council inbox on the phone: messages Demo Council sent to this case, and the suspicious messages
// this resident reported. Everything shown is read from the case's event list; nothing is made up here.
export interface InboxMessage {
  seq: number;
  at: string;
  kind: CouncilMessage["kind"];
  text: string;                               // stored in English
  sentBy: CouncilMessage["sentBy"] | null;    // null when the event does not say
}
export interface ScamReport {
  seq: number;
  at: string;
  text: string;
}

// Council messages for this case, newest first.
export function councilMessages(c: Case): InboxMessage[] {
  const out: InboxMessage[] = [];
  for (const event of c.events) {
    if (event.type !== "council_message") continue;
    const { kind, text, sentBy } = event.data;
    if (typeof text !== "string" || !text.trim()) continue;
    out.push({
      seq: event.seq,
      at: event.at,
      kind: kind === "reminder" || kind === "scam_warning" ? kind : "note",
      text: text.trim(),
      sentBy: sentBy === "caseworker" || sentBy === "schedule" ? sentBy : null,
    });
  }
  return out.sort((a, b) => b.seq - a.seq);
}

// What this resident reported as suspicious, newest first.
export function scamReports(c: Case): ScamReport[] {
  const out: ScamReport[] = [];
  for (const event of c.events) {
    if (event.type !== "scam_reported") continue;
    const { text } = event.data;
    if (typeof text === "string" && text.trim()) out.push({ seq: event.seq, at: event.at, text: text.trim() });
  }
  return out.sort((a, b) => b.seq - a.seq);
}

// The seq of the newest council message this browser has shown, kept in sessionStorage per case.
const listeners = new Set<() => void>();
const memory = new Map<string, number>(); // holds the value when storage is blocked

function subscribe(onChange: () => void) {
  listeners.add(onChange);
  return () => {
    listeners.delete(onChange);
  };
}

function readSeen(key: string): number {
  try {
    const stored = window.sessionStorage.getItem(key);
    const seq = stored === null ? NaN : Number(stored);
    if (Number.isFinite(seq)) return seq;
  } catch {
    // storage is blocked: fall through to the copy in memory
  }
  return memory.get(key) ?? 0;
}

export function useSeenSeq(caseId: string): [number, (seq: number) => void] {
  const key = `frontline:resident-inbox-seen:${caseId}`;
  const seen = useSyncExternalStore(subscribe, () => readSeen(key), () => 0);
  const mark = useCallback(
    (seq: number) => {
      memory.set(key, seq);
      try {
        window.sessionStorage.setItem(key, String(seq));
      } catch {
        // storage is blocked: `memory` carries it until the page is closed
      }
      listeners.forEach((notify) => notify());
    },
    [key],
  );
  return [seen, mark];
}

// Day and time, with Western digits in every language.
function formatWhen(at: string, lang: Lang): string {
  const date = new Date(at);
  if (Number.isNaN(date.getTime())) return "";
  return new Intl.DateTimeFormat(lang === "en" ? "en-GB" : lang, {
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
    numberingSystem: "latn",
  }).format(date);
}

const ICON = { fill: "none", stroke: "currentColor", strokeWidth: 1.5, strokeLinecap: "round", strokeLinejoin: "round" } as const;

export function EnvelopeIcon({ className = "size-5" }: { className?: string }) {
  return (
    <svg viewBox="0 0 20 20" aria-hidden="true" className={`shrink-0 ${className}`} {...ICON}>
      <rect x="2.75" y="4.75" width="14.5" height="10.5" rx="2" />
      <path d="M3.5 6.5l6.5 4.75 6.5-4.75" />
    </svg>
  );
}

function WarningIcon({ className = "size-5" }: { className?: string }) {
  return (
    <svg viewBox="0 0 20 20" aria-hidden="true" className={`shrink-0 ${className}`} {...ICON}>
      <path d="M10 3.25l7.25 12.5H2.75L10 3.25zM10 8.25v3.5M10 13.75v.01" />
    </svg>
  );
}

function KindIcon({ kind, className }: { kind: InboxMessage["kind"]; className?: string }) {
  return kind === "scam_warning" ? <WarningIcon className={className} /> : <EnvelopeIcon className={className} />;
}

// The newest unread council message, above the conversation. Tapping it opens the inbox.
export function InboxBanner({ message, x, onOpen }: { message: InboxMessage; x: Copy; onOpen: () => void }) {
  const scam = message.kind === "scam_warning";
  const firstLine = message.text.split(/\r?\n/)[0];
  return (
    <motion.div
      initial={{ opacity: 0, y: -20 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -20 }}
      transition={SPRING}
      className="shrink-0 px-4 pt-3"
    >
      <button type="button" onClick={onOpen} className={`flex min-h-14 w-full items-center gap-3 rounded-2xl px-3 py-2 text-start ${CARD}`}>
        <span
          className={`flex size-9 shrink-0 items-center justify-center rounded-full ${
            scam ? "bg-signal-red/10 text-signal-red" : "bg-(--r-accent-soft) text-(--r-accent)"
          }`}
        >
          <KindIcon kind={message.kind} />
        </span>
        <span className="min-w-0 flex-1">
          <span className={`block font-medium ${LABEL} ${scam ? "text-signal-red" : "text-ink"}`}>{x.inboxKinds[message.kind]}</span>
          <span dir="ltr" lang="en" className={`block truncate text-start text-muted ${SMALL}`}>
            {firstLine}
          </span>
        </span>
        <span className={`shrink-0 font-medium text-(--r-accent) ${SMALL}`}>{x.inboxOpen}</span>
      </button>
    </motion.div>
  );
}

interface SheetProps {
  caseId: string;
  lang: Lang;
  messages: InboxMessage[];
  reports: ScamReport[];
  t: Strings;
  x: Copy;
  onClose: () => void;
  onReported: () => Promise<unknown>;   // fetches the case again, so the new report shows at once
}

// The inbox, a bottom sheet over the dimmed page (the same sheet as the review screen): what the council
// sent, newest first, then a place to report a message the person is not sure about.
export function InboxSheet({ caseId, lang, messages, reports, t, x, onClose, onReported }: SheetProps) {
  const titleId = useId();
  const fieldId = useId();
  const title = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    title.current?.focus({ preventScroll: true });
  }, []);
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  const [text, setText] = useState("");
  const [sending, setSending] = useState(false);
  const [outcome, setOutcome] = useState<{ ok: true } | { ok: false; detail: string | null } | null>(null);

  async function report() {
    const body = text.trim();
    if (!body || sending) return;
    setSending(true);
    setOutcome(null);
    const result = await postJson<unknown>(`/api/cases/${encodeURIComponent(caseId)}/scam-report`, { text: body });
    if (result.ok) {
      setText(""); // the box is cleared only once the report is stored
      setOutcome({ ok: true });
      await onReported();
    } else {
      setOutcome({ ok: false, detail: result.error });
    }
    setSending(false);
  }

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

      <div className="min-h-0 flex-1 space-y-6 overflow-y-auto overflow-x-hidden px-4 pb-[max(1.5rem,env(safe-area-inset-bottom))] pt-3">
        <div className="flex items-start justify-between gap-3">
          <h1 id={titleId} ref={title} tabIndex={-1} className={`pt-2 outline-none ${HEADING}`}>
            {x.inboxTitle}
          </h1>
          <button
            type="button"
            onClick={onClose}
            aria-label={x.inboxClose}
            className="flex size-11 shrink-0 items-center justify-center rounded-full border border-(--hairline) bg-white"
          >
            <svg viewBox="0 0 20 20" aria-hidden="true" className="size-5" {...ICON}>
              <path d="M5.5 5.5l9 9M14.5 5.5l-9 9" />
            </svg>
          </button>
        </div>

        <section>
          {messages.length === 0 ? (
            <p className={`rounded-3xl px-4 py-5 text-center text-muted ${CARD}`}>{x.inboxEmpty}</p>
          ) : (
            <ul className="space-y-3">
              {messages.map((m, i) => {
                const scam = m.kind === "scam_warning";
                return (
                  <motion.li
                    key={m.seq}
                    initial={{ opacity: 0, y: 16 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ ...SPRING, delay: 0.1 + Math.min(i, 5) * STAGGER }}
                    className={`rounded-3xl px-4 py-3 ${CARD}`}
                  >
                    <div className="flex items-center gap-2">
                      <p className={`flex min-w-0 items-center gap-2 font-medium ${SMALL} ${scam ? "text-signal-red" : "text-ink"}`}>
                        <KindIcon kind={m.kind} />
                        <span>{x.inboxKinds[m.kind]}</span>
                      </p>
                      <time dateTime={m.at} className={`ms-auto shrink-0 text-muted ${LABEL}`}>
                        <bdi>{formatWhen(m.at, lang)}</bdi>
                      </time>
                    </div>
                    {/* The council's words are stored in English and shown as they were sent. */}
                    <p dir="ltr" lang="en" className="mt-2 whitespace-pre-wrap text-start [overflow-wrap:anywhere]">
                      {m.text}
                    </p>
                    <p className={`mt-2 text-muted ${LABEL}`}>
                      <bdi>{COUNCIL_NAME}</bdi>
                      {m.sentBy && <> {"\u00b7"} {x.inboxSentBy[m.sentBy]}</>}
                      {x.inEnglish && <> {"\u00b7"} {x.inEnglish}</>}
                    </p>
                  </motion.li>
                );
              })}
            </ul>
          )}
          <p className={`mt-4 flex items-start gap-2 px-1 text-muted ${SMALL}`}>
            <svg viewBox="0 0 20 20" aria-hidden="true" className="mt-0.5 size-5 shrink-0 text-(--r-accent)" {...ICON}>
              <path d="M10 2.5l6 2.2v4.6c0 3.6-2.4 6.6-6 8.2-3.6-1.6-6-4.6-6-8.2V4.7l6-2.2zM7.5 10l1.8 1.8 3.4-3.6" />
            </svg>
            <span>{x.inboxNeverAsks}</span>
          </p>
        </section>

        <section className="border-t border-(--hairline) pt-6">
          <h2 className="font-medium">{x.reportTitle}</h2>
          <label htmlFor={fieldId} className={`mt-1 block text-muted ${SMALL}`}>
            {x.reportLabel}
          </label>
          <div className={`mt-3 rounded-3xl border border-(--hairline) bg-white p-1 focus-within:border-(--r-accent) ${SOFT_SHADOW}`}>
            <textarea
              id={fieldId}
              dir={text ? "auto" : undefined}
              rows={3}
              maxLength={500} // the most the report route accepts
              value={text}
              onChange={(event) => setText(event.target.value)}
              style={{ outline: "none" }} // the field's border turns accent instead, as in the message bar
              className="block w-full resize-none bg-transparent px-3 py-2 text-ink [overflow-wrap:anywhere]"
            />
          </div>
          <button type="button" onClick={report} disabled={sending || text.trim() === ""} className={`mt-3 w-full ${BUTTON_ACCENT}`}>
            {sending ? t.sending : x.reportButton}
          </button>

          {outcome?.ok && (
            <motion.p
              role="status"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={SPRING}
              className={`mt-3 flex items-baseline gap-2 px-1 ${SMALL}`}
            >
              <span aria-hidden="true" className="size-2 shrink-0 rounded-full bg-signal-green" />
              <span>{x.reportDone}</span>
            </motion.p>
          )}
          {outcome && !outcome.ok && (
            <div role="alert" className={`mt-3 px-1 ${SMALL}`}>
              <p className="flex items-baseline gap-2">
                <span aria-hidden="true" className="size-2 shrink-0 rounded-full bg-signal-red" />
                <span>{x.reportFailed}</span>
              </p>
              {outcome.detail && (
                <p dir="auto" className="ps-4 text-muted [overflow-wrap:anywhere]">
                  {outcome.detail}
                </p>
              )}
            </div>
          )}

          {reports.length > 0 && (
            <div className="mt-6">
              <h3 className={`font-medium ${SMALL}`}>{x.reportedTitle}</h3>
              <ul className={`mt-2 divide-y divide-(--hairline) rounded-3xl ${CARD}`}>
                {reports.map((r) => (
                  <li key={r.seq} className="px-4 py-3">
                    <time dateTime={r.at} className={`block text-muted ${LABEL}`}>
                      <bdi>{formatWhen(r.at, lang)}</bdi>
                    </time>
                    <p dir="auto" className={`mt-1 whitespace-pre-wrap text-start [overflow-wrap:anywhere] ${SMALL}`}>
                      {r.text}
                    </p>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </section>
      </div>
    </motion.section>
  );
}
