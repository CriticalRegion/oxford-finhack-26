import type { Case, Message } from "@contracts/types";
import { Isolated, MessageList, lastAgentMessage } from "./Conversation";
import { RECEIVED_LABEL, sessionRef, type Strings } from "./strings";
import { HEADING, LABEL, SMALL } from "./ui";

// Shown once the queue holds this case's items, so the green dot never appears before the write is stored.
// The label is the server's own (MASTER_PROMPT s9) and is about receipt only: the council decides the outcome.
export function Receipt({ kase, t, opening }: { kase: Case; t: Strings; opening: string }) {
  const label = kase.outcomeLabel ?? RECEIVED_LABEL;
  const localLabel = t.outcomeLabels[label];
  // DESIGN.md: an outlined green dot for "Referral received", a solid one once a caseworker has reviewed every item.
  const reviewed = kase.queue.every((item) => item.state !== "awaiting_review");
  const titles = kase.queue.map((item) => item.draft.title).join(", ");

  return (
    <div className="space-y-6">
      <div role="status">
        <h1 className={`flex items-center gap-3 ${HEADING}`}>
          <span
            aria-hidden="true"
            className={`size-3 shrink-0 rounded-full border-2 border-signal-green ${reviewed ? "bg-signal-green" : ""}`}
          />
          <bdi dir="ltr" lang="en">
            {label}
          </bdi>
        </h1>
        {localLabel && <p className={`mt-1 text-muted ${SMALL}`}>{localLabel}</p>}
      </div>

      <p>{t.receiptHas}</p>

      <p>
        {t.sentPrefix}{" "}
        <bdi dir="ltr" lang="en">
          <Isolated text={titles} />
        </bdi>
        .
      </p>

      <p>
        {t.caseRef} <bdi>{sessionRef(kase.id)}</bdi>. {t.receiptDecides}
      </p>

      <details className="border-t border-(--hairline) pt-2">
        <summary className={`min-h-12 cursor-pointer py-3 text-muted ${SMALL}`}>{t.showConversation}</summary>
        <div className="pb-4 pt-2">
          <MessageList messages={kase.messages} t={t} opening={opening} />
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
    <section role="status" className="mt-6 rounded-panel border border-(--hairline) p-4">
      {repeat && (
        <p dir="auto" lang={repeat.lang} className="mb-2 whitespace-pre-wrap [overflow-wrap:anywhere]">
          <Isolated text={repeat.text} />
        </p>
      )}
      <p className="font-medium">{t.handedNote}</p>
    </section>
  );
}
