"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import type { Case, Lang, TurnRequest, TurnResponse } from "@contracts/types";
import { Composer } from "./Composer";
import { ConsentScreen } from "./ConsentScreen";
import { Conversation } from "./Conversation";
import { Header } from "./Header";
import { HandedOver, Receipt } from "./Receipt";
import { LANGS, STRINGS, isLang, openingLine } from "./strings";
import { HEADING, SMALL } from "./ui";
import { postJson, useCase } from "./useCase";
import { useChosenLang } from "./useLang";

type Screen = "chat" | "handed" | "consent" | "receipt";

// Which screen the polled case calls for. The receipt wins: once items are queued, nothing else applies.
function screenFor(c: Case): Screen {
  if (c.queue.length > 0) return "receipt";
  if (c.awaiting === "resident_consent" && c.drafts.length > 0) return "consent";
  if (c.awaiting === "caseworker") return "handed";
  return "chat";
}

// True when the person chose "Not now" and has said nothing since.
function justDeclined(c: Case): boolean {
  for (let i = c.events.length - 1; i >= 0; i--) {
    const type = c.events[i].type;
    if (type === "consent_declined") return true;
    if (type === "resident_said" || type === "consent_requested" || type === "consent_given") return false;
  }
  return false;
}

// True when consent is already recorded for every draft on screen, so only the queue write is missing.
function consentCoversDrafts(c: Case): boolean {
  const consent = c.consent;
  return consent !== null && c.drafts.every((d) => consent.draftIds.includes(d.id));
}

// The page root: the paper ground, one column, and right to left with lang="ar" for Arabic.
function Shell({ lang, children }: { lang: Lang; children: ReactNode }) {
  return (
    <div
      dir={lang === "ar" ? "rtl" : "ltr"}
      lang={lang}
      className="flex h-dvh w-full justify-center overflow-hidden bg-paper-warm text-base text-ink"
    >
      <div className="flex h-full w-full max-w-[480px] flex-col">{children}</div>
    </div>
  );
}

// A failed request, said in words. The red dot is status; the server's own message follows in muted text.
function Failure({ text, detail }: { text: string; detail: string | null }) {
  return (
    <div role="alert" className={`mt-2 ${SMALL}`}>
      <p className="flex items-baseline gap-2">
        <span aria-hidden="true" className="size-2 shrink-0 rounded-full bg-signal-red" />
        <span>{text}</span>
      </p>
      {detail && (
        <p dir="auto" className="ps-4 text-muted [overflow-wrap:anywhere]">
          {detail}
        </p>
      )}
    </div>
  );
}

export default function ResidentApp({ caseId }: { caseId: string }) {
  const { state, refresh } = useCase(caseId);
  const kase = state.status === "ready" ? state.data : null;

  // The language is the person's choice once they pick one; until then it follows the case.
  const [chosenLang, chooseLang] = useChosenLang(caseId);
  const lang: Lang = chosenLang ?? (kase && isLang(kase.lang) ? kase.lang : "en");
  const t = STRINGS[lang];
  const speechLang = LANGS.find((l) => l.code === lang)?.speech ?? "en-GB";

  const [draft, setDraft] = useState("");
  // A message on its way to the agent, and how many messages the case held when it was sent.
  const [sending, setSending] = useState<{ text: string; lang: Lang; baseCount: number } | null>(null);
  const [acting, setActing] = useState(false);
  const [failure, setFailure] = useState<{ kind: "turn" | "action"; detail: string | null } | null>(null);
  const scroller = useRef<HTMLElement>(null);

  const polled = kase ? screenFor(kase) : null;
  // A reply typed on the consent screen is a correction: show it in the conversation straight away.
  // The server then clears the drafts, so the next poll keeps the page there.
  const screen = polled === "consent" && sending ? "chat" : polled;
  const chatting = screen === "chat" || screen === "handed";
  const messageCount = kase?.messages.length ?? 0;
  const working = sending !== null;
  const busy = working || acting;
  const consentUrl = `/api/cases/${encodeURIComponent(caseId)}/consent`;

  // Consent and receipt start at the top; the conversation follows its newest message.
  useEffect(() => {
    if (!chatting) scroller.current?.scrollTo({ top: 0 });
  }, [screen, chatting]);
  useEffect(() => {
    const el = scroller.current;
    if (chatting && el) el.scrollTo({ top: el.scrollHeight });
  }, [chatting, messageCount, working]);

  async function sendMessage() {
    const message = draft.trim();
    if (!message || !kase || busy) return;
    setFailure(null);
    // The words show at once as a pending bubble; the polled case replaces it when the server has them.
    setSending({ text: message, lang, baseCount: kase.messages.length });
    const turn: TurnRequest = { caseId, message, lang };
    const result = await postJson<TurnResponse>("/api/agent/turn", turn);
    await refresh();
    // The box is cleared only once the turn is stored. If it failed, the text is still there to send again.
    if (result.ok) setDraft("");
    else setFailure({ kind: "turn", detail: result.error });
    setSending(null);
  }

  // Send: record consent for every draft shown, then queue them. If consent was recorded on an earlier try
  // and only the queue write failed, skip straight to the queue (POST /api/queue is safe to repeat).
  // The receipt appears only once the polled case shows the items in the queue.
  async function agree() {
    if (!kase || busy) return;
    setFailure(null);
    setActing(true);
    const consent = consentCoversDrafts(kase)
      ? null
      : await postJson<Case>(consentUrl, { draftIds: kase.drafts.map((d) => d.id) });
    const result = consent && !consent.ok ? consent : await postJson<Case>("/api/queue", { caseId });
    if (!result.ok) setFailure({ kind: "action", detail: result.error });
    await refresh();
    setActing(false);
  }

  // Not now: nothing is sent, and the conversation carries on.
  async function decline() {
    if (!kase || busy) return;
    setFailure(null);
    setActing(true);
    const result = await postJson<Case>(consentUrl, { decline: true });
    if (!result.ok) setFailure({ kind: "action", detail: result.error });
    await refresh();
    setActing(false);
  }

  const composer = (label?: string, sendText?: string) => (
    <Composer
      value={draft}
      onChange={setDraft}
      onSend={sendMessage}
      disabled={busy}
      t={t}
      speechLang={speechLang}
      label={label}
      sendText={sendText}
      error={failure?.kind === "turn" ? <Failure text={t.sendFailed} detail={failure.detail} /> : null}
    />
  );

  const opening = kase ? openingLine(t, kase.signal.type) : t.openingOther;

  return (
    <Shell lang={lang}>
      <Header caseId={caseId} lang={lang} onLang={chooseLang} t={t} scripted={kase?.agentMode === "scripted"} />

      <main ref={scroller} className="min-h-0 flex-1 overflow-y-auto overflow-x-hidden px-4 py-6">
        {state.status === "loading" && (
          <p role="status" className="text-muted">
            {t.loading}
          </p>
        )}

        {state.status === "missing" && (
          <div>
            <h1 className={HEADING}>{t.notFound}</h1>
            <p className="mt-2 text-muted">{t.notFoundHint}</p>
          </div>
        )}

        {kase && chatting && (
          <>
            <Conversation
              messages={kase.messages}
              t={t}
              opening={opening}
              pending={sending && messageCount <= sending.baseCount ? sending : null}
              working={working}
            />
            {polled === "handed" && <HandedOver messages={kase.messages} t={t} />}
            {polled === "chat" && !working && justDeclined(kase) && (
              <p role="status" className="mt-6 border-t border-(--hairline) pt-3 text-muted">
                {t.declinedNote}
              </p>
            )}
          </>
        )}

        {kase && screen === "consent" && (
          <ConsentScreen
            kase={kase}
            t={t}
            opening={opening}
            busy={busy}
            notice={failure?.kind === "action" ? <Failure text={t.actionFailed} detail={failure.detail} /> : null}
            onAgree={agree}
            onDecline={decline}
          >
            {/* "Reply", not "Send", so this button is never mistaken for the one that sends to the council. */}
            {composer(t.correctLabel, t.reply)}
          </ConsentScreen>
        )}

        {kase && screen === "receipt" && <Receipt kase={kase} t={t} opening={opening} />}
      </main>

      {kase && chatting && (
        <footer className="shrink-0 border-t border-(--hairline) px-4 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-3">
          {composer()}
        </footer>
      )}
    </Shell>
  );
}
