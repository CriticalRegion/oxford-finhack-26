"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { clearLoop, findLoops, netPositions, type Debt, type Loop } from "@/lib/commons/netting";
import { STREET_BUSINESSES, STREET_INVOICES } from "@/lib/commons/seed";

const RULE = "border-[color:var(--hairline)]";
const BAR = `flex h-7 shrink-0 items-center justify-between gap-4 border-b ${RULE} bg-ink-raise px-4 font-mono text-[11px] uppercase tracking-wider text-muted`;
const pounds = (pence: number) =>
  `${pence < 0 ? "-" : ""}£${(Math.abs(pence) / 100).toLocaleString("en-GB", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
const total = (debts: Debt[]) => debts.reduce((sum, d) => sum + d.amountPence, 0);
const name = (id: string) => STREET_BUSINESSES[id] ?? id;
const loopKey = (l: Loop) => `${l.members.join(">")}:${l.amountPence}`;
const loopText = (l: Loop) => [...l.members, l.members[0]].map(name).join(" → ");

const IDS = Object.keys(STREET_BUSINESSES);
const SPOT = Object.fromEntries(
  IDS.map((id, i) => {
    const a = (i / IDS.length) * Math.PI * 2 - Math.PI / 2;
    return [id, { x: Math.round(360 + Math.cos(a) * 250), y: Math.round(310 + Math.sin(a) * 230) }];
  }),
);

function Tick({ label, value, accent }: { label: string; value: string; accent?: boolean }) {
  return (
    <div className={`flex min-w-0 flex-1 flex-col justify-center border-r ${RULE} px-4`}>
      <dt className="truncate text-[11px] uppercase tracking-wider text-muted">{label}</dt>
      <dd className={`text-lg leading-tight ${accent ? "text-accent" : ""}`}>{value}</dd>
    </div>
  );
}

export function CommonsApp() {
  const [debts, setDebts] = useState<Debt[]>(STREET_INVOICES);
  const [agreed, setAgreed] = useState<string[]>([]);
  const [cleared, setCleared] = useState<Loop[]>([]);

  const loops = useMemo(() => findLoops(debts).loops, [debts]);
  const inLoop = new Set(loops.flatMap((l) => l.members.map((from, i) => `${from}>${l.members[(i + 1) % l.members.length]}`)));
  const edges = useMemo(() => {
    const sum = new Map<string, number>();
    for (const d of debts) sum.set(`${d.from}>${d.to}`, (sum.get(`${d.from}>${d.to}`) ?? 0) + d.amountPence);
    return [...sum].map(([key, amountPence]) => ({ key, from: key.split(">")[0], to: key.split(">")[1], amountPence }));
  }, [debts]);
  const before = netPositions(STREET_INVOICES);
  const now = netPositions(debts);
  const startTotal = total(STREET_INVOICES);
  const unchanged = IDS.every((id) => (before[id] ?? 0) === (now[id] ?? 0));

  function clear(loop: Loop) {
    setDebts((d) => clearLoop(d, loop));
    setCleared((c) => [...c, loop]);
  }
  function reset() {
    setDebts(STREET_INVOICES);
    setAgreed([]);
    setCleared([]);
  }

  return (
    <div data-surface="ink" className="flex h-screen w-screen flex-col overflow-hidden text-paper">
      <header className={`shrink-0 border-b ${RULE}`}>
        <div className="flex h-12 items-stretch">
          <div className={`flex w-[280px] shrink-0 items-baseline gap-3 border-r ${RULE} px-4 pt-2.5`}>
            <span className="text-lg font-medium">Frontline</span>
            <span className="font-mono text-[11px] uppercase tracking-wider text-muted">Commons</span>
          </div>
          <dl className="flex min-w-0 flex-1 items-stretch font-mono">
            <Tick label="Unpaid invoices on the street" value={pounds(startTotal)} />
            <Tick label="Cleared in loops" value={pounds(startTotal - total(debts))} accent />
            <Tick label="Money moved" value={pounds(0)} />
            <Tick label="Still owed" value={pounds(total(debts))} />
            <Tick label="Net positions" value={unchanged ? "unchanged" : "CHANGED"} />
          </dl>
          <Link href="/commons" className={`flex items-center border-l ${RULE} px-4 font-mono text-[11px] uppercase tracking-wider text-muted underline`}>
            Commons
          </Link>
          <Link href="/console?role=caseworker" className={`flex items-center border-l ${RULE} px-4 font-mono text-[11px] uppercase tracking-wider text-muted underline`}>
            Console
          </Link>
        </div>
        <p className={`border-t ${RULE} px-4 py-1 text-xs text-muted`}>
          Synthetic businesses and invoices. No real business is shown. Owners&rsquo; agreement is simulated on this screen.
        </p>
      </header>

      <div className="flex min-h-0 flex-1">
        <section className={`flex w-[560px] shrink-0 flex-col border-r ${RULE}`}>
          <div className={BAR}>
            <span>Unpaid invoices between street businesses</span>
            <span>{debts.length}</span>
          </div>
          <ul className="min-h-0 flex-1 overflow-y-auto">
            {STREET_INVOICES.map((inv) => {
              const left = debts.find((d) => "id" in d && (d as typeof inv).id === inv.id)?.amountPence ?? 0;
              return (
                <li key={inv.id} className={`grid grid-cols-[1fr_auto] gap-x-4 border-b ${RULE} px-4 py-1.5`}>
                  <div className="min-w-0">
                    <div className="text-sm">
                      {name(inv.from)} owes {name(inv.to)}
                    </div>
                    <div className="truncate text-xs text-muted">
                      {inv.forWhat}, {inv.daysOverdue} days overdue
                    </div>
                  </div>
                  <div className="text-right font-mono">
                    <div className={`text-sm ${left === 0 ? "text-muted line-through" : ""}`}>{pounds(inv.amountPence)}</div>
                    <div className="text-xs text-muted">
                      {left === 0 ? "cleared" : left < inv.amountPence ? `${pounds(left)} still owed` : "outstanding"}
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>
          <div className={`${BAR} border-t`}>
            <span>What each business is owed, minus what it owes</span>
            <span>before and after</span>
          </div>
          <ul className="shrink-0">
            {IDS.map((id) => (
              <li key={id} className={`grid grid-cols-[1fr_120px_120px] border-b ${RULE} px-4 py-1 font-mono text-xs`}>
                <span className="font-sans text-sm">{name(id)}</span>
                <span className="text-right text-muted">{pounds(before[id] ?? 0)}</span>
                <span className="text-right">{pounds(now[id] ?? 0)}</span>
              </li>
            ))}
          </ul>
        </section>

        <section className="relative min-w-0 flex-1">
          <svg viewBox="0 0 720 620" className="h-full w-full">
            <defs>
              <marker id="tip" viewBox="0 0 10 10" refX="9" refY="5" markerUnits="userSpaceOnUse" markerWidth="11" markerHeight="11" orient="auto-start-reverse">
                <path d="M0 0L10 5L0 10z" fill="context-stroke" />
              </marker>
            </defs>
            {edges.map((e) => {
              const a = SPOT[e.from];
              const b = SPOT[e.to];
              const len = Math.hypot(b.x - a.x, b.y - a.y);
              const ux = (b.x - a.x) / len;
              const uy = (b.y - a.y) / len;
              const ox = -uy * 9;
              const oy = ux * 9;
              const hot = inLoop.has(e.key);
              return (
                <g key={e.key} className="fact-land">
                  <line
                    x1={Math.round(a.x + ux * 56 + ox)}
                    y1={Math.round(a.y + uy * 56 + oy)}
                    x2={Math.round(b.x - ux * 56 + ox)}
                    y2={Math.round(b.y - uy * 56 + oy)}
                    stroke={hot ? "var(--accent)" : "var(--muted)"}
                    strokeWidth={hot ? 2.5 : 1.2}
                    markerEnd="url(#tip)"
                  />
                  <text
                    x={Math.round(a.x + ux * len * 0.3 + ox * 2.6)}
                    y={Math.round(a.y + uy * len * 0.3 + oy * 2.6 + 4)}
                    textAnchor="middle"
                    fontSize={13}
                    className="font-mono"
                    fill={hot ? "var(--accent)" : "var(--muted)"}
                  >
                    {pounds(e.amountPence)}
                  </text>
                </g>
              );
            })}
            {IDS.map((id) => (
              <g key={id}>
                <rect x={SPOT[id].x - 52} y={SPOT[id].y - 18} width={104} height={36} fill="var(--ink-raise)" stroke="var(--hairline)" />
                <text x={SPOT[id].x} y={SPOT[id].y + 5} textAnchor="middle" fontSize={14} fill="var(--paper)">
                  {name(id)}
                </text>
              </g>
            ))}
          </svg>
          <p className="absolute bottom-3 left-4 text-xs text-muted">
            An arrow points from the business that owes to the business it owes. Loops are in blue; they are found by
            plain cycle detection, with no model call.
          </p>
        </section>

        <aside className={`flex w-[560px] shrink-0 flex-col overflow-y-auto border-l ${RULE}`}>
          <div className={BAR}>
            <span>Loops found on the street</span>
            <span>{loops.length}</span>
          </div>
          <ul className="shrink-0">
            {loops.length === 0 && (
              <li className={`border-b ${RULE} px-4 py-2 text-xs text-muted`}>
                No loop is left. What remains has to be paid in the ordinary way.
              </li>
            )}
            {loops.map((l) => {
              const key = loopKey(l);
              const ok = agreed.includes(key);
              return (
                <li key={key} className={`fact-land border-b ${RULE} px-4 py-2`}>
                  <div className="text-sm">{loopText(l)}</div>
                  <div className="text-xs text-muted">
                    Each owes the next. <span className="font-mono text-paper">{pounds(l.amountPence)}</span> can be cancelled on
                    every side, <span className="font-mono text-paper">{pounds(l.amountPence * l.members.length)}</span> in all,
                    with <span className="font-mono text-paper">{pounds(0)}</span> moved. Nobody ends up better or worse off.
                  </div>
                  <div className="mt-2 flex items-center justify-between gap-4">
                    <span className={`text-xs ${ok ? "" : "text-muted"}`}>
                      {ok
                        ? `All ${l.members.length} owners agreed (simulated)`
                        : `Waiting for all ${l.members.length} owners to agree. Nothing is cancelled without them`}
                    </span>
                    {ok ? (
                      <button onClick={() => clear(l)} className="shrink-0 rounded-[3px] bg-accent px-4 py-1.5 text-sm font-medium text-ink hover:opacity-90">
                        Clear this loop
                      </button>
                    ) : (
                      <button
                        onClick={() => setAgreed((a) => [...a, key])}
                        className={`shrink-0 rounded-[3px] border ${RULE} px-4 py-1.5 text-sm font-medium hover:bg-ink-raise`}
                      >
                        Record the owners&rsquo; agreement
                      </button>
                    )}
                  </div>
                </li>
              );
            })}
          </ul>

          <div className={BAR}>
            <span>Cleared</span>
            <span>{cleared.length}</span>
          </div>
          <ul className="shrink-0">
            {cleared.length === 0 && <li className={`border-b ${RULE} px-4 py-2 text-xs text-muted`}>Nothing cleared yet.</li>}
            {cleared.map((l, i) => (
              <li key={i} className={`fact-land border-b ${RULE} px-4 py-2`}>
                <div className="text-sm">{loopText(l)}</div>
                <div className="font-mono text-xs text-muted">
                  {pounds(l.amountPence * l.members.length)} cleared, {pounds(0)} moved
                </div>
              </li>
            ))}
          </ul>
          <div className="mt-auto p-4">
            <button onClick={reset} className={`rounded-[3px] border ${RULE} px-4 py-1.5 text-sm hover:bg-ink-raise`}>
              Start again
            </button>
          </div>
        </aside>
      </div>
    </div>
  );
}
