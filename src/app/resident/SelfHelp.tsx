"use client";

import { Fragment } from "react";
import type { ActionDraft, Case } from "@contracts/types";
import { Isolated } from "./Conversation";
import type { Copy } from "./copy";
import type { Strings } from "./strings";
import { LABEL, SMALL } from "./ui";

// Steps the resident can take themselves today. They come from case.skillResults (a skill that applies with
// an action of kind "self_help"); they are never drafts, never part of consent and never queued.
export function selfHelpSteps(c: Pick<Case, "skillResults">): ActionDraft[] {
  return Object.values(c.skillResults).flatMap((r) => (r.status === "applies" && r.action.kind === "self_help" ? [r.action] : []));
}

// "Free debt advice (do this yourself today)" is shown as "Free debt advice": the heading already says it.
export function stepTitle(title: string): string {
  return title.replace(/\s*\(do this yourself today\)\s*$/i, "");
}

// Web addresses and UK phone numbers inside the step text. One capture group, so matches sit at the odd indexes.
const LINKS =
  /((?:https?:\/\/|www\.)[^\s<>()"]+|\b[a-z0-9-]+(?:\.[a-z0-9-]+)*\.(?:gov\.uk|org\.uk|co\.uk|com|org|uk)(?:\/[^\s<>()"]*)?|(?:\+44\s?\d{2,4}|\b0\d{2,4})[\s-]?\d{3,4}[\s-]?\d{3,4}\b)/g;
const LINK_STYLE = "font-medium text-(--r-accent) underline underline-offset-4";

// The step text as the server wrote it, with web addresses opened in a new tab and phone numbers made
// tappable. Addresses, numbers and amounts keep their own direction inside right-to-left text.
export function Linked({ text }: { text: string }) {
  const parts = text.split(LINKS);
  return (
    <>
      {parts.map((part, i) => {
        if (i % 2 === 0) return <Isolated key={i} text={part} />;
        if (/^[+0][\d\s-]+$/.test(part)) {
          const digits = part.replace(/[^\d+]/g, "");
          return (
            <a key={i} href={`tel:${digits.startsWith("0") ? `+44${digits.slice(1)}` : digits}`} className={LINK_STYLE}>
              <bdi>{part}</bdi>
            </a>
          );
        }
        const address = part.replace(/[.,;:!?]+$/, ""); // a full stop after an address is the sentence's, not the link's
        return (
          <Fragment key={i}>
            <a href={/^https?:\/\//.test(address) ? address : `https://${address}`} target="_blank" rel="noreferrer" className={LINK_STYLE}>
              <bdi>{address}</bdi>
            </a>
            {part.slice(address.length)}
          </Fragment>
        );
      })}
    </>
  );
}

function SourceLink({ step, t, x }: { step: ActionDraft; t: Strings; x: Copy }) {
  if (typeof step.sourceUrl !== "string") return null;
  return (
    <a href={step.sourceUrl} target="_blank" rel="noreferrer" className={`inline-block py-2 text-(--r-accent) underline underline-offset-4 ${LABEL}`}>
      {x.officialSource} <span aria-hidden="true">{t.arrow}</span>
    </a>
  );
}

// "Do this yourself today": one card per step, with the step's own words and the official page it was read from.
// These are suggestions the person may follow. Nothing here is sent to the council.
export function SelfHelpSection({ steps, t, x, note }: { steps: ActionDraft[]; t: Strings; x: Copy; note: string }) {
  if (steps.length === 0) return null;
  return (
    <section>
      <h2 className="font-medium">{x.diyTitle}</h2>
      <p className={`mt-1 text-muted ${SMALL}`}>{note}</p>
      {x.inEnglish && <p className={`mt-1 text-muted ${LABEL}`}>{x.inEnglish}</p>}
      <ul className="mt-3 space-y-3">
        {steps.map((step) => (
          <li key={step.id} className="rounded-2xl border border-(--hairline) bg-paper px-4 pb-1 pt-3">
            {/* The step is written in English by the skill, addressed to the resident. */}
            <h3 dir="ltr" lang="en" className="text-start font-medium">
              <Isolated text={stepTitle(step.title)} />
            </h3>
            <p dir="ltr" lang="en" className={`mt-1 whitespace-pre-wrap text-start text-muted [overflow-wrap:anywhere] ${SMALL}`}>
              <Linked text={step.body} />
            </p>
            <SourceLink step={step} t={t} x={x} />
          </li>
        ))}
      </ul>
    </section>
  );
}

// On the review sheet: the same steps as a plain list, with no tick boxes, because they are not sent anywhere.
export function SelfHelpList({ steps, t, x }: { steps: ActionDraft[]; t: Strings; x: Copy }) {
  if (steps.length === 0) return null;
  return (
    <section>
      <h2 className="font-medium">{x.alsoYourself}</h2>
      <p className={`mt-1 text-muted ${SMALL}`}>{x.notSent}</p>
      <ul className="mt-3 divide-y divide-(--hairline) rounded-3xl border border-(--hairline) bg-paper">
        {steps.map((step) => (
          <li key={step.id} className="flex flex-wrap items-center justify-between gap-x-3 px-4 py-2">
            <span dir="ltr" lang="en" className={`text-start font-medium ${SMALL}`}>
              <Isolated text={stepTitle(step.title)} />
            </span>
            <SourceLink step={step} t={t} x={x} />
          </li>
        ))}
      </ul>
    </section>
  );
}
