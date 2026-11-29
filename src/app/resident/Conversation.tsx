"use client";

import { useEffect, useState, type ReactNode } from "react";
import type { Lang, Message } from "@contracts/types";
import type { Strings } from "./strings";
import { LABEL, SMALL } from "./ui";

export function lastAgentMessage(messages: Message[]): Message | null {
  for (let i = messages.length - 1; i >= 0; i--) {
    if (messages[i].from === "agent") return messages[i];
  }
  return null;
}

// Amounts and percentages keep their own direction inside right-to-left text.
const AMOUNTS = /(£\s?\d+(?:[.,]\d+)*|\d+(?:[.,]\d+)*\s?%)/g;

export function Isolated({ text }: { text: string }) {
  const parts = text.split(AMOUNTS); // with one capture group, matches sit at the odd indexes
  return <>{parts.map((part, i) => (i % 2 === 1 ? <bdi key={i}>{part}</bdi> : part))}</>;
}

interface BubbleProps {
  mine: boolean;
  who: string;
  text: string;
  lang: Lang;
  note?: string; // e.g. "Sending" under a message the server has not stored yet
}

// The agent speaks as plain text on the page; the resident's words sit in a hairline box at the far side.
function Bubble({ mine, who, text, lang, note }: BubbleProps) {
  const box = mine ? "max-w-[85%] rounded-panel border border-(--hairline) bg-paper px-4 py-3" : "max-w-[92%]";
  return (
    <li className={`flex flex-col ${mine ? "items-end" : "items-start"}`}>
      <div className={`${box} ${note ? "text-muted" : ""}`}>
        <span className="sr-only">{who}: </span>
        {/* The original words, in whatever language they were written. */}
        <p dir="auto" lang={lang} className="whitespace-pre-wrap [overflow-wrap:anywhere]">
          <Isolated text={text} />
        </p>
      </div>
      {note && <p className={`mt-1 text-muted ${LABEL}`}>{note}</p>}
    </li>
  );
}

// "Working on it" with three dots that fill one at a time. The only looped motion on the page, and only
// while a turn is really running. Amber is the "agent working" status colour; the words carry the meaning.
export function Working({ t }: { t: Strings }) {
  const [filled, setFilled] = useState(1);
  useEffect(() => {
    const timer = setInterval(() => setFilled((n) => (n % 3) + 1), 450);
    return () => clearInterval(timer);
  }, []);
  return (
    <p role="status" className="flex items-center gap-3">
      <span>{t.working}</span>
      <span aria-hidden="true" className="flex gap-2">
        {[1, 2, 3].map((n) => (
          <span key={n} className={`size-2 rounded-full border border-signal-amber ${n <= filled ? "bg-signal-amber" : ""}`} />
        ))}
      </span>
    </p>
  );
}

interface ListProps {
  messages: Message[];
  t: Strings;
  opening: string;
  children?: ReactNode;
}

// The opening agent message always comes first, so an empty case already reads as a conversation.
export function MessageList({ messages, t, opening, children }: ListProps) {
  return (
    <ol className="flex flex-col gap-4">
      <li className="flex flex-col items-start">
        <p className="max-w-[92%]">
          <span className="sr-only">{t.assistant}: </span>
          {opening}
        </p>
        <p className={`mt-1 max-w-[92%] text-muted ${SMALL}`}>{t.safeLine}</p>
      </li>
      {messages.map((m, i) => (
        <Bubble
          key={`${m.seq}-${i}`}
          mine={m.from === "resident"}
          who={m.from === "resident" ? t.you : t.assistant}
          text={m.text}
          lang={m.lang}
        />
      ))}
      {children}
    </ol>
  );
}

interface Props extends ListProps {
  pending: { text: string; lang: Lang } | null; // sent, but not yet in the case the server returned
  working: boolean;
}

export function Conversation({ messages, t, opening, pending, working }: Props) {
  return (
    <MessageList messages={messages} t={t} opening={opening}>
      {pending && <Bubble mine who={t.you} text={pending.text} lang={pending.lang} note={t.sending} />}
      {working && (
        <li className="flex justify-start">
          <Working t={t} />
        </li>
      )}
    </MessageList>
  );
}
