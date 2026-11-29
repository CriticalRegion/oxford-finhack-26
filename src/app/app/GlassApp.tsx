"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { ActionDraft, Case, Lang } from "@contracts/types";
import { SourceLink } from "@/components/SourceLink";
import { ListenButton } from "@/components/voice/ListenButton";
import { COPY as HOME_COPY, LOCALE } from "@/app/home/copy";
import { COPY as RESIDENT_COPY } from "@/app/resident/copy";
import { councilMessages, scamReports } from "@/app/resident/Inbox";
import { Linked, selfHelpSteps, stepTitle } from "@/app/resident/SelfHelp";
import { COUNCIL_NAME, isLang, LANGS, openingLine, quickRepliesFor, residentFacts, SCRIPTED_LABEL, sessionRef, STRINGS, SYNTHETIC_LABEL } from "@/app/resident/strings";
import { pendingQuestion } from "@/app/resident/understood";
import { postJson, useCase } from "@/app/resident/useCase";
import { useChosenLang } from "@/app/resident/useLang";
import { useSpeech } from "@/app/resident/useSpeech";
import { GLASS_COPY } from "./copy";
import { DISCLOSURES, DRAFT_NOTE, KEY_FOUR, SHORT_LINE } from "./disclosures";
import "./glass.module.css";

const s: Record<string, string> = new Proxy({}, { get: (_target, key) => String(key) });

type Screen = "start" | "home" | "talk" | "help" | "sent" | "messages" | "more";
const SCREENS: Screen[] = ["start", "home", "talk", "help", "sent", "messages", "more"];
const icons: Record<string, string> = {
  home: "m3 10 9-7 9 7M5 9v11h14V9M9 20v-6h6v6",
  help: "M4 6h16M4 12h16M4 18h16m-13-12 2 2 3-3",
  talk: "M4 5h16v11H9l-5 4V5Z",
  sent: "M4 5h16v14H4zM4 7l8 6 8-6",
  more: "M5 12h.01M12 12h.01M19 12h.01",
  bell: "M5 17h14l-2-3V9a5 5 0 0 0-10 0v5l-2 3ZM10 20h4",
  globe: "M3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18",
  eye: "M2 12s3.5-6 10-6 10 6 10 6-3.5 6-10 6-10-6-10-6Zm10-2.5a2.5 2.5 0 1 0 0 5 2.5 2.5 0 0 0 0-5Z",
  plus: "M12 5v14M5 12h14",
  arrow: "M5 12h14m-6-6 6 6-6 6",
  mic: "M9 6a3 3 0 0 1 6 0v6a3 3 0 0 1-6 0V6ZM6 11a6 6 0 0 0 12 0M12 17v4M9 21h6",
};
function Icon({ name }: { name: string }) {
  return <svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">{name === "globe" && <circle cx="12" cy="12" r="9" />}<path d={icons[name]} /></svg>;
}
function pounds(pence: number) {
  return new Intl.NumberFormat("en-GB", { style: "currency", currency: "GBP" }).format(pence / 100);
}
function dateString(date: string, lang: Lang) {
  const parsed = new Date(date.length === 10 ? `${date}T12:00:00Z` : date);
  return Number.isNaN(parsed.getTime()) ? "" : new Intl.DateTimeFormat(LOCALE[lang], { day: "numeric", month: "long", year: "numeric" }).format(parsed);
}
function when(date: string, lang: Lang) {
  const parsed = new Date(date);
  return Number.isNaN(parsed.getTime()) ? "" : new Intl.DateTimeFormat(LOCALE[lang], { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }).format(parsed);
}
function English({ children, lang }: { children: React.ReactNode; lang: Lang }) {
  return <div dir="ltr" lang="en" style={{ textAlign: "start" }}>{children}{lang !== "en" && <span className={s.meta}>{RESIDENT_COPY[lang].inEnglish}</span>}</div>;
}
function Sources({ draft, lang }: { draft: ActionDraft; lang: Lang }) {
  const t = STRINGS[lang];
  if (lang === "en") return <SourceLink version={draft.version} url={draft.sourceUrl} />;
  return <span className={s.meta}>{draft.sourceUrl ? <>{t.rule} <bdi>{draft.version}</bdi> · <a href={draft.sourceUrl} target="_blank" rel="noreferrer" className={s.link}>{t.source}</a></> : t.noPublishedRule}</span>;
}
function Drafts({ drafts, lang }: { drafts: ActionDraft[]; lang: Lang }) {
  return <>{drafts.map((d) => <article className={`${s.card} ${s.glass}`} key={d.id}><English lang={lang}><h3>{d.title}</h3><p className={s.draftBody}>{d.body}</p></English><Sources draft={d} lang={lang} /></article>)}</>;
}
function SelfHelp({ steps, lang }: { steps: ActionDraft[]; lang: Lang }) {
  if (!steps.length) return null;
  const x = RESIDENT_COPY[lang], c = GLASS_COPY[lang];
  return <section className={s.spaced}><h2>{c.forYouToday}</h2><p className={s.muted}>{x.notSent}</p>{steps.map((d) => <article className={`${s.card} ${s.glass}`} key={d.id}><English lang={lang}><h3>{stepTitle(d.title)}</h3><p className={s.draftBody}><Linked text={d.body} /></p></English><Sources draft={d} lang={lang} /></article>)}</section>;
}

export default function GlassApp({ caseId }: { caseId: string }) {
  const { state, refresh } = useCase(caseId);
  const kase = state.status === "ready" ? state.data : null;
  const [chosenLang, chooseLang] = useChosenLang(caseId);
  const lang: Lang = chosenLang ?? (kase && isLang(kase.lang) ? kase.lang : "en");
  const c = GLASS_COPY[lang], t = STRINGS[lang], x = RESIDENT_COPY[lang], h = HOME_COPY[lang];
  const [screen, setScreen] = useState<Screen>("start");
  const [modal, setModal] = useState<"language" | "report" | null>(null);
  const [seen, setSeen] = useState(0);
  const [hidden, setHidden] = useState(false);
  const [message, setMessage] = useState("");
  const [report, setReport] = useState("");
  const [reportDone, setReportDone] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const main = useRef<HTMLElement>(null);
  const speech = useSpeech(LANGS.find((l) => l.code === lang)?.speech ?? "en-GB", setMessage);
  const navigate = useCallback((next: Screen) => { window.location.hash = next; }, []);
  useEffect(() => {
    const sync = () => {
      const hash = window.location.hash.slice(1) as Screen;
      let first: Screen = "start";
      try { if (localStorage.getItem(`frontline:glass-start:${caseId}`) === "done") first = "home"; } catch {}
      setScreen(SCREENS.includes(hash) ? hash : first);
    };
    const timer = window.setTimeout(() => {
      sync();
      try { setSeen(Number(localStorage.getItem(`frontline:glass-seen:${caseId}`)) || 0); } catch {}
    }, 0);
    window.addEventListener("hashchange", sync);
    return () => { clearTimeout(timer); window.removeEventListener("hashchange", sync); };
  }, [caseId]);
  useEffect(() => {
    if (!modal) return;
    const onKey = (event: KeyboardEvent) => { if (event.key === "Escape") setModal(null); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [modal]);
  useEffect(() => {
    if (screen !== "talk") return;
    const timer = window.setTimeout(() => { if (main.current) main.current.scrollTop = main.current.scrollHeight; }, 0);
    return () => clearTimeout(timer);
  }, [screen, kase?.messages.length, kase?.awaiting]);
  const messages = kase ? councilMessages(kase) : [];
  const reports = kase ? scamReports(kase) : [];
  const newest = messages[0]?.seq ?? 0;
  const lastSeq = kase?.events.reduce((max, event) => Math.max(max, event.seq), 0) ?? 0;
  const effectiveSeen = seen > lastSeq ? 0 : seen;
  useEffect(() => {
    if (screen !== "messages" || newest <= effectiveSeen) return;
    const timer = window.setTimeout(() => {
      try { localStorage.setItem(`frontline:glass-seen:${caseId}`, String(newest)); } catch {}
      setSeen(newest);
    }, 0);
    return () => clearTimeout(timer);
  }, [caseId, screen, newest, effectiveSeen]);
  async function send(text: string) {
    const value = text.trim();
    if (!value || busy) return;
    setBusy(true); setError(null);
    const result = await postJson<unknown>("/api/agent/turn", { caseId, message: value, lang });
    if (result.ok) setMessage("");
    else { setMessage(value); setError(result.error?.toLowerCase().includes("busy") ? `${c.busy} ${result.error}` : result.error ?? t.sendFailed); }
    await refresh(); setBusy(false);
  }
  async function agree() {
    if (!kase || busy || !kase.drafts.length) return;
    setBusy(true); setError(null);
    const ids = kase.drafts.map((d) => d.id);
    const recorded = kase.consent && ids.length === kase.consent.draftIds.length && ids.every((id) => kase.consent?.draftIds.includes(id));
    const consent = recorded ? null : await postJson<Case>(`/api/cases/${encodeURIComponent(caseId)}/consent`, { draftIds: ids });
    const result = consent && !consent.ok ? consent : await postJson<Case>("/api/queue", { caseId });
    await refresh();
    if (result.ok) navigate("sent"); else setError(result.error ?? t.actionFailed);
    setBusy(false);
  }
  async function decline() {
    if (busy) return;
    setBusy(true); setError(null);
    const result = await postJson<Case>(`/api/cases/${encodeURIComponent(caseId)}/consent`, { decline: true });
    await refresh();
    if (result.ok) navigate("talk"); else setError(result.error ?? t.actionFailed);
    setBusy(false);
  }
  async function sendReport() {
    if (!report.trim() || busy) return;
    setBusy(true); setError(null);
    const result = await postJson<unknown>(`/api/cases/${encodeURIComponent(caseId)}/scam-report`, { text: report.trim() });
    if (result.ok) { setReport(""); setModal(null); setReportDone(true); await refresh(); }
    else setError(result.error ?? x.reportFailed);
    setBusy(false);
  }
  if (!kase) return <div className="glass-resident-scope"><div className={s.root}><div className={s.app}><main className={s.start}>{state.status === "missing" ? t.notFound : t.loading}</main></div></div></div>;
  const applies = Object.values(kase.skillResults).flatMap((r) => r.status === "applies" ? [r.action] : []);
  const own = selfHelpSteps(kase);
  const forCouncil = kase.drafts.length || applies.filter((d) => d.kind !== "self_help").length;
  const status = kase.outcomeLabel ?? ({ New: c.statusNew, Assessing: c.statusAssessing, "Awaiting response": c.statusWaiting, "Needs review": c.statusReview, "Action recorded": c.statusRecorded, Closed: c.statusClosed } as const)[kase.status];
  const statusColor = kase.status === "New" ? s.negative : kase.status === "Needs review" || kase.outcomeLabel?.startsWith("Referral received") ? s.positive : "";
  const date = kase.nextInstalmentDue ? dateString(kase.nextInstalmentDue, lang) : "";
  const navItems: Screen[] = ["home", "help", "talk", "sent", "more"];
  const navLabels = { home: c.home, help: c.help, talk: c.talk, sent: c.sent, more: c.more };
  const facts = residentFacts(t, kase.facts);
  const englishNotice = lang !== "en" && x.inEnglish;
  const header = <header className={s.header}><div className={s.top}><div className={s.brand}><span className={s.mark} aria-hidden="true" /><strong dir="ltr">{COUNCIL_NAME}</strong></div><button type="button" className={`${s.topButton} ${s.glass} ${s.bell}`} onClick={() => navigate("messages")} aria-label={x.inboxTitle}><Icon name="bell" />{screen !== "messages" && newest > effectiveSeen && <span className={s.dot} />}</button><button type="button" className={`${s.topButton} ${s.glass}`} onClick={() => setModal("language")} aria-label={t.language}><Icon name="globe" /><span>{lang.toUpperCase()}</span></button></div><div className={s.tags}><span className={s.glass}>{c.caseRef} <bdi>{sessionRef(caseId)}</bdi></span><span className={s.glass} dir="ltr">{SYNTHETIC_LABEL}</span>{kase.agentMode === "scripted" && <span className={s.glass} dir="ltr">{SCRIPTED_LABEL}</span>}</div></header>;
  return <div className="glass-resident-scope"><div className={s.root}><div className={`${s.app} ${lang === "ar" ? s.rtl : ""}`} dir={lang === "ar" ? "rtl" : "ltr"} lang={lang}>
    {header}
    <main ref={main} className={s.main} key={screen}>
      {screen === "start" && <div className={s.start}><p className={s.eyebrow}>{c.before}</p><h1 className={s.heading}>{c.start}</h1><p className={s.lead}>{c.intro}</p>{KEY_FOUR.map((i) => { const d = DISCLOSURES[lang][i]; return <article key={i} className={`${s.legalCard} ${s.glass}`}><h3>{d.title}</h3><p>{d.body}</p>{d.law && <p className={s.law}>{d.law}</p>}</article>; })}<button type="button" className={`${s.primary} ${s.wide}`} onClick={() => { try { localStorage.setItem(`frontline:glass-start:${caseId}`, "done"); } catch {} navigate("home"); }}>{c.continue}</button><button type="button" className={`${s.link} ${s.center}`} onClick={() => navigate("more")}>{c.readAll}</button></div>}
      {screen === "home" && <><div className={s.overview}><p className={s.eyebrow}>{c.overview}</p><h1 className={s.heading}>{c.headline}</h1><div className={s.cards} tabIndex={0} aria-label={c.overview}><article className={`${s.overviewCard} ${s.glass}`}><div className={s.cardTop}><span className={s.tile}><Icon name="home" /></span>{c.councilTax}</div><div className={s.status}><span className={`${s.statusDot} ${statusColor}`} /><span>{status}</span></div>{kase.outcomeLabel && lang !== "en" && <span className={s.meta}>{c.statusEnglish}</span>}<div className={s.cardLabel}><English lang={lang}>{kase.signal.note}</English></div><div className={s.amount}><strong dir="ltr">{hidden ? "£•••.••" : kase.signal.amountPence != null ? pounds(kase.signal.amountPence) : c.noAmount}</strong><button type="button" className={s.eye} onClick={() => setHidden(!hidden)} aria-label={hidden ? c.show : c.hide} aria-pressed={hidden}><Icon name="eye" /></button></div><div className={s.cardBottom}><div><small>{c.caseRef}</small><b dir="ltr">{sessionRef(caseId)}</b></div>{date && <div><small>{h.nextDue}</small><b>{date}</b></div>}</div></article>
        <article className={`${s.overviewCard} ${s.glass}`}><div className={s.cardTop}><span className={s.tile}><Icon name="help" /></span>{c.whatFound}</div><p className={s.cardLabel}>{c.thingsMayHelp}</p><div className={s.amount}><strong>{applies.length}</strong></div><div className={s.cardBottom}><div><small>{c.council}</small><b>{forCouncil}</b></div><div><small>{c.forYouToday}</small><b>{own.length}</b></div></div><a className={s.link} href="#help">{c.seeThem}</a></article></div><div className={s.pills}><button className={s.glass} type="button" onClick={() => navigate("talk")}>{c.tellUs}</button><button className={s.glass} type="button" onClick={() => navigate("messages")}>{c.messages}</button><button className={s.glass} type="button" onClick={() => navigate("more")} aria-label={c.more}><Icon name="more" /></button><button className={`${s.glass} ${s.plus}`} type="button" onClick={() => navigate("talk")} aria-label={c.add}><Icon name="plus" /></button></div></div>
        <section className={`${s.sheet} ${s.handle}`}><h2 className={s.sheetHead}>{c.yourCase}</h2><p className={s.group}>{c.fromTold}</p>{applies.length ? applies.map((d) => <button type="button" className={s.row} key={d.id} onClick={() => navigate("help")}><span className={s.tile}><Icon name="help" /></span><span className={s.rowMain}><span className={s.rowTitle} dir="ltr">{d.title}</span><span className={s.meta}>{c[d.kind]} · {d.sourceUrl ? `${c.rule} ${d.version} · ${new URL(d.sourceUrl).hostname}` : c.officer}{englishNotice && ` · ${englishNotice}`}</span></span><span className={s.rowValue}>{d.amountPence != null ? pounds(d.amountPence) : d.title.match(/\d+(?:\.\d+)?%/)?.[0] ?? c[d.kind]}<small className={d.kind === "self_help" ? s.own : ""}>{d.kind === "self_help" ? c.forYou : c.council}</small></span></button>) : <><p className={s.lead}>{c.empty}</p><button type="button" className={`${s.primary} ${s.wide}`} onClick={() => navigate("talk")}>{c.tellUs}</button></>}<p className={`${s.muted} ${s.spaced}`}>{c.nothingWithout}</p></section></>}
      {screen === "talk" && <div className={`${s.screen} ${s.handle}`}><p className={s.eyebrow}>{t.assistant}</p><h1 className={s.heading}>{c.talkTitle}</h1>{kase.messages.length === 0 && <div className={`${s.bubble} ${s.agent}`}>{openingLine(t, kase.signal.type)}</div>}{kase.messages.map((m) => <div key={m.seq}><div className={`${s.bubble} ${m.from === "resident" ? s.resident : s.agent}`} lang={m.lang} dir="auto">{m.text}</div>{m.from === "agent" && <ListenButton caseId={caseId} seq={m.seq} lang={lang} at={m.at} />}</div>)}{kase.awaiting === "resident_consent" && <div className={`${s.banner} ${s.glass}`}><p>{c.reviewBanner}</p><button type="button" className={`${s.primary} ${s.wide}`} onClick={() => navigate("help")}>{c.review}</button></div>}<div className={`${s.quick} ${s.spaced}`}>{quickRepliesFor(t, pendingQuestion(kase)).map((q) => <button key={q.send} type="button" disabled={busy} onClick={() => void send(q.send)}>{q.label}</button>)}</div>{speech.problem && <p className={s.muted} role="status">{c.micUnavailable}</p>}{busy && <p className={s.muted} role="status">{t.working}</p>}{error && <p className={s.error} role="alert" dir="auto">{error}</p>}</div>}
      {screen === "help" && <div className={`${s.screen} ${s.handle}`}><p className={s.eyebrow}>{c.yourCase}</p><h1 className={s.heading}>{kase.awaiting === "resident_consent" ? t.consentTitle : c.thingsMayHelp}</h1>{facts.length > 0 && <section className={s.spaced}><h2>{t.understoodTitle}</h2>{facts.map((f) => <div key={f.key} className={s.row}><div><p>{f.label}</p>{f.quote && <p className={s.meta} dir="auto">“{f.quote}”</p>}</div></div>)}</section>}<section className={s.spaced}><h2>{c.council}</h2>{(kase.drafts.length ? kase.drafts : applies.filter((d) => d.kind !== "self_help")).length ? <Drafts drafts={kase.drafts.length ? kase.drafts : applies.filter((d) => d.kind !== "self_help")} lang={lang} /> : <p className={s.lead}>{c.empty}</p>}</section><SelfHelp steps={own} lang={lang} />{kase.awaiting === "resident_consent" && <div className={s.spaced}><button type="button" className={`${s.primary} ${s.wide}`} disabled={busy || !kase.drafts.length} onClick={() => void agree()}>{c.sendCaseworker}</button><button type="button" className={`${s.outline} ${s.wide}`} disabled={busy} onClick={() => void decline()}>{t.notNow}</button><p className={s.muted}>{c.nothingWithout}</p>{error && <p className={s.error} role="alert" dir="auto">{error}</p>}</div>}</div>}
      {screen === "sent" && <div className={`${s.screen} ${s.handle}`}><h1 className={s.heading}>{c.sent}</h1>{kase.queue.length ? <><p className={s.lead} dir="auto">{kase.outcomeLabel}</p>{kase.outcomeLabel && englishNotice && <p className={s.muted}>{englishNotice}</p>}<h2 className={s.spaced}>{t.whatWasSent}</h2>{kase.queue.map((q) => <div className={s.row} key={q.id}><span className={s.tile}><Icon name="sent" /></span><div className={s.rowMain}><English lang={lang}><span className={s.rowTitle}>{q.draft.title}</span></English><span className={s.meta}>{q.state === "approved" ? t.itemReviewed : t.itemWaiting}</span></div></div>)}<SelfHelp steps={own} lang={lang} /><h2 className={s.spaced}>{x.nextTitle}</h2><p className={s.lead}>{t.tlReviewWaiting}</p><p className={s.lead}>{t.tlDecideNote}</p></> : <><p className={s.lead}>{c.noSent}</p><button type="button" className={`${s.primary} ${s.wide}`} onClick={() => navigate("talk")}>{c.talk}</button></>}</div>}
      {screen === "messages" && <div className={`${s.screen} ${s.handle}`}><h1 className={s.heading}>{x.inboxTitle}</h1><p className={s.lead}>{c.inApp}</p>{messages.length ? messages.map((m) => <div className={s.row} key={m.seq}><span className={s.tile}><Icon name="sent" /></span><div className={s.rowMain}><span className={s.rowTitle}>{x.inboxKinds[m.kind]}</span><English lang={lang}><p>{m.text}</p></English><span className={s.meta}>{m.sentBy ? x.inboxSentBy[m.sentBy] : ""} · {when(m.at, lang)}</span></div></div>) : <p className={`${s.lead} ${s.spaced}`}>{x.inboxEmpty}</p>}<button type="button" className={`${s.outline} ${s.wide}`} onClick={() => { setError(null); setModal("report"); }}>{c.report}</button>{reportDone && <p role="status" className={`${s.muted} ${s.spaced}`}>{c.reportDone}</p>}{reports.length > 0 && <section className={s.spaced}><h2>{c.reports}</h2>{reports.map((r) => <div className={s.row} key={r.seq}><div><p dir="auto">{r.text}</p><p className={s.meta}>{when(r.at, lang)}</p></div></div>)}</section>}</div>}
      {screen === "more" && <div className={`${s.screen} ${s.handle}`}><p className={s.eyebrow}>{c.yourCase}</p><h1 className={s.heading}>{c.more}</h1><div className={`${s.hub} ${s.glass}`}><button type="button" onClick={() => setModal("language")}>{x.changeLanguage}</button><a href="#accessibility" onClick={(e) => { e.preventDefault(); const details = document.getElementById("glass-accessibility") as HTMLDetailsElement | null; if (details) { details.open = true; details.scrollIntoView(); } }}>{c.accessibility}</a><a href={`/home/${encodeURIComponent(caseId)}`}>{h.navDashboard}</a><a href={`/resident/${encodeURIComponent(caseId)}`}>{h.navAssistant}</a><a href="/check">{h.navCheck}</a><button type="button" onClick={() => navigate("start")}>{c.start}</button></div><h2 className={s.spaced}>{c.important}</h2><div className={`${s.legal} ${s.glass}`}>{DISCLOSURES[lang].map((d, i) => <details key={i} id={i === 10 ? "glass-accessibility" : undefined}><summary>{d.title}</summary><div className={s.legalBody}><p>{d.body}</p>{d.law && <p className={`${s.law} ${s.spaced}`}>{d.law}</p>}</div></details>)}<p className={s.legalNote}>{DRAFT_NOTE[lang]}</p></div></div>}
    </main>
    {screen === "talk" && <div className={s.composer}><label className={s.srOnly} htmlFor="glass-reply">{t.placeholder}</label><textarea id="glass-reply" rows={1} value={message} disabled={busy} onChange={(e) => setMessage(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) { e.preventDefault(); void send(message); } }} placeholder={t.placeholder} dir="auto" />{speech.supported && <button className={s.circle} type="button" onClick={speech.listening ? speech.stop : speech.start} aria-label={speech.listening ? t.stopSpeak : t.speak} aria-pressed={speech.listening}><Icon name="mic" /></button>}<button className={`${s.circle} ${s.send}`} type="button" aria-label={t.send} disabled={busy || !message.trim()} onClick={() => void send(message)}><Icon name="arrow" /></button></div>}
    <div className={s.notice}>{SHORT_LINE[lang]}</div><nav className={s.nav} aria-label={t.progress}>{navItems.map((item) => <a href={`#${item}`} key={item} className={item === "talk" ? s.raised : ""} aria-current={screen === item ? "page" : undefined}><Icon name={item} /><span>{navLabels[item as keyof typeof navLabels]}</span></a>)}</nav>
    {modal && <div className={s.overlay} onClick={(e) => { if (e.target === e.currentTarget) setModal(null); }}><section className={s.modal} role="dialog" aria-modal="true" aria-label={modal === "language" ? x.changeLanguage : c.report}>{modal === "language" ? <><h2>{x.changeLanguage}</h2><div role="radiogroup" aria-label={t.language}>{LANGS.map((l) => <button type="button" className={s.langChoice} role="radio" aria-checked={lang === l.code} key={l.code} onClick={() => { chooseLang(l.code); setModal(null); }}>{l.label}</button>)}</div><button type="button" className={s.outline} onClick={() => setModal(null)}>{c.close}</button></> : <><h2>{c.report}</h2><label htmlFor="glass-report">{c.reportLabel}</label><textarea id="glass-report" value={report} maxLength={500} onChange={(e) => setReport(e.target.value)} />{error && <p className={s.error} role="alert" dir="auto">{error}</p>}<div className={s.modalRow}><button type="button" className={s.primary} disabled={busy || !report.trim()} onClick={() => void sendReport()}>{c.sendReport}</button><button type="button" className={s.outline} disabled={busy} onClick={() => setModal(null)}>{c.cancel}</button></div></>}</section></div>}
  </div></div></div>;
}
