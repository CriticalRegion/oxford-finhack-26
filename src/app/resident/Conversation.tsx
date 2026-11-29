"use client";

import { useState, type ReactNode } from "react";
import { AnimatePresence, motion } from "motion/react";
import type { FactKey, Lang, Message } from "@contracts/types";
import { ListenButton } from "@/components/voice";
import { AssistantMark } from "./AssistantMark";
import { CheckLink } from "./CheckLink";
import type { Copy } from "./copy";
import type { Strings } from "./strings";
import type { Understood } from "./understood";
import { CARD, DISPLAY, LABEL, PILL, POP, SMALL, SPRING, STAGGER, type Phase } from "./ui";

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

// The message text, with the quoted words lit while their fact chip is selected.
function Marked({ text, range }: { text: string; range: [number, number] | null }) {
  if (!range) return <Isolated text={text} />;
  const [from, to] = range;
  return (
    <>
      <Isolated text={text.slice(0, from)} />
      <mark className="rounded bg-(--r-accent-dark) box-decoration-clone text-ink">
        <Isolated text={text.slice(from, to)} />
      </mark>
      <Isolated text={text.slice(to)} />
    </>
  );
}

// A tick that draws itself in the accent colour.
function DrawnTick({ delay }: { delay: number }) {
  return (
    <svg viewBox="0 0 16 16" aria-hidden="true" className="size-4 shrink-0" fill="none" stroke="var(--r-accent)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <motion.path d="M3.5 8.5l3 3 6-6.5" initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 0.35, delay: delay + 0.15 }} />
    </svg>
  );
}

interface ChipsProps {
  items: Understood[];
  activeKey: FactKey | null;
  onToggle: (key: FactKey) => void;
  title: string;
}

// "What I understood": chips that slide out from under the resident's own bubble, one after another.
// Tapping one lights the words it came from in the bubble above. Every chip is a fact from the case.
function Chips({ items, activeKey, onToggle, title }: ChipsProps) {
  return (
    <div className="flex max-w-[94%] flex-col items-end pt-2">
      <p className={`pe-1 text-muted ${LABEL}`}>{title}</p>
      <ul className="mt-1 flex flex-wrap justify-end gap-2">
        {items.map((item, i) => {
          const active = activeKey === item.key;
          const look = `inline-flex items-center gap-1 rounded-full border px-3 py-2 text-start ${LABEL} ${
            active ? "border-(--r-accent) bg-(--r-accent-soft) text-(--r-accent)" : "border-(--hairline) bg-white text-ink"
          }`;
          return (
            <motion.li
              key={item.key}
              initial={{ opacity: 0, y: -12, scale: 0.9 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              transition={{ ...SPRING, delay: i * STAGGER }}
            >
              {item.range ? (
                <button type="button" aria-pressed={active} onClick={() => onToggle(item.key)} className={look}>
                  <DrawnTick delay={i * STAGGER} />
                  <span>{item.label}</span>
                </button>
              ) : (
                <span className={look}>
                  <DrawnTick delay={i * STAGGER} />
                  <span>{item.label}</span>
                </span>
              )}
            </motion.li>
          );
        })}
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

// The resident's words: solid ink, paper text, at the far side.
function ResidentBubble({ text, lang, who, note, chips }: ResidentProps) {
  const selected = chips?.items.find((item) => item.key === chips.activeKey);
  return (
    <motion.li {...POP} className="flex flex-col items-end">
      <div className={`max-w-[85%] rounded-3xl rounded-ee-md bg-ink px-4 py-3 text-paper-warm ${note ? "opacity-70" : ""}`}>
        <span className="sr-only">{who}: </span>
        <p dir="auto" lang={lang} className="whitespace-pre-wrap [overflow-wrap:anywhere]">
          <Marked text={text} range={selected?.range ?? null} />
        </p>
      </div>
      {note && <p className={`mt-1 pe-1 text-muted ${LABEL}`}>{note}</p>}
      {chips && chips.items.length > 0 && <Chips {...chips} />}
    </motion.li>
  );
}

const ASSISTANT_CARD = `max-w-[88%] rounded-3xl rounded-es-md px-4 py-3 ${CARD}`;

// The assistant's words: a white card with a hairline and a soft shadow, at the near side.
function AssistantBubble({ children, who, lang, still }: { children: ReactNode; who: string; lang?: Lang; still?: boolean }) {
  const inner = (
    <div className={ASSISTANT_CARD}>
      <span className="sr-only">{who}: </span>
      <p dir={lang ? "auto" : undefined} lang={lang} className="whitespace-pre-wrap [overflow-wrap:anywhere]">
        {children}
      </p>
    </div>
  );
  if (still) return <li className="flex flex-col items-start">{inner}</li>;
  return (
    <motion.li {...POP} className="flex flex-col items-start">
      {inner}
    </motion.li>
  );
}

function ShieldIcon() {
  return <path d="M10 2.5l6 2.2v4.6c0 3.6-2.4 6.6-6 8.2-3.6-1.600-6-4.600-6-8.200V4.700l6-2.200zM7.500 10l1.800 1.800 3.400-3.600" />;
}
function ChooseIcon() {
  return <path d="M4 5.500h7M4 10h4M4 14.500h7M14 4l1.300 1.300L17.500 3M14 13l1.300 1.300 2.200-2.300M11.500 10h5" />;
}
function PersonIcon() {
  return <path d="M10 10a3.250 3.250 0 100-6.500A3.250 3.250 0 0010 10zM3.500 17c.600-3 3.200-4.500 6.500-4.500s5.900 1.500 6.500 4.500" />;
}

// The opening screen, before the first message: what this is, three plain reassurances, and four ways to start.
function Welcome({ x, sub, disabled, onStart }: { x: Copy; sub: string; disabled: boolean; onStart: (text: string) => void }) {
  const item = { hidden: { opacity: 0, y: 16 }, show: { opacity: 1, y: 0, transition: SPRING } };
  const icons = [<ShieldIcon key="a" />, <ChooseIcon key="b" />, <PersonIcon key="c" />];
  return (
    <motion.div initial="hidden" animate="show" variants={{ show: { transition: { staggerChildren: STAGGER } } }} className="flex flex-col gap-5">
      <motion.div variants={item}>
        <h1 className={DISPLAY}>{x.headline}</h1>
        <p className="mt-3 text-muted">{sub}</p>
      </motion.div>

      <motion.ul variants={item} className={`divide-y divide-(--hairline) rounded-3xl ${CARD}`}>
        {x.reassure.map((line, i) => (
          <li key={line} className="flex items-center gap-3 px-4 py-2">
            <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-(--r-accent-soft) text-(--r-accent)">
              <svg viewBox="0 0 20 20" aria-hidden="true" className="size-5" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
                {icons[i]}
              </svg>
            </span>
            <span className={SMALL}>{line}</span>
          </li>
        ))}
      </motion.ul>

      <motion.div variants={item}>
        <p className={`text-muted ${LABEL}`}>{x.startersTitle}</p>
        <div className="mt-3 flex flex-wrap gap-2">
          {x.starters.map((starter) => (
            <motion.button key={starter} type="button" disabled={disabled} whileTap={{ scale: 0.95 }} onClick={() => onStart(starter)} className={PILL}>
              {starter}
            </motion.button>
          ))}
        </div>
        <CheckLink label={x.checkLink} className="mt-3" />
      </motion.div>
    </motion.div>
  );
}

interface Props {
  messages: Message[];
  t: Strings;
  x: Copy;
  opening: string;
  understood?: Map<number, Understood[]>;          // facts per message index; leave out for a plain transcript
  pending?: { text: string; lang: Lang } | null;   // sent, but not yet in the case the server returned
  phase?: Phase;                                   // what the assistant is doing while a turn runs
  onStart?: (text: string) => void;                // given on the live conversation: shows the opening screen when empty
  caseId?: string;                                 // given on the live conversation: adds a Listen control to each stored reply
}

// The conversation. Before the first message it is the opening screen. After that the assistant's opening
// line comes first, messages that were there at load appear at once, and new ones spring in.
export function Conversation({ messages, t, x, opening, understood, pending = null, phase = "ready", onStart, caseId }: Props) {
  const [active, setActive] = useState<{ index: number; key: FactKey } | null>(null);

  if (onStart && messages.length === 0 && !pending) {
    return <Welcome x={x} sub={opening} disabled={phase !== "ready"} onStart={onStart} />;
  }

  return (
    <ol className="flex flex-col gap-4">
      <AssistantBubble who={x.assistantName} still>
        {opening}
      </AssistantBubble>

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
            <div key={`m-${i}`}>
              <AssistantBubble who={x.assistantName} lang={m.lang}>
                <Isolated text={m.text} />
              </AssistantBubble>
              {/* Plays the stored reply in a natural voice. Renders nothing unless the server has a voice key. */}
              {caseId && <div className="mt-1"><ListenButton caseId={caseId} seq={m.seq} lang={m.lang} at={m.at} /></div>}
            </div>
          ),
        )}
        {/* Same key as the stored message that replaces it, so the bubble stays put instead of landing twice. */}
        {pending && <ResidentBubble key={`m-${messages.length}`} text={pending.text} lang={pending.lang} who={t.you} note={t.sending} />}
        {phase !== "ready" && (
          <motion.li key="working" {...POP} role="status" className="flex justify-start">
            <div className={`flex items-center gap-3 ${ASSISTANT_CARD}`}>
              <AssistantMark working size={28} />
              <AnimatePresence mode="wait" initial={false}>
                <motion.span key={phase} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }} transition={{ duration: 0.18 }} className={SMALL}>
                  {phase === "checking" ? x.checking : x.reading}
                </motion.span>
              </AnimatePresence>
            </div>
          </motion.li>
        )}
      </AnimatePresence>
    </ol>
  );
}
