"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import type { ActionDraft, Fact, FactKey, Facts, FactValue, Skill, SkillResult } from "@contracts/types";
import { skills } from "@/lib/skills";

const RULE = "border-[color:var(--hairline)]";
const CARD = `rounded-panel border ${RULE} bg-paper p-4`;

type Answer = FactValue | "unsure";
interface Question { key: FactKey | "missed"; ask: string; options: { label: string; value: Answer }[] }

const YES_NO_UNSURE = [
  { label: "Yes", value: true },
  { label: "No", value: false },
  { label: "Not sure", value: "unsure" as const },
];
const QUESTIONS: Question[] = [
  { key: "missed", ask: "Have you missed a council tax payment?", options: YES_NO_UNSURE.slice(0, 2) },
  { key: "liable_for_bill", ask: "Is the council tax bill in your name?", options: YES_NO_UNSURE },
  {
    key: "age_band",
    ask: "Have you reached State Pension age?",
    options: [
      { label: "Yes", value: "pension_age" },
      { label: "No", value: "working_age" },
      { label: "Not sure", value: "unsure" },
    ],
  },
  { key: "on_universal_credit", ask: "Do you get Universal Credit?", options: YES_NO_UNSURE },
  {
    key: "adults_in_home",
    ask: "How many adults (18 or over) live in your home, including you?",
    options: [
      { label: "Just me", value: 1 },
      { label: "Two", value: 2 },
      { label: "Three or more", value: 3 },
    ],
  },
  { key: "other_debts", ask: "Do you have other debts as well, such as rent, energy or a credit card?", options: YES_NO_UNSURE.slice(0, 2) },
];

// FAKE: Demo Council. The rules are the same tested skills the council's agent uses; nothing here is sent anywhere.
const HUB_SKILLS: Skill[] = skills.filter(
  (s) => s.subject === "household" && (s.councils === "any" || s.councils.includes("demo-oxford")),
);

function SourceLine({ skill }: { skill: Skill }) {
  return (
    <p className="mt-2 text-xs text-muted">
      rule {skill.version}
      {skill.sourceUrl ? (
        <>
          {" · "}
          <a href={skill.sourceUrl} target="_blank" rel="noreferrer" className="underline">
            source ↗
          </a>
        </>
      ) : (
        ". Officer discretion, no published rule"
      )}
    </p>
  );
}

export function HubApp() {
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
  }, [answers]);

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
    <div className="min-h-screen bg-paper-warm text-ink">
      <header className={`border-b ${RULE} bg-paper`}>
        <div className="mx-auto flex max-w-5xl flex-wrap items-baseline justify-between gap-x-6 gap-y-1 px-4 py-3">
          <div className="flex items-baseline gap-3">
            <span className="text-lg font-medium">Frontline Commons</span>
            <span className="font-mono text-[11px] uppercase tracking-wider text-muted">Demo Council</span>
          </div>
          <nav className="flex gap-4 text-sm">
            <Link href="/commons/loops" className="underline">
              For street businesses: debts that cancel
            </Link>
            <Link href="/console?role=caseworker" className="underline">
              Council console
            </Link>
          </nav>
        </div>
      </header>

      <main className="mx-auto max-w-5xl px-4 py-6">
        <h1 className="text-2xl font-medium leading-tight">Sort it yourself, before it becomes a missed payment</h1>
        <p className="mt-2 max-w-3xl text-base">
          Six questions. We check your answers against the same published rules the council&rsquo;s own agent uses, and tell you
          what you can do yourself today and what needs a decision from the council. No call, no queue.
        </p>
        <p className="mt-1 text-xs text-muted">
          Synthetic demo for Demo Council. This checks rules; it does not decide anything, and nothing you enter is stored or sent.
        </p>

        <div className="mt-6 grid gap-6 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
          <section className="min-w-0 space-y-3">
            {QUESTIONS.map((q) => (
              <div key={q.key} role="group" aria-label={q.ask} className={`${CARD} min-w-0`}>
                <p className="mb-2 text-sm font-medium">{q.ask}</p>
                <div className="flex flex-wrap gap-2">
                  {q.options.map((o) => (
                    <button
                      key={o.label}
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
              Start again
            </button>
          </section>

          <section aria-live="polite" className="min-w-0 space-y-4">
            {!done ? (
              <p className={`${CARD} text-sm text-muted`}>
                Answer the questions and your plan appears here. {HUB_SKILLS.length} rules are checked each time.
              </p>
            ) : (
              <>
                <div className={`${CARD} border-ink`}>
                  <p className="text-base font-medium">Your plan</p>
                  <p className="mt-1 text-sm">
                    {HUB_SKILLS.length} rules checked.{" "}
                    <span className="font-mono">{own.length}</span> you can do yourself today,{" "}
                    <span className="font-mono">{council.length}</span> need one decision from the council,{" "}
                    <span className="font-mono">{person.length}</span> need a person to look.
                  </p>
                  <p className="mt-1 text-xs text-muted">
                    None of this took a call to the council. The council only sees what you choose to send it.
                  </p>
                </div>

                {own.length > 0 && (
                  <div>
                    <h2 className="mb-2 text-sm font-medium">Do it yourself today</h2>
                    <ul className="space-y-2">
                      {own.map(({ skill, action }) => (
                        <li key={action.id} className={CARD}>
                          <p className="text-sm font-medium">{action.title}</p>
                          <p className="mt-1 text-sm">{action.body}</p>
                          <SourceLine skill={skill} />
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                {council.length > 0 && (
                  <div>
                    <h2 className="mb-2 text-sm font-medium">Needs one decision from the council</h2>
                    <ul className="space-y-2">
                      {council.map(({ skill, action }) => (
                        <li key={action.id} className={CARD}>
                          <p className="text-sm font-medium">{action.title}</p>
                          <p className="mt-1 text-sm">What the council would be asked: {action.body}</p>
                          <SourceLine skill={skill} />
                          <button onClick={() => copy(action)} className={`mt-2 min-h-11 rounded-panel border ${RULE} px-4 text-sm`}>
                            {copied === action.id ? "Copied" : "Copy this request"}
                          </button>
                        </li>
                      ))}
                    </ul>
                    <p className="mt-2 text-xs text-muted">
                      The council decides. If the council has already messaged you, reply there and its agent will prepare
                      these for you.
                    </p>
                  </div>
                )}

                {person.length > 0 && (
                  <div>
                    <h2 className="mb-2 text-sm font-medium">A person should look at this</h2>
                    <ul className="space-y-2">
                      {person.map(({ skill, result }) => (
                        <li key={skill.id} className={CARD}>
                          <p className="text-sm font-medium">{skill.title}</p>
                          <p className="mt-1 text-sm">
                            {result.status === "needs_review" ? result.why : "One of your answers was “not sure”, so this rule could not be checked."}
                          </p>
                          <SourceLine skill={skill} />
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                {none.length > 0 && (
                  <details className={CARD}>
                    <summary className="cursor-pointer text-sm">Checked, and does not apply ({none.length})</summary>
                    <ul className="mt-2 space-y-2">
                      {none.map(({ skill, result }) => (
                        <li key={skill.id} className="text-sm">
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
