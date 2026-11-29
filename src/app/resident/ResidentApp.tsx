"use client";

import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { AnimatePresence, MotionConfig, motion } from "motion/react";
import type { Case, Lang, TurnRequest, TurnResponse } from "@contracts/types";
import { Composer, QuickReplies } from "./Composer";
import { ConsentSheet } from "./ConsentSheet";
import { Conversation } from "./Conversation";
import { Header } from "./Header";
import { ProgressRail } from "./ProgressRail";
import { HandedOver, Receipt } from "./Receipt";
import { LANGS, STRINGS, isLang, openingLine, quickRepliesFor, wantsNumber } from "./strings";
import { BUTTON_PAPER, DURATION, EASE, HEADING, RISE, SMALL } from "./ui";
import { pendingQuestion, understoodByMessage, type Understood } from "./understood";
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

function sameIds(a: string[], b: string[]): boolean {
  return a.length === b.length && a.every((id) => b.includes(id));
}

// The page root: the paper ground, one column filling the phone, right to left with lang="ar" for Arabic.
// MotionConfig drops movement for people who ask their device for reduced motion.
function Shell({ lang, children }: { lang: Lang; children: ReactNode }) {
  return (
    <MotionConfig reducedMotion="user" transition={{ duration: DURATION, ease: EASE }}>
      <div
        dir={lang === "ar" ? "rtl" : "ltr"}
        lang={lang}
        className="flex h-dvh w-full justify-center overflow-hidden bg-paper-warm text-base text-ink"
      >
        <div className="flex h-full w-full max-w-[480px] flex-col">{children}</div>
      </div>
    </MotionConfig>
  );
}

// First fetch: still, ink-tinted bars in the shape of a conversation. No shimmer.
function Skeleton({ label }: { label: string }) {
  return (
    <div aria-busy="true" className="space-y-4">
      <p role="status" className="sr-only">
        {label}
      </p>
      <div className="h-4 w-[80%] rounded-chip bg-(--hairline)" />
      <div className="h-4 w-[64%] rounded-chip bg-(--hairline)" />
      <div className="ms-auto h-12 w-[72%] rounded-panel bg-(--hairline)" />
      <div className="h-4 w-[56%] rounded-chip bg-(--hairline)" />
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

function ArrowDown() {
  return (
    <svg viewBox="0 0 16 16" aria-hidden="true" className="size-4 shrink-0" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M8 3v10M3.5 8.5L8 13l4.5-4.5" />
    </svg>
  );
}

const NO_FACTS = new Map<number, Understood[]>();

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
  // Tick boxes the person changed on the review sheet. Everything is ticked until they say otherwise.
  const [choice, setChoice] = useState<Record<string, boolean>>({});
  // Whether the conversation is following its newest message, and how many messages were there when it stopped.
  const [pinned, setPinned] = useState(true);
  const [seenCount, setSeenCount] = useState(0);
  const scroller = useRef<HTMLElement>(null);
  const content = useRef<HTMLDivElement>(null);
  const follow = useRef({ pinned: true, conversation: false, top: 0 });

  const polled = kase ? screenFor(kase) : null;
  // A reply typed on the review sheet is a correction: drop back to the conversation straight away so the
  // words show there. The polled case then decides whether the sheet comes back with new drafts.
  const screen = polled === "consent" && sending ? "chat" : polled;
  const chatting = screen === "chat" || screen === "handed";
  const sheetOpen = screen === "consent";
  const conversationShown = kase !== null && screen !== "receipt";
  const messageCount = kase?.messages.length ?? 0;
  const working = sending !== null;
  const busy = working || acting;
  const consentUrl = `/api/cases/${encodeURIComponent(caseId)}/consent`;

  const understood = useMemo(() => (kase ? understoodByMessage(kase, t) : NO_FACTS), [kase, t]);
  const question = kase && screen === "chat" ? pendingQuestion(kase) : null;
  const replies = working ? [] : quickRepliesFor(t, question);
  const isTicked = (draftId: string) => choice[draftId] ?? (kase?.consent ? kase.consent.draftIds.includes(draftId) : true);

  // The conversation follows its newest message, unless the person has scrolled up to read. Then it leaves
  // them where they are and offers a "New message" button instead.
  const stick = useCallback(() => {
    const box = scroller.current;
    if (box && follow.current.conversation && follow.current.pinned) box.scrollTop = box.scrollHeight;
  }, []);
  useEffect(() => {
    follow.current.conversation = conversationShown;
    if (conversationShown) stick();
    else scroller.current?.scrollTo({ top: 0 }); // the receipt starts at the top
  }, [conversationShown, stick]);
  useEffect(() => {
    const box = scroller.current;
    const inner = content.current;
    if (!box || !inner) return;
    const observer = new ResizeObserver(stick); // new messages, chips landing, the keyboard opening
    observer.observe(box);
    observer.observe(inner);
    return () => observer.disconnect();
  }, [stick]);

  function onScroll() {
    const box = scroller.current;
    if (!box || !follow.current.conversation) return;
    const movedUp = box.scrollTop < follow.current.top - 2;
    follow.current.top = box.scrollTop;
    const atBottom = box.scrollHeight - box.scrollTop - box.clientHeight < 64;
    // Only the person scrolling up lets go of the newest message. Content growing underneath never does.
    const next = atBottom ? true : movedUp ? false : follow.current.pinned;
    if (next === follow.current.pinned) return;
    follow.current.pinned = next;
    setPinned(next);
    if (!next) setSeenCount(messageCount);
  }

  function followNewest() {
    follow.current.pinned = true;
    setPinned(true);
    stick();
  }

  // One turn. `fromBox` is false for a tapped quick reply.
  async function send(message: string, fromBox: boolean) {
    if (!message || !kase || busy) return;
    setFailure(null);
    followNewest();
    // The words show at once as a pending bubble; the polled case replaces it when the server has them.
    setSending({ text: message, lang, baseCount: kase.messages.length });
    const turn: TurnRequest = { caseId, message, lang };
    const result = await postJson<TurnResponse>("/api/agent/turn", turn);
    await refresh();
    if (result.ok) {
      // The box is cleared only once the turn is stored.
      if (fromBox) setDraft("");
    } else {
      setFailure({ kind: "turn", detail: result.error });
      // A tapped answer goes into the box, so "your text is still here" holds and it can be sent again.
      if (!fromBox) setDraft((now) => now || message);
    }
    setSending(null);
  }

  // Send: record consent for the ticked drafts, then queue them. If that same consent was recorded on an
  // earlier try and only the queue write failed, go straight to the queue (POST /api/queue is safe to repeat).
  // The receipt appears only once the polled case shows the items in the queue.
  async function agree() {
    if (!kase || busy) return;
    const ids = kase.drafts.filter((d) => isTicked(d.id)).map((d) => d.id);
    if (ids.length === 0) return;
    setFailure(null);
    setActing(true);
    const recorded = kase.consent !== null && sameIds(kase.consent.draftIds, ids);
    const consent = recorded ? null : await postJson<Case>(consentUrl, { draftIds: ids });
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
      onSend={() => send(draft.trim(), true)}
      disabled={busy}
      t={t}
      speechLang={speechLang}
      numeric={wantsNumber(question)}
      label={label}
      sendText={sendText}
      error={failure?.kind === "turn" ? <Failure text={t.sendFailed} detail={failure.detail} /> : null}
    />
  );

  const opening = kase ? openingLine(t, kase.signal.type) : t.openingOther;
  const step = polled === "receipt" ? 3 : polled === "consent" ? 2 : 1;

  return (
    <Shell lang={lang}>
      <Header caseId={caseId} lang={lang} onLang={chooseLang} t={t} scripted={kase?.agentMode === "scripted"} />
      <ProgressRail step={step} t={t} />

      <div className="relative flex min-h-0 flex-1 flex-col">
        <main ref={scroller} onScroll={onScroll} inert={sheetOpen} className="min-h-0 flex-1 overflow-y-auto overflow-x-hidden px-4 py-6">
          <div ref={content}>
            {state.status === "loading" && <Skeleton label={t.loading} />}

            {state.status === "missing" && (
              <div>
                <h1 className={HEADING}>{t.notFound}</h1>
                <p className="mt-2 text-muted">{t.notFoundHint}</p>
              </div>
            )}

            {kase && conversationShown && (
              <>
                <Conversation
                  messages={kase.messages}
                  t={t}
                  opening={opening}
                  understood={understood}
                  pending={sending && messageCount <= sending.baseCount ? sending : null}
                  working={working}
                />
                {polled === "handed" && <HandedOver messages={kase.messages} t={t} />}
                {polled === "chat" && !working && justDeclined(kase) && (
                  <motion.p {...RISE} role="status" className="mt-6 border-t border-(--hairline) pt-3 text-muted">
                    {t.declinedNote}
                  </motion.p>
                )}
              </>
            )}

            {kase && screen === "receipt" && <Receipt kase={kase} t={t} opening={opening} />}
          </div>
        </main>

        {kase && conversationShown && (
          <footer
            inert={sheetOpen}
            className="relative shrink-0 border-t border-(--hairline) px-4 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-3"
          >
            {chatting && !pinned && messageCount > seenCount && (
              <motion.button
                {...RISE}
                type="button"
                onClick={followNewest}
                className={`absolute inset-x-0 bottom-full mx-auto mb-2 flex w-fit items-center gap-2 ${BUTTON_PAPER} ${SMALL}`}
              >
                <ArrowDown />
                <span>{t.newMessage}</span>
              </motion.button>
            )}
            <AnimatePresence initial={false}>
              {replies.length > 0 && (
                <QuickReplies key={question} replies={replies} label={t.quickLabel} disabled={busy} onPick={(text) => send(text, false)} />
              )}
            </AnimatePresence>
            {composer()}
          </footer>
        )}

        {/* The review sheet slides up over the conversation, which stays underneath and in the sheet's disclosure. */}
        <AnimatePresence>
          {kase && sheetOpen && (
            <motion.div
              key="sheet"
              initial={{ y: "100%" }}
              animate={{ y: 0 }}
              exit={{ y: "100%" }}
              transition={{ duration: 0.32, ease: EASE }}
              className="absolute inset-0 z-10"
            >
              <ConsentSheet
                kase={kase}
                t={t}
                opening={opening}
                busy={busy}
                isTicked={isTicked}
                onTick={(draftId, on) => setChoice((now) => ({ ...now, [draftId]: on }))}
                notice={failure?.kind === "action" ? <Failure text={t.actionFailed} detail={failure.detail} /> : null}
                onAgree={agree}
                onDecline={decline}
              >
                {/* "Reply", not "Send", so this button is never mistaken for the one that sends to the council. */}
                {composer(t.correctLabel, t.reply)}
              </ConsentSheet>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </Shell>
  );
}
