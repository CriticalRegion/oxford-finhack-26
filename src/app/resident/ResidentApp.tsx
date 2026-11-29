"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import type { Case, Lang, TurnRequest, TurnResponse } from "@contracts/types";
import { Composer, QuickReplies } from "./Composer";
import { ConsentSheet } from "./ConsentSheet";
import { Conversation } from "./Conversation";
import { COPY } from "./copy";
import { Frame } from "./Frame";
import { Header } from "./Header";
import { HelpTray } from "./HelpTray";
import { InboxBanner, InboxSheet, councilMessages, scamReports, useSeenSeq } from "./Inbox";
import { ProgressRail } from "./ProgressRail";
import { Plan, PlanCard, planNeedsNothingSent } from "./Plan";
import { HandedOver } from "./Receipt";
import { LANGS, STRINGS, isLang, openingLine, quickRepliesFor, wantsNumber } from "./strings";
import { CARD, HEADING, POP, SMALL, SOFT_SHADOW, type Phase } from "./ui";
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

const wait = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

// First fetch: still, tinted shapes in the outline of a conversation. No shimmer.
function Skeleton({ label }: { label: string }) {
  return (
    <div aria-busy="true" className="space-y-4">
      <p role="status" className="sr-only">
        {label}
      </p>
      <div className="h-8 w-[72%] rounded-full bg-(--hairline)" />
      <div className="h-4 w-[88%] rounded-full bg-(--hairline)" />
      <div className="h-36 w-full rounded-3xl bg-(--hairline)" />
      <div className="flex gap-2">
        <div className="h-11 w-36 rounded-full bg-(--hairline)" />
        <div className="h-11 w-28 rounded-full bg-(--hairline)" />
      </div>
    </div>
  );
}

// A failed request, said in words. The red dot is status; the server's own message follows in muted text.
function Failure({ text, detail }: { text: string; detail: string | null }) {
  return (
    <div role="alert" className={`mt-2 px-3 ${SMALL}`}>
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
  const x = COPY[lang];
  const speechLang = LANGS.find((l) => l.code === lang)?.speech ?? "en-GB";

  const [draft, setDraft] = useState("");
  // A message on its way to the agent, and how many messages the case held when it was sent.
  const [sending, setSending] = useState<{ text: string; lang: Lang; baseCount: number } | null>(null);
  // What the assistant is doing. Every turn reads the message, then checks the rules; both really happen.
  const [phase, setPhase] = useState<Phase>("ready");
  const [acting, setActing] = useState(false);
  const [sent, setSent] = useState(false); // the queue write has just succeeded
  const [failure, setFailure] = useState<{ kind: "turn" | "action"; detail: string | null } | null>(null);
  // Tick toggles the person changed on the review sheet. Everything is ticked until they say otherwise.
  const [choice, setChoice] = useState<Record<string, boolean>>({});
  // Whether the conversation is following its newest message, and how many messages were there when it stopped.
  const [pinned, setPinned] = useState(true);
  const [seenCount, setSeenCount] = useState(0);
  const scroller = useRef<HTMLElement>(null);
  const content = useRef<HTMLDivElement>(null);
  const follow = useRef({ pinned: true, conversation: false, top: 0 });

  const polled = kase ? screenFor(kase) : null;
  // Two moments hold the polled screen back. A reply typed on the review sheet is a correction, so the page
  // drops to the conversation at once. And after Send succeeds the sheet stays while its button becomes a tick.
  const screen: Screen | null = sent ? "consent" : polled === "consent" && sending ? "chat" : polled;
  const chatting = screen === "chat" || screen === "handed";
  const sheetOpen = screen === "consent";
  const conversationShown = kase !== null && screen !== "receipt";
  // While a turn runs, the reply waits until both steps have been shown.
  const messages = kase ? (sending ? kase.messages.slice(0, sending.baseCount + 1) : kase.messages) : [];
  const messageCount = messages.length;
  const working = sending !== null;
  const busy = working || acting;
  const consentUrl = `/api/cases/${encodeURIComponent(caseId)}/consent`;

  // The council inbox. Unread means a council message newer than the last one this browser has shown.
  const [inboxOpen, setInboxOpen] = useState(false);
  const [storedSeen, markSeen] = useSeenSeq(caseId);
  const inbox = useMemo(() => (kase ? councilMessages(kase) : []), [kase]);
  const reports = useMemo(() => (kase ? scamReports(kase) : []), [kase]);
  const lastSeq = useMemo(() => (kase ? kase.events.reduce((max, e) => Math.max(max, e.seq), 0) : 0), [kase]);
  // After a demo reset the case's seq starts again, so a stored value past its newest event is out of date.
  const seenSeq = kase && storedSeen > lastSeq ? 0 : storedSeen;
  const newestSeq = inbox[0]?.seq ?? 0;
  const unread = inboxOpen ? [] : inbox.filter((m) => m.seq > seenSeq);
  useEffect(() => {
    if (!kase) return;
    // Everything is seen while the inbox is open, including a message that arrives meanwhile.
    const next = inboxOpen ? Math.max(seenSeq, newestSeq) : seenSeq;
    if (next !== storedSeen) markSeen(next);
  }, [kase, inboxOpen, seenSeq, newestSeq, storedSeen, markSeen]);
  const closeInbox = useCallback(() => setInboxOpen(false), []);

  const understood = useMemo(() => (kase ? understoodByMessage(kase, t) : NO_FACTS), [kase, t]);
  const question = kase && screen === "chat" ? pendingQuestion(kase) : null;
  const replies = working ? [] : quickRepliesFor(t, question);
  const isTicked = (draftId: string) => choice[draftId] ?? (kase?.consent ? kase.consent.draftIds.includes(draftId) : true);
  const trayShown =
    kase !== null && chatting && Object.values(kase.skillResults).some((r) => r.status === "applies" || r.status === "needs_fact");

  // The conversation follows its newest message, unless the person has scrolled up to read. Then it leaves
  // them where they are and offers a "New message" button instead.
  const stick = useCallback(() => {
    const box = scroller.current;
    if (box && follow.current.conversation && follow.current.pinned) box.scrollTop = box.scrollHeight;
  }, []);
  const following = conversationShown && (messageCount > 0 || working);
  useEffect(() => {
    follow.current.conversation = following;
    if (following) stick();
    else scroller.current?.scrollTo({ top: 0 }); // the opening screen and the receipt start at the top
  }, [following, stick]);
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

  // One turn. `fromBox` is false for a tapped starter or quick reply.
  async function send(message: string, fromBox: boolean) {
    if (!message || !kase || busy) return;
    setFailure(null);
    followNewest();
    // The words show at once as a pending bubble; the polled case replaces it when the server has them.
    setSending({ text: message, lang, baseCount: kase.messages.length });
    setPhase("reading");
    const secondStep = setTimeout(() => setPhase("checking"), 750);
    const turn: TurnRequest = { caseId, message, lang };
    // A fast reply still waits long enough for both steps to be read.
    const [result] = await Promise.all([postJson<TurnResponse>("/api/agent/turn", turn), wait(1500)]);
    await refresh();
    clearTimeout(secondStep);
    if (result.ok) {
      // The box is cleared only once the turn is stored.
      if (fromBox) setDraft("");
    } else {
      setFailure({ kind: "turn", detail: result.error });
      // A tapped answer goes into the box, so "your text is still here" holds and it can be sent again.
      if (!fromBox) setDraft((now) => now || message);
    }
    setSending(null);
    setPhase("ready");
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
    if (result.ok) {
      setSent(true); // the button becomes a tick before the receipt slides in
      await wait(1200);
    } else {
      setFailure({ kind: "action", detail: result.error });
    }
    await refresh();
    setSent(false);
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

  const composer = (label?: string) => (
    <Composer
      value={draft}
      onChange={setDraft}
      onSend={() => send(draft.trim(), true)}
      disabled={busy}
      t={t}
      speechLang={speechLang}
      numeric={wantsNumber(question)}
      label={label}
      error={failure?.kind === "turn" ? <Failure text={t.sendFailed} detail={failure.detail} /> : null}
    />
  );

  const opening = kase ? openingLine(t, kase.signal.type) : t.openingOther;
  const step = sent || polled === "consent" ? 2 : polled === "receipt" ? 3 : 1;

  return (
    <Frame lang={lang}>
      <Header caseId={caseId} lang={lang} onLang={chooseLang} t={t} x={x} scripted={kase?.agentMode === "scripted"} phase={phase} unread={unread.length} inboxOpen={inboxOpen} onInbox={() => setInboxOpen((open) => !open)} />
      <ProgressRail step={step} t={t} planLabel={x.stepPlan} />

      <div className="relative flex min-h-0 flex-1 flex-col">
        {/* A council message not yet opened: a compact banner above the conversation. */}
        <div inert={sheetOpen} className="shrink-0">
          <AnimatePresence>
            {kase && unread.length > 0 && <InboxBanner key="banner" message={unread[0]} x={x} onOpen={() => setInboxOpen(true)} />}
          </AnimatePresence>
        </div>

        <main ref={scroller} onScroll={onScroll} inert={sheetOpen || inboxOpen} className={`min-h-0 flex-1 overflow-y-auto overflow-x-hidden px-4 pt-5 ${sheetOpen ? "invisible" : ""}`}>
          <div ref={content} className={trayShown ? "pb-28" : "pb-4"}>
            {state.status === "loading" && <Skeleton label={t.loading} />}

            {state.status === "missing" && (
              <div className={`rounded-3xl p-6 ${CARD}`}>
                <h1 className={HEADING}>{t.notFound}</h1>
                <p className="mt-2 text-muted">{t.notFoundHint}</p>
              </div>
            )}

            {kase && conversationShown && (
              <>
                <Conversation
                  messages={messages}
                  t={t}
                  x={x}
                  opening={opening}
                  understood={understood}
                  pending={sending && messageCount <= sending.baseCount ? sending : null}
                  phase={phase}
                  onStart={(text) => send(text, false)}
                  caseId={kase.id}
                />
                {polled === "handed" && <HandedOver messages={kase.messages} t={t} />}
                {polled === "chat" && !working && planNeedsNothingSent(kase) && <PlanCard kase={kase} t={t} x={x} />}
                {polled === "chat" && !working && justDeclined(kase) && (
                  <motion.p {...POP} role="status" className={`mt-6 rounded-3xl px-4 py-3 text-muted ${CARD} ${SMALL}`}>
                    {t.declinedNote}
                  </motion.p>
                )}
              </>
            )}

            {kase && screen === "receipt" && <Plan kase={kase} t={t} x={x} opening={opening} />}
          </div>
        </main>

        {/* While the review sheet is open it has the only reply box; the conversation stays in its disclosure. */}
        {kase && conversationShown && !sheetOpen && (
          <footer inert={inboxOpen} className="relative shrink-0 px-3 pb-[max(0.5rem,env(safe-area-inset-bottom))] pt-2">
            {chatting && !pinned && messageCount > seenCount && (
              <motion.button
                {...POP}
                type="button"
                onClick={followNewest}
                className={`absolute inset-x-0 bottom-full z-10 mx-auto flex min-h-11 w-fit items-center gap-2 rounded-full border border-(--hairline) bg-white px-4 font-medium ${SOFT_SHADOW} ${SMALL} ${trayShown ? "mb-28" : "mb-3"}`}
              >
                <ArrowDown />
                <span>{t.newMessage}</span>
              </motion.button>
            )}
            {/* The help tray floats over the foot of the conversation, so nothing jumps when it appears. */}
            <AnimatePresence>{trayShown && <HelpTray key="tray" results={kase.skillResults} t={t} x={x} />}</AnimatePresence>
            {replies.length > 0 && (
              <QuickReplies key={question} replies={replies} label={t.quickLabel} disabled={busy} onPick={(text) => send(text, false)} />
            )}
            {composer()}
          </footer>
        )}

        {/* The review sheet rises over the dimmed conversation, which stays underneath and in the sheet's disclosure. */}
        <AnimatePresence>
          {kase && sheetOpen && (
            <div key="sheet" inert={inboxOpen} className="absolute inset-0 z-30">
              <motion.div
                aria-hidden="true"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.25 }}
                className="absolute inset-0 bg-ink/45"
              />
              <ConsentSheet
                kase={kase}
                t={t}
                x={x}
                opening={opening}
                busy={busy}
                sent={sent}
                isTicked={isTicked}
                onTick={(draftId, on) => setChoice((now) => ({ ...now, [draftId]: on }))}
                notice={failure?.kind === "action" ? <Failure text={t.actionFailed} detail={failure.detail} /> : null}
                onAgree={agree}
                onDecline={decline}
              >
                {composer(t.correctLabel)}
              </ConsentSheet>
            </div>
          )}
        </AnimatePresence>

        {/* The council inbox rises the same way, over whichever screen is showing. */}
        <AnimatePresence>
          {kase && inboxOpen && (
            <div key="inbox" className="absolute inset-0 z-40">
              <motion.div
                aria-hidden="true"
                onClick={closeInbox}
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.25 }}
                className="absolute inset-0 bg-ink/45"
              />
              <InboxSheet caseId={kase.id} lang={lang} messages={inbox} reports={reports} t={t} x={x} onClose={closeInbox} onReported={refresh} />
            </div>
          )}
        </AnimatePresence>
      </div>
    </Frame>
  );
}
