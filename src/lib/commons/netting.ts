// Commons debt loops: if A owes B, B owes C and C owes A, the smallest of the three amounts can be
// cancelled on every side with no money moving. Plain cycle detection, deterministic, no model call.
// All amounts are integer pence, GBP.

export interface Debt { from: string; to: string; amountPence: number }
// Each member owes the next one; the last owes the first. amountPence is cancelled on every side.
export interface Loop { members: string[]; amountPence: number }
export interface Netting { loops: Loop[]; clearedPence: number; remaining: Debt[] }

type Owed = Map<string, Map<string, number>>;

function firstLoop(owed: Owed): string[] | null {
  for (const start of [...owed.keys()].sort()) {
    const path: string[] = [];
    const dead = new Set<string>();
    const walk = (node: string): string[] | null => {
      path.push(node);
      for (const next of [...(owed.get(node)?.keys() ?? [])].sort()) {
        if (path.includes(next)) return path.slice(path.indexOf(next));
        if (dead.has(next)) continue;
        const found = walk(next);
        if (found) return found;
      }
      path.pop();
      dead.add(node);
      return null;
    };
    const loop = walk(start);
    if (loop) return loop;
  }
  return null;
}

export function findLoops(debts: Debt[]): Netting {
  const owed: Owed = new Map();
  for (const d of debts) {
    if (d.amountPence <= 0 || d.from === d.to) continue;
    const row = owed.get(d.from) ?? new Map<string, number>();
    row.set(d.to, (row.get(d.to) ?? 0) + d.amountPence);
    owed.set(d.from, row);
  }
  const loops: Loop[] = [];
  for (let loop = firstLoop(owed); loop; loop = firstLoop(owed)) {
    const next = (i: number) => loop![(i + 1) % loop!.length];
    const amountPence = Math.min(...loop.map((from, i) => owed.get(from)!.get(next(i))!));
    loop.forEach((from, i) => {
      const row = owed.get(from)!;
      const left = row.get(next(i))! - amountPence;
      if (left > 0) row.set(next(i), left);
      else row.delete(next(i));
    });
    loops.push({ members: loop, amountPence });
  }
  const remaining = [...owed].flatMap(([from, row]) => [...row].map(([to, amountPence]) => ({ from, to, amountPence })));
  return { loops, clearedPence: loops.reduce((sum, l) => sum + l.amountPence * l.members.length, 0), remaining };
}

// What each business is owed minus what it owes. Clearing a loop never changes this.
export function netPositions(debts: Debt[]): Record<string, number> {
  const net: Record<string, number> = {};
  for (const d of debts) {
    net[d.from] = (net[d.from] ?? 0) - d.amountPence;
    net[d.to] = (net[d.to] ?? 0) + d.amountPence;
  }
  return net;
}

export function clearLoop(debts: Debt[], loop: Loop): Debt[] {
  let left = debts.map((d) => ({ ...d }));
  loop.members.forEach((from, i) => {
    const to = loop.members[(i + 1) % loop.members.length];
    let toCancel = loop.amountPence;
    for (const d of left) {
      if (d.from !== from || d.to !== to || toCancel === 0) continue;
      const cut = Math.min(d.amountPence, toCancel);
      d.amountPence -= cut;
      toCancel -= cut;
    }
  });
  left = left.filter((d) => d.amountPence > 0);
  return left;
}
