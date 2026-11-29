"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import type { CaseStatus, CaseSummary } from "@contracts/types";
import { STATUS_LABEL } from "@/components/StatusTag";
import { CityMap } from "../console/map/CityMap";
import { Reveal } from "./Reveal";
import "./landing.css";

const COLUMN = 760; // px, the hero text column the live street sits beside
const WIDE = "(min-width: 1100px)";
const subscribeWide = (onChange: () => void) => {
  const mq = matchMedia(WIDE);
  mq.addEventListener("change", onChange);
  return () => mq.removeEventListener("change", onChange);
};

// One count per on-screen status label, in the order a case moves through them.
const STAGES: CaseStatus[] = ["New", "Assessing", "Needs review", "Action recorded"];
const stageOf = (s: CaseStatus): CaseStatus =>
  s === "Awaiting response" ? "Assessing" : s === "Closed" ? "Action recorded" : s;

// What a council is short of, in three sourced figures. Each page was read on 29 Nov 2026.
const PROOF = [
  {
    heading: "Time",
    figure: "63 days",
    text: "The least a household will get after a first missed payment before it can lose the right to pay by instalments, under reforms the government has announced. That window is where Frontline works.",
    source: "MHCLG, council tax administration: government response",
    href: "https://www.gov.uk/government/consultations/modernising-and-improving-the-administration-of-council-tax/outcome/modernising-and-improving-the-administration-of-council-tax-government-response",
  },
  {
    heading: "Money",
    figure: "£7.4bn",
    text: "Council tax still outstanding in England at 31 March 2026, up £782 million in a year.",
    source: "MHCLG collection rates, 2025 to 2026",
    href: "https://www.gov.uk/government/statistics/collection-rates-for-council-tax-and-non-domestic-rates-in-england-2025-to-2026/collection-rates-for-council-tax-and-non-domestic-rates-in-england-2025-to-2026",
  },
  {
    heading: "Resources",
    figure: "£842m",
    text: "A year, from April 2026: the Crisis and Resilience Fund that councils in England get for preventative support as well as crisis help.",
    source: "Local Government Association, 31 Oct 2025",
    href: "https://www.local.gov.uk/about/news/councils-england-react-plans-new-local-crisis-and-resilience-fund",
  },
];

// One rules engine, and every finding leaves it one of three ways.
const EXITS = [
  { name: "Do it yourself today", text: "A step with the official provider and its link. Nothing goes to the council." },
  { name: "One council decision", text: "A finished draft, with the published rule it rests on where there is one, sent only if the resident agrees." },
  { name: "A person now", text: "Anything unclear or urgent goes straight to a caseworker." },
];

const STEPS = [
  {
    name: "Understand",
    text: "The resident says what happened in English, Spanish or Arabic. Every fact the agent records stays tied to their own words.",
  },
  {
    name: "Find",
    text: "The agent checks each route it has a rule for: Council Tax Reduction, the single-person discount, a payment arrangement, a Pension Credit check, free debt advice and cheaper broadband. Each result shows its rule version and public source; the payment arrangement is officer discretion and says so.",
  },
  {
    name: "Hand over",
    text: "The resident leaves with a plan. What needs the council goes to a caseworker as one case with every drafted item, and only if the resident agrees. The council decides.",
  },
];

const REAL = [
  "The rules: Oxford's published Council Tax Reduction page, GOV.UK for the single-person discount, Pension Credit and free debt advice, and Ofcom for cheaper broadband, each linked beside the result.",
  "The agent's tool loop, with refusals enforced on the server and tested.",
  "Consent: nothing reaches the caseworker's queue until the resident agrees.",
  "The street: building outlines, roads and street names from OpenStreetMap.",
];
const SIMULATED = [
  "Every household, signal, amount and due date. Demo Council is not a real council.",
  "The twelve simulation households and everything they say.",
  "The referral: it is written to an internal queue, not sent to a council.",
  "Building heights on the map, which follow footprint size.",
  "Messages from the council: they appear in the app only. No text or email is sent, and the reminder schedule is simulated.",
  "The businesses, invoices and owners' agreement in the Commons debt loops.",
  "The conversation, whenever the live model is unavailable: it falls back to scripted pattern matching, and the console labels it Scripted mode.",
];

const CTA = "flex min-h-12 items-center justify-center rounded-panel px-6 text-base font-medium";
const LABEL = "font-mono text-xs uppercase tracking-[0.14em]";

export function Landing({ initial }: { initial: CaseSummary[] }) {
  const router = useRouter();
  const [cases, setCases] = useState(initial);
  const [noMap, setNoMap] = useState(false);
  // The 3D street is for a desk or a projector. A phone gets the page without it.
  const wide = useSyncExternalStore(subscribeWide, () => matchMedia(WIDE).matches, () => false);

  useEffect(() => {
    let cancelled = false;
    const t = setInterval(async () => {
      try {
        const res = await fetch("/api/cases", { cache: "no-store" });
        if (res.ok && !cancelled) setCases(((await res.json()) as { cases: CaseSummary[] }).cases);
      } catch {
        // keep the last list; the next poll tries again
      }
    }, 2000);
    return () => {
      cancelled = true;
      clearInterval(t);
    };
  }, []);

  const first = cases.find((c) => c.subject === "household") ?? cases[0];
  // The three screens, in the order they are shown: the resident's dashboard, the assistant, the council's console.
  const doors = (
    <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap">
      {first && (
        <Link href={`/home/${first.id}`} className={`${CTA} bg-accent text-ink`}>
          Resident dashboard
        </Link>
      )}
      {first && (
        <Link href={`/resident/${first.id}`} className={`${CTA} border border-[color:var(--hairline)]`}>
          Assistant
        </Link>
      )}
      <Link href="/console?role=caseworker" className={`${CTA} border border-[color:var(--hairline)]`}>
        Council console
      </Link>
    </div>
  );
  const screens = [
    {
      name: "Resident dashboard",
      href: first ? `/home/${first.id}` : "/",
      text: "One screen for the resident: where things stand, the next instalment, messages from the council, their plan, and one tap to the assistant.",
    },
    {
      name: "Assistant",
      href: first ? `/resident/${first.id}` : "/",
      text: "The conversation, in the resident's own language: what happened, the help the rules allow, and their agreement before anything is sent.",
    },
    {
      name: "Council console",
      href: "/console?role=caseworker",
      text: "The street and every case with its evidence, messages to residents, and one finished case to approve.",
    },
  ];

  return (
    <div className="w-full">
      <div className="scroll-line fixed inset-x-0 top-0 z-30 h-0.5 bg-accent" />

      {/* HERO */}
      <section data-surface="ink" className="relative flex min-h-screen w-full">
        {wide && !noMap && (
          <div className="absolute inset-0 flex">
            <CityMap
              cases={cases}
              selectedId=""
              onSelect={() => router.push("/console?role=caseworker")}
              onFail={() => setNoMap(true)}
              inset={{ left: COLUMN }}
            />
          </div>
        )}
        <div
          className="relative z-10 flex w-full flex-col justify-between gap-10 border-[color:var(--hairline)] bg-ink px-6 py-8 sm:px-12 min-[1100px]:border-r"
          style={wide ? { width: COLUMN } : undefined}
        >
          <header className="rise flex items-center justify-between">
            <span className="text-lg font-medium">Frontline</span>
            <span className={`${LABEL} hidden text-muted sm:inline`}>Prototype with synthetic households</span>
          </header>

          <div>
            <p className={`rise ${LABEL} text-accent`} style={{ animationDelay: "80ms" }}>An AI caseworker for money emergencies</p>
            <h1 className="mt-5 text-[clamp(1.75rem,2.9vw,3rem)] font-medium leading-[1.12] tracking-[-0.015em]">
              <span className="rise block" style={{ animationDelay: "160ms" }}>
                When a council tax payment is missed, Frontline talks to the resident, finds every kind of help the rules
                allow, and hands the council a finished case to approve.
              </span>
              <span className="rise mt-4 block text-accent" style={{ animationDelay: "320ms" }}>
                Residents get one dashboard; the council gets one console.
              </span>
            </h1>
            <div className="rise mt-8" style={{ animationDelay: "560ms" }}>{doors}</div>
          </div>

          <div className="rise" style={{ animationDelay: "700ms" }}>
            <p className={`${LABEL} text-muted`}>Live from the demo street</p>
            <dl className="mt-3 grid grid-cols-2 gap-x-6 gap-y-4 sm:grid-cols-4">
              {STAGES.map((stage) => {
                // "Missed payment" counts missed instalments only; a case flagged by a payroll forecast is not one.
                const n = cases.filter((c) => stageOf(c.status) === stage && (stage !== "New" || c.signal.type === "missed_council_tax_instalment")).length;
                return (
                  <div key={stage} className="border-t border-[color:var(--hairline)] pt-3">
                    {/* keyed by the number, so it lands again each time the stored count changes */}
                    <dd key={n} className="fact-land font-mono text-2xl leading-[1.2]">{n}</dd>
                    <dt className="text-xs text-muted">{STATUS_LABEL[stage]}</dt>
                  </div>
                );
              })}
            </dl>
          </div>
        </div>
      </section>

      {/* THREE SCREENS */}
      <section data-surface="ink" className="border-t border-[color:var(--hairline)] px-6 py-20 sm:px-12 sm:py-28">
        <div className="mx-auto max-w-[1200px]">
          <Reveal>
            <p className={`${LABEL} text-accent`}>One product, three screens</p>
            <h2 className="mt-4 max-w-[46rem] text-[clamp(1.75rem,3vw,2.75rem)] font-medium leading-[1.12] tracking-[-0.01em]">
              In the order we show them.
            </h2>
          </Reveal>
          <ol className="mt-14 grid gap-6 md:grid-cols-3">
            {screens.map((screen, i) => (
              <li key={screen.name}>
                <Reveal delay={i * 140} className="flex h-full flex-col justify-between gap-8 rounded-panel border border-[color:var(--hairline)] p-6 sm:p-8">
                  <div>
                    <p className="font-mono text-sm text-accent">0{i + 1}</p>
                    <h3 className="mt-2 text-2xl font-medium leading-[1.2]">{screen.name}</h3>
                    <p className="mt-3 text-base leading-[1.5] text-muted">{screen.text}</p>
                  </div>
                  <div className="flex">
                    <Link href={screen.href} className={`${CTA} ${i === 0 ? "bg-accent text-ink" : "border border-[color:var(--hairline)]"}`}>
                      Open
                    </Link>
                  </div>
                </Reveal>
              </li>
            ))}
          </ol>
          <Reveal className="mt-6 grid gap-6 md:grid-cols-2">
            <Link href="/check" className="block rounded-panel border border-[color:var(--hairline)] p-6 hover:border-accent">
              <span className="text-lg font-medium">Check what help applies</span>
              <span className="mt-1 block text-sm leading-[1.5] text-muted">
                Six questions against the same rules, before anything is missed. Nothing is stored or sent.
              </span>
            </Link>
            <Link href="/commons" className="block rounded-panel border border-[color:var(--hairline)] p-6 hover:border-accent">
              <span className="text-lg font-medium">Community</span>
              <span className="mt-1 block text-sm leading-[1.5] text-muted">
                One resident reports a suspicious message, a caseworker confirms it with one click, and every resident is
                warned in the app.
              </span>
            </Link>
          </Reveal>
          <Reveal className="mt-16">
            <p className={`${LABEL} text-muted`}>Every finding ends one of three ways</p>
            <ol className="mt-4 grid gap-8 md:grid-cols-3">
              {EXITS.map((e, i) => (
                <li key={e.name} className="border-t border-accent pt-4">
                  <p className="font-mono text-sm text-accent">0{i + 1}</p>
                  <h3 className="mt-1 text-lg font-medium">{e.name}</h3>
                  <p className="mt-2 text-sm leading-[1.5] text-muted">{e.text}</p>
                </li>
              ))}
            </ol>
          </Reveal>
        </div>
      </section>

      {/* PROOF */}
      <section className="bg-paper-warm px-6 py-20 text-ink sm:px-12 sm:py-28">
        <div className="mx-auto max-w-[1200px]">
          <Reveal>
            <p className={`${LABEL} text-accent`}>What a council is short of</p>
            <h2 className="mt-4 max-w-[46rem] text-[clamp(1.75rem,3vw,2.75rem)] font-medium leading-[1.12] tracking-[-0.01em]">
              The council already knows when a payment is missed. What goes out today is a reminder notice about that one debt.
            </h2>
          </Reveal>
          <div className="mt-14 grid gap-10 md:grid-cols-3">
            {PROOF.map((p, i) => (
              <Reveal key={p.figure} delay={i * 120} className="border-t border-[color:var(--hairline)] pt-5">
                <p className={`${LABEL} mb-3 text-accent`}>{p.heading}</p>
                <p className="font-mono text-[clamp(2.5rem,4.6vw,4.25rem)] leading-[1.05] tracking-[-0.02em]">{p.figure}</p>
                <p className="mt-3 text-base leading-[1.45]">{p.text}</p>
                <a href={p.href} target="_blank" rel="noreferrer" className="mt-3 inline-block text-xs text-muted underline hover:no-underline">
                  {p.source} ↗
                </a>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* HOW IT WORKS */}
      <section data-surface="ink" className="px-6 py-20 sm:px-12 sm:py-28">
        <div className="mx-auto max-w-[1200px]">
          <Reveal>
            <p className={`${LABEL} text-accent`}>How it works</p>
            <h2 className="mt-4 max-w-[46rem] text-[clamp(1.75rem,3vw,2.75rem)] font-medium leading-[1.12] tracking-[-0.01em]">
              A form asks about one benefit. Frontline listens for every route it has a rule for.
            </h2>
          </Reveal>
          <ol className="mt-14 grid gap-10 md:grid-cols-3">
            {STEPS.map((s, i) => (
              <li key={s.name}>
                <Reveal delay={i * 140} className="border-t border-accent pt-5">
                  <p className="font-mono text-sm text-accent">0{i + 1}</p>
                  <h3 className="mt-2 text-xl font-medium">{s.name}</h3>
                  <p className="mt-3 text-base leading-[1.5] text-muted">{s.text}</p>
                </Reveal>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* REAL AND SIMULATED */}
      <section data-surface="ink" className="border-t border-[color:var(--hairline)] px-6 py-20 sm:px-12 sm:py-28">
        <div className="mx-auto max-w-[1200px]">
          <Reveal>
            <p className={`${LABEL} text-accent`}>What you are looking at</p>
            <h2 className="mt-4 max-w-[46rem] text-[clamp(1.75rem,3vw,2.75rem)] font-medium leading-[1.12] tracking-[-0.01em]">
              Real published rules, on invented households.
            </h2>
          </Reveal>
          <div className="mt-14 grid gap-12 md:grid-cols-2">
            {[
              { title: "Real in this prototype", items: REAL },
              { title: "Simulated", items: SIMULATED },
            ].map((col, i) => (
              <Reveal key={col.title} delay={i * 140}>
                <h3 className={`${LABEL} text-muted`}>{col.title}</h3>
                <ul className="mt-4">
                  {col.items.map((item) => (
                    <li key={item} className="border-t border-[color:var(--hairline)] py-4 text-base leading-[1.45]">{item}</li>
                  ))}
                </ul>
              </Reveal>
            ))}
          </div>

          <Reveal className="mt-16 max-w-[52rem]">
            <h3 className={`${LABEL} text-muted`}>How it was built</h3>
            <p className="mt-4 text-base leading-[1.5]">
              In one day, by four people each working with an AI coding agent from one shared task board; about half
              of the commits carry a Devin co-author line. One council rule, Cambridge&apos;s Council Tax Reduction route, was
              written with its tests by a fresh Devin session from the council&apos;s public page. It ships switched off,
              because no person has reviewed it; the diff, test output and run record are in the repository under{" "}
              <span className="font-mono text-sm">devin/ctr-cambridge</span>.
            </p>
          </Reveal>

          <Reveal className="mt-20 flex flex-col items-start gap-6 border-t border-[color:var(--hairline)] pt-10 md:flex-row md:items-center md:justify-between">
            <p className="max-w-[34rem] text-xl font-medium leading-[1.25]">See one case go from a missed payment to a caseworker&apos;s desk.</p>
            {doors}
          </Reveal>
          <p className="mt-10 text-xs text-muted">
            Synthetic cases on a real map. No real household or business is shown. Map data © OpenStreetMap contributors.
          </p>
        </div>
      </section>
    </div>
  );
}
