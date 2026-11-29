// Ties each thing the agent understood back to the resident's own words. Pure functions over the polled case:
// every chip comes from case.facts, and nothing here invents a fact.
import type { Case, CaseEvent, FactKey, Message } from "@contracts/types";
import { residentFacts, type Strings } from "./strings";

export interface Understood {
  key: FactKey;
  label: string;                  // the plain-language sentence from strings.ts
  range: [number, number] | null; // where the quote sits in the message text; null = shown without a highlight
}

// Lower-cases and collapses whitespace, remembering where each kept character came from.
function normalise(text: string): { norm: string; at: number[] } {
  let norm = "";
  const at: number[] = [];
  let gap = true; // the last thing written was a space, or nothing yet
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (/\s/.test(ch)) {
      if (!gap) {
        norm += " ";
        at.push(i);
        gap = true;
      }
      continue;
    }
    const lower = ch.toLowerCase();
    for (let j = 0; j < lower.length; j++) {
      norm += lower[j];
      at.push(i);
    }
    gap = false;
  }
  return { norm, at };
}

// Quote marks and punctuation a model may add or drop at the ends of a quote.
const EDGES = /^[\s"'“”‘’«».,;:!?…،؛؟]+|[\s"'“”‘’«».,;:!?…،؛؟]+$/g;

// Where `quote` sits in `text`, ignoring case and runs of whitespace. Null if it isn't there.
export function locate(text: string, quote: string): [number, number] | null {
  const hay = normalise(text);
  for (const candidate of [quote, quote.replace(EDGES, "")]) {
    const needle = normalise(candidate).norm.trim();
    if (!needle) continue;
    const i = hay.norm.indexOf(needle);
    if (i >= 0) return [hay.at[i], hay.at[i + needle.length - 1] + 1];
  }
  return null;
}

// Which resident message (0 = their first) came just before each fact was last proposed, read from the event log.
// It settles ties such as two "Yes" answers to two different questions.
function proposedAfter(events: CaseEvent[]): Map<string, number> {
  const said = new Map<string, number>();
  let ordinal = -1;
  for (const e of events) {
    if (e.type === "resident_said") ordinal++;
    if (e.type !== "facts_proposed" || ordinal < 0 || !Array.isArray(e.data.facts)) continue;
    for (const f of e.data.facts as unknown[]) {
      const key = typeof f === "object" && f !== null ? (f as { key?: unknown }).key : null;
      if (typeof key === "string") said.set(key, ordinal);
    }
  }
  return said;
}

// The facts to show under each message, keyed by the message's index in case.messages.
// A fact goes under the resident message its quote came from: the one it was proposed after if the quote is in it,
// otherwise the first resident message that contains the quote. A quote found nowhere (or a fact with no quote)
// goes under the latest resident message, without a highlight.
export function understoodByMessage(c: Pick<Case, "messages" | "facts" | "events">, t: Strings): Map<number, Understood[]> {
  const byIndex = new Map<number, Understood[]>();
  const mine: { m: Message; i: number }[] = [];
  c.messages.forEach((m, i) => {
    if (m.from === "resident") mine.push({ m, i });
  });
  if (mine.length === 0) return byIndex;
  const said = proposedAfter(c.events);

  for (const fact of residentFacts(t, c.facts)) {
    let index = mine[mine.length - 1].i;
    let range: [number, number] | null = null;
    if (fact.quote) {
      const hinted = mine[said.get(fact.key) ?? -1];
      for (const { m, i } of hinted ? [hinted, ...mine] : mine) {
        const found = locate(m.text, fact.quote);
        if (found) {
          index = i;
          range = found;
          break;
        }
      }
    }
    const list = byIndex.get(index) ?? [];
    list.push({ key: fact.key, label: fact.label, range });
    byIndex.set(index, list);
  }
  return byIndex;
}

// The fact the agent is waiting on an answer for, or null. Read from the last question_asked event.
export function pendingQuestion(c: Pick<Case, "awaiting" | "events">): FactKey | null {
  if (c.awaiting !== "resident_answer") return null;
  for (let i = c.events.length - 1; i >= 0; i--) {
    if (c.events[i].type !== "question_asked") continue;
    const fact = c.events[i].data.fact;
    return typeof fact === "string" ? (fact as FactKey) : null;
  }
  return null;
}
