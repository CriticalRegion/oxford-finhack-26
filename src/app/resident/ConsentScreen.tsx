import type { ReactNode } from "react";
import type { ActionDraft, Case } from "@contracts/types";
import { Isolated, MessageList, lastAgentMessage } from "./Conversation";
import { residentFacts, type Strings } from "./strings";
import { BUTTON_INK, BUTTON_PAPER, HEADING, LABEL, SMALL } from "./ui";

// One thing that would be sent: its title, what it says, and where the rule comes from.
function DraftItem({ draft, t }: { draft: ActionDraft; t: Strings }) {
  return (
    <li className="pt-3">
      {/* Title and body are in English: this is exactly what the council would receive. */}
      <h3 dir="ltr" lang="en" className="text-start font-medium">
        <Isolated text={draft.title} />
      </h3>
      <p dir="ltr" lang="en" className={`mt-1 whitespace-pre-wrap text-start text-muted [overflow-wrap:anywhere] ${SMALL}`}>
        <Isolated text={draft.body} />
      </p>
      <p className={`text-muted ${LABEL}`}>
        {typeof draft.sourceUrl === "string" ? (
          <a
            href={draft.sourceUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-block py-4 hover:underline focus-visible:underline"
          >
            {t.rule} <bdi>{draft.version}</bdi> {"\u00b7"} {t.source} <span aria-hidden="true">{t.arrow}</span>
          </a>
        ) : (
          <span className="inline-block py-4">{t.noPublishedRule}</span>
        )}
      </p>
    </li>
  );
}

interface Props {
  kase: Case;
  t: Strings;
  opening: string;
  busy: boolean;       // a request is running: no second tap
  notice: ReactNode;   // why the last Send or Not now failed, if it did
  onAgree: () => void;
  onDecline: () => void;
  children: ReactNode; // the message box, for putting something right instead
}

// Shown when the agent is waiting for consent: what it understood, what would be sent, then the choice.
// Nothing here claims an outcome. The council decides.
export function ConsentScreen({ kase, t, opening, busy, notice, onAgree, onDecline, children }: Props) {
  const facts = residentFacts(t, kase.facts);
  const said = lastAgentMessage(kase.messages);

  return (
    <div className="space-y-8">
      <div>
        <h1 className={HEADING}>{t.consentTitle}</h1>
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
              // The person's own words sit under the fact they produced, tied to it by one hairline.
              <li key={fact.key} className="border-s border-(--hairline) ps-3">
                <p>{fact.label}</p>
                {fact.quote && (
                  <p dir="auto" lang={kase.lang} className={`mt-1 text-muted [overflow-wrap:anywhere] ${SMALL}`}>
                    {t.quoteOpen}
                    <Isolated text={fact.quote} />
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
        <ul className="mt-2 divide-y divide-(--hairline) border-y border-(--hairline)">
          {kase.drafts.map((draft) => (
            <DraftItem key={draft.id} draft={draft} t={t} />
          ))}
        </ul>
      </section>

      <section className="space-y-3">
        <p>{t.councilDecides}</p>
        <button type="button" onClick={onAgree} disabled={busy} className={`w-full ${BUTTON_INK}`}>
          {t.send}
        </button>
        <button type="button" onClick={onDecline} disabled={busy} className={`w-full ${BUTTON_PAPER}`}>
          {t.notNow}
        </button>
        {notice}
      </section>

      <section className="border-t border-(--hairline) pt-6">{children}</section>

      <details className="border-t border-(--hairline) pt-2">
        <summary className={`min-h-12 cursor-pointer py-3 text-muted ${SMALL}`}>{t.showConversation}</summary>
        <div className="pb-4 pt-2">
          <MessageList messages={kase.messages} t={t} opening={opening} />
        </div>
      </details>
    </div>
  );
}
