"use client";

import { useMemo, useState } from "react";
import type { ActionDraft, Fact, FactKey, Facts, FactValue, Skill, SkillResult } from "@contracts/types";
import { skills } from "@/lib/skills";
import { useChosenLang } from "@/app/resident/useLang";
import { DEMO_CASE, ResidentNav } from "../home/ResidentNav";
import { COPY, type CheckCopy } from "./copy";

const RULE = "border-[color:var(--hairline)]";
const CARD = `rounded-panel border ${RULE} bg-paper p-4`;

type Answer = FactValue | "unsure";
interface Question { key: FactKey | "missed"; ask: string; options: { label: string; value: Answer }[] }

// The six questions, worded in the chosen language. Keys and values are the facts the skills read.
function questions(c: CheckCopy): Question[] {
  const yesNoUnsure = [
    { label: c.yes, value: true },
    { label: c.no, value: false },
    { label: c.notSure, value: "unsure" as const },
  ];
  return [
    { key: "missed", ask: c.missed, options: yesNoUnsure.slice(0, 2) },
    { key: "liable_for_bill", ask: c.liable, options: yesNoUnsure },
    {
      key: "age_band",
      ask: c.age,
      options: [
        { label: c.yes, value: "pension_age" },
        { label: c.no, value: "working_age" },
        { label: c.notSure, value: "unsure" },
      ],
    },
    { key: "on_universal_credit", ask: c.uc, options: yesNoUnsure },
    {
      key: "adults_in_home",
      ask: c.adults,
      options: [
        { label: c.justMe, value: 1 },
        { label: c.two, value: 2 },
        { label: c.threeOrMore, value: 3 },
      ],
    },
    { key: "other_debts", ask: c.debts, options: yesNoUnsure.slice(0, 2) },
  ];
}

// FAKE: Demo Council. The rules are the same tested skills the council's agent uses; nothing here is sent anywhere.
const HUB_SKILLS: Skill[] = skills.filter(
  (s) => s.subject === "household" && (s.councils === "any" || s.councils.includes("demo-oxford")),
);

function SourceLine({ skill, c }: { skill: Skill; c: CheckCopy }) {
  return (
    <p className="mt-2 text-xs text-muted">
      {c.rule} {skill.version}
      {skill.sourceUrl ? (
        <>
          {" · "}
          <a href={skill.sourceUrl} target="_blank" rel="noreferrer" className="underline">
            {c.source} ↗
          </a>
        </>
      ) : (
        c.discretion
      )}
    </p>
  );
}

export function CheckApp() {
  // The same language choice as the dashboard and the assistant.
  const [chosen] = useChosenLang(DEMO_CASE);
  const lang = chosen ?? "en";
  const c = COPY[lang];
  const QUESTIONS = useMemo(() => questions(c), [c]);
  // Rule text comes from the skills in English; in another language it is set left-to-right and labelled.
  const english = lang === "en" ? {} : ({ dir: "ltr", lang: "en" } as const);
  const [answers, setAnswers] = useState<Partial<Record<Question["key"], Answer>>>({});
  const [copied, setCopied] = useState<string | null>(null);
  const done = QUESTIONS.every((q) => answers[q.key] !== undefined);

  const results = useMemo(() => {
    const facts: Facts = {};
    for (const q of QUESTIONS) {
      const value = answers[q.key];
      if (q.key === "missed" || value === undefined) continue;
      facts[q.key] = { key: q.key, value, status: "confirmed", source: "resident" } satisfies Fact;
    }
    const ctx = {
      caseId: "hub",
      signal: {
        id: "hub",
        type: answers.missed === true ? ("missed_council_tax_instalment" as const) : ("payroll_shortfall_forecast" as const),
        occurredAt: new Date(0).toISOString(),
        note: "Self-check in the hub",
      },
    };
    return HUB_SKILLS.map((skill) => ({ skill, result: skill.check(facts, ctx) as SkillResult }));
  }, [answers, QUESTIONS]);

  const applies = results.flatMap(({ skill, result }) => (result.status === "applies" ? [{ skill, action: result.action }] : []));
  const own = applies.filter((r) => r.action.kind === "self_help");
  const council = applies.filter((r) => r.action.kind !== "self_help");
  const person = results.filter((r) => r.result.status === "needs_review" || r.result.status === "needs_fact");
  const none = results.filter((r) => r.result.status === "does_not_apply");

  async function copy(action: ActionDraft) {
    await navigator.clipboard.writeText(`${action.title}\n\n${action.body}`).catch(() => {});
    setCopied(action.id);
  }

  return (
    <div lang={lang} dir={lang === "ar" ? "rtl" : "ltr"} className="min-h-screen bg-paper-warm text-ink">
      <header className={`border-b ${RULE} bg-paper`}>
        <div className="mx-auto flex max-w-5xl flex-wrap items-baseline justify-between gap-x-6 gap-y-1 px-4 py-3">
          <div className="flex items-baseline gap-3">
            <span className="text-lg font-medium">Frontline</span>
            <span className="font-mono text-[11px] uppercase tracking-wider text-muted">Demo Council</span>
          </div>
          <ResidentNav current="check" />
        </div>
      </header>

      <main className="mx-auto max-w-5xl px-4 py-6">
        <h1 className="text-2xl font-medium leading-tight">{c.title}</h1>
        <p className="mt-2 max-w-3xl text-base">{c.intro}</p>
        <p className="mt-1 text-xs text-muted">
          {c.note} {c.english}
        </p>

        <div className="mt-6 grid gap-6 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
          <section className="min-w-0 space-y-3">
            {QUESTIONS.map((q) => (
              <div key={q.key} role="group" aria-label={q.ask} className={`${CARD} min-w-0`}>
                <p className="mb-2 text-sm font-medium">{q.ask}</p>
                <div className="flex flex-wrap gap-2">
                  {q.options.map((o) => (
                    <button
                      key={String(o.value)}
                      aria-pressed={answers[q.key] === o.value}
                      onClick={() => setAnswers((a) => ({ ...a, [q.key]: o.value }))}
                      className={`min-h-11 rounded-panel border px-4 text-sm ${
                        answers[q.key] === o.value ? "border-ink bg-ink text-paper" : `${RULE} bg-paper`
                      }`}
                    >
                      {o.label}
                    </button>
                  ))}
                </div>
              </div>
            ))}
            <button onClick={() => setAnswers({})} className="text-sm underline">
              {c.startAgain}
            </button>
          </section>

          <section aria-live="polite" className="min-w-0 space-y-4">
            {!done ? (
              <p className={`${CARD} text-sm text-muted`}>{c.waiting(HUB_SKILLS.length)}</p>
            ) : (
              <>
                <div className={`${CARD} border-ink`}>
                  <p className="text-base font-medium">{c.planTitle}</p>
                  <p className="mt-1 text-sm">{c.summary(HUB_SKILLS.length, own.length, council.length, person.length)}</p>
                  <p className="mt-1 text-xs text-muted">{c.planNote}</p>
                </div>

                {own.length > 0 && (
                  <div>
                    <h2 className="mb-2 text-sm font-medium">{c.ownHeading}</h2>
                    <ul className="space-y-2">
                      {own.map(({ skill, action }) => (
                        <li key={action.id} className={CARD}>
                          <p className="text-sm font-medium" {...english}>{action.title}</p>
                          <p className="mt-1 text-sm" {...english}>{action.body}</p>
                          <SourceLine skill={skill} c={c} />
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                {council.length > 0 && (
                  <div>
                    <h2 className="mb-2 text-sm font-medium">{c.councilHeading}</h2>
                    <ul className="space-y-2">
                      {council.map(({ skill, action }) => (
                        <li key={action.id} className={CARD}>
                          <p className="text-sm font-medium" {...english}>{action.title}</p>
                          <p className="mt-1 text-sm">{c.asked}</p>
                          <p className="mt-1 text-sm" {...english}>{action.body}</p>
                          <SourceLine skill={skill} c={c} />
                          <button onClick={() => copy(action)} className={`mt-2 min-h-11 rounded-panel border ${RULE} px-4 text-sm`}>
                            {copied === action.id ? c.copied : c.copy}
                          </button>
                        </li>
                      ))}
                    </ul>
                    <p className="mt-2 text-xs text-muted">{c.councilNote}</p>
                  </div>
                )}

                {person.length > 0 && (
                  <div>
                    <h2 className="mb-2 text-sm font-medium">{c.personHeading}</h2>
                    <ul className="space-y-2">
                      {person.map(({ skill, result }) => (
                        <li key={skill.id} className={CARD}>
                          <p className="text-sm font-medium" {...english}>{skill.title}</p>
                          {result.status === "needs_review" ? (
                            <p className="mt-1 text-sm" {...english}>{result.why}</p>
                          ) : (
                            <p className="mt-1 text-sm">{c.unsure}</p>
                          )}
                          <SourceLine skill={skill} c={c} />
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                {none.length > 0 && (
                  <details className={CARD}>
                    <summary className="cursor-pointer text-sm">{c.none(none.length)}</summary>
                    <ul className="mt-2 space-y-2">
                      {none.map(({ skill, result }) => (
                        <li key={skill.id} className="text-sm" {...english}>
                          <span className="font-medium">{skill.title}.</span>{" "}
                          {result.status === "does_not_apply" ? result.why : ""}
                        </li>
                      ))}
                    </ul>
                  </details>
                )}
              </>
            )}
          </section>
        </div>
      </main>
    </div>
  );
}
