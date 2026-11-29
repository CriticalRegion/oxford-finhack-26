"use client";

import { useEffect, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import type { FactKey, Lang, Message } from "@contracts/types";
import type { Strings } from "./strings";
import type { Understood } from "./understood";
import { DURATION, EASE, LABEL, RISE, SMALL, STAGGER } from "./ui";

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

// The message text, with the quoted words inverted (paper on ink) while their fact chip is selected.
function Marked({ text, range }: { text: string; range: [number, number] | null }) {
  if (!range) return <Isolated text={text} />;
  const [from, to] = range;
  return (
    <>
      <Isolated text={text.slice(0, from)} />
      <mark className="rounded-chip bg-ink box-decoration-clone text-paper-warm">
        <Isolated text={text.slice(from, to)} />
      </mark>
      <Isolated text={text.slice(to)} />
    </>
  );
}

function Tick() {
  return (
    <svg viewBox="0 0 16 16" aria-hidden="true" className="size-4 shrink-0" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M3.5 8.5l3 3 6-6.5" />
    </svg>
  );
}

const CHIP = `inline-flex items-center gap-1 rounded-chip border border-ink px-2 py-2 text-start ${LABEL}`;

interface ChipsProps {
  items: Understood[];
  activeKey: FactKey | null;
  onToggle: (key: FactKey) => void;
  title: string;
}

// "What I understood", hanging from the corner of the resident's own bubble by one ink line.
// The chips land one after another. Tapping one inverts the words it came from in the bubble above.
function Chips({ items, activeKey, onToggle, title }: ChipsProps) {
  return (
    <div className="flex max-w-[92%] flex-col items-end border-e border-ink pe-3 pt-2">
      <p className={`text-muted ${LABEL}`}>{title}</p>
      <ul className="mt-1 flex flex-wrap justify-end gap-2">
        {items.map((item, i) => (
          <motion.li key={item.key} {...RISE} transition={{ delay: i * STAGGER, duration: DURATION, ease: EASE }}>
            {item.range ? (
              <button
                type="button"
                aria-pressed={activeKey === item.key}
                onClick={() => onToggle(item.key)}
                className={`${CHIP} ${activeKey === item.key ? "bg-ink text-paper-warm" : "bg-paper-warm text-ink"}`}
              >
                <Tick />
                <span>{item.label}</span>
              </button>
            ) : (
              <span className={`${CHIP} bg-paper-warm text-ink`}>
                <Tick />
                <span>{item.label}</span>
              </span>
            )}
          </motion.li>
        ))}
      </ul>
    </div>
  );
}

interface ResidentProps {
  text: string;
  lang: Lang;
  who: string;
  note?: string; // "Sending", under words the server has not stored yet
  chips?: ChipsProps;
}

// The resident's words: an ink-edged box at the far side, in whatever language they wrote.
function ResidentBubble({ text, lang, who, note, chips }: ResidentProps) {
  const selected = chips?.items.find((item) => item.key === chips.activeKey);
  return (
    <motion.li {...RISE} className="flex flex-col items-end">
      <div className={`max-w-[88%] rounded-panel rounded-ee-none border border-ink bg-paper px-4 py-3 ${note ? "text-muted" : ""}`}>
        <span className="sr-only">{who}: </span>
        <p dir="auto" lang={lang} className="whitespace-pre-wrap [overflow-wrap:anywhere]">
          <Marked text={text} range={selected?.range ?? null} />
        </p>
      </div>
      {note && <p className={`mt-1 text-muted ${LABEL}`}>{note}</p>}
      {chips && chips.items.length > 0 && <Chips {...chips} />}
    </motion.li>
  );
}

// The assistant speaks as plain text on the page, at the near side.
function AssistantText({ text, lang, who }: { text: string; lang: Lang; who: string }) {
  return (
    <motion.li {...RISE} className="flex flex-col items-start">
      <div className="max-w-[88%]">
        <span className="sr-only">{who}: </span>
        <p dir="auto" lang={lang} className="whitespace-pre-wrap [overflow-wrap:anywhere]">
          <Isolated text={text} />
        </p>
      </div>
    </motion.li>
  );
}

// "Working on it" with three dots that fill one at a time, only while a turn is really running.
// Amber is the "agent working" status colour; the words carry the meaning. With reduced motion the dots stay filled.
export function Working({ t }: { t: Strings }) {
  const still = useReducedMotion();
  const [filled, setFilled] = useState(1);
  useEffect(() => {
    if (still) return;
    const timer = setInterval(() => setFilled((n) => (n % 3) + 1), 450);
    return () => clearInterval(timer);
  }, [still]);
  return (
    <p role="status" className="flex items-center gap-3">
      <span>{t.working}</span>
      <span aria-hidden="true" className="flex gap-2">
        {[1, 2, 3].map((n) => (
          <span key={n} className={`size-2 rounded-full border border-signal-amber ${still || n <= filled ? "bg-signal-amber" : ""}`} />
        ))}
      </span>
    </p>
  );
}

interface Props {
  messages: Message[];
  t: Strings;
  opening: string;
  understood?: Map<number, Understood[]>;              // facts per message index; leave out for a plain transcript
  pending?: { text: string; lang: Lang } | null;       // sent, but not yet in the case the server returned
  working?: boolean;
}

// The conversation. The opening assistant message always comes first, so an empty case already reads as one.
// Messages that were there when the page loaded appear at once; new ones rise and fade in.
export function Conversation({ messages, t, opening, understood, pending = null, working = false }: Props) {
  const [active, setActive] = useState<{ index: number; key: FactKey } | null>(null);

  return (
    <ol className="flex flex-col gap-4">
      <li className="flex flex-col items-start">
        <p className="max-w-[88%]">
          <span className="sr-only">{t.assistant}: </span>
          {opening}
        </p>
        <p className={`mt-1 max-w-[88%] text-muted ${SMALL}`}>{t.safeLine}</p>
      </li>

      <AnimatePresence initial={false}>
        {messages.map((m, i) =>
          m.from === "resident" ? (
            <ResidentBubble
              key={`m-${i}`}
              text={m.text}
              lang={m.lang}
              who={t.you}
              chips={
                understood && {
                  items: understood.get(i) ?? [],
                  activeKey: active?.index === i ? active.key : null,
                  onToggle: (key) => setActive(active?.index === i && active.key === key ? null : { index: i, key }),
                  title: t.understoodTitle,
                }
              }
            />
          ) : (
            <AssistantText key={`m-${i}`} text={m.text} lang={m.lang} who={t.assistant} />
          ),
        )}
        {/* Same key as the stored message that replaces it, so the bubble stays put instead of landing twice. */}
        {pending && <ResidentBubble key={`m-${messages.length}`} text={pending.text} lang={pending.lang} who={t.you} note={t.sending} />}
        {working && (
          <motion.li key="working" {...RISE} className="flex justify-start">
            <Working t={t} />
          </motion.li>
        )}
      </AnimatePresence>
    </ol>
  );
}
