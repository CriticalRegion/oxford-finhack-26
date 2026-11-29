// Owner: t2-store-api (@sanjiv). One store behind the Store interface in contracts/types.ts.
// In memory by default; Neon Postgres when DATABASE_URL is set. Vercel functions don't share memory
// between requests, so the hosted app needs DATABASE_URL.
import { neon } from "@neondatabase/serverless";
import type { Actor, Case, CaseEvent, CaseEventType, SkillState, Store } from "@contracts/types";
import { CASE_IDS, DEFAULT_SKILL_STATE, seedCases } from "@contracts/fixtures";

// A turn that crashes without unlocking frees its case after this long.
const LOCK_MS = 65_000;

interface Memory { cases: Map<string, Case>; skills: Record<string, SkillState>; locks: Map<string, number> }

function fresh(): Memory {
  return {
    cases: new Map(seedCases().map((c) => [c.id, c])),
    skills: structuredClone(DEFAULT_SKILL_STATE),
    locks: new Map(),
  };
}

// Kept on globalThis so `next dev` hot reloads don't wipe the demo state.
const g = globalThis as unknown as { __frontlineMemory?: Memory; __frontlineNeon?: Promise<void> };
const mem = () => (g.__frontlineMemory ??= fresh());

interface LockingStore extends Store {
  lock(caseId: string): Promise<boolean>;
  unlock(caseId: string): Promise<void>;
}

const memoryStore: LockingStore = {
  async listCases() { return [...mem().cases.values()].map((c) => structuredClone(c)); },
  async getCase(id) { const c = mem().cases.get(id); return c ? structuredClone(c) : null; },
  async saveCase(c) { mem().cases.set(c.id, structuredClone(c)); },
  async getSkillState() { return structuredClone(mem().skills); },
  async setSkillState(id, state) { mem().skills[id] = { ...state }; },
  async reset() { g.__frontlineMemory = fresh(); },
  async lock(id) {
    const { locks } = mem();
    const until = locks.get(id);
    if (until && until > Date.now()) return false;
    locks.set(id, Date.now() + LOCK_MS);
    return true;
  },
  async unlock(id) { mem().locks.delete(id); },
};

// Each Case is one JSON document; skill state is one row per skill.
function neonStore(url: string): LockingStore {
  const sql = neon(url);
  const seedRows = () => [
    ...seedCases().map((c) => sql`INSERT INTO frontline_cases (id, doc) VALUES (${c.id}, ${JSON.stringify(c)}::jsonb) ON CONFLICT (id) DO NOTHING`),
    ...Object.entries(DEFAULT_SKILL_STATE).map(
      ([id, s]) => sql`INSERT INTO frontline_skill_state (id, state) VALUES (${id}, ${JSON.stringify(s)}::jsonb) ON CONFLICT (id) DO NOTHING`,
    ),
  ];
  const ready = () =>
    (g.__frontlineNeon ??= (async () => {
      await sql`CREATE TABLE IF NOT EXISTS frontline_cases (id text PRIMARY KEY, doc jsonb NOT NULL)`;
      await sql`CREATE TABLE IF NOT EXISTS frontline_skill_state (id text PRIMARY KEY, state jsonb NOT NULL)`;
      await sql`CREATE TABLE IF NOT EXISTS frontline_locks (case_id text PRIMARY KEY, until timestamptz NOT NULL)`;
      const [{ n }] = (await sql`SELECT count(*)::int AS n FROM frontline_cases`) as { n: number }[];
      if (n === 0) await sql.transaction(seedRows());
    })().catch((e) => { g.__frontlineNeon = undefined; throw e; }));

  return {
    async listCases() {
      await ready();
      const rows = (await sql`SELECT doc FROM frontline_cases ORDER BY id`) as { doc: Case }[];
      const order: string[] = Object.values(CASE_IDS);
      const rank = (id: string) => { const i = order.indexOf(id); return i < 0 ? order.length : i; };
      return rows.map((r) => r.doc).sort((a, b) => rank(a.id) - rank(b.id));
    },
    async getCase(id) {
      await ready();
      const rows = (await sql`SELECT doc FROM frontline_cases WHERE id = ${id}`) as { doc: Case }[];
      return rows[0]?.doc ?? null;
    },
    async saveCase(c) {
      await ready();
      await sql`INSERT INTO frontline_cases (id, doc) VALUES (${c.id}, ${JSON.stringify(c)}::jsonb)
        ON CONFLICT (id) DO UPDATE SET doc = EXCLUDED.doc`;
    },
    async getSkillState() {
      await ready();
      const rows = (await sql`SELECT id, state FROM frontline_skill_state`) as { id: string; state: SkillState }[];
      return { ...structuredClone(DEFAULT_SKILL_STATE), ...Object.fromEntries(rows.map((r) => [r.id, r.state])) };
    },
    async setSkillState(id, state) {
      await ready();
      await sql`INSERT INTO frontline_skill_state (id, state) VALUES (${id}, ${JSON.stringify(state)}::jsonb)
        ON CONFLICT (id) DO UPDATE SET state = EXCLUDED.state`;
    },
    async reset() {
      await ready();
      await sql.transaction([
        sql`DELETE FROM frontline_cases`,
        sql`DELETE FROM frontline_skill_state`,
        sql`DELETE FROM frontline_locks`,
        ...seedRows(),
      ]);
    },
    async lock(id) {
      await ready();
      const until = new Date(Date.now() + LOCK_MS).toISOString();
      const rows = await sql`INSERT INTO frontline_locks (case_id, until) VALUES (${id}, ${until})
        ON CONFLICT (case_id) DO UPDATE SET until = EXCLUDED.until WHERE frontline_locks.until < now()
        RETURNING case_id`;
      return rows.length > 0;
    },
    async unlock(id) {
      await ready();
      await sql`DELETE FROM frontline_locks WHERE case_id = ${id}`;
    },
  };
}

let chosen: LockingStore | undefined;
function store(): LockingStore {
  return (chosen ??= process.env.DATABASE_URL ? neonStore(process.env.DATABASE_URL) : memoryStore);
}

export function getStore(): Store {
  return store();
}

export class CaseBusyError extends Error {
  constructor(caseId: string) { super(`case ${caseId} is already running a turn`); }
}

// Runs fn while holding the per-case turn guard. A second caller gets CaseBusyError (409).
export async function withCaseLock<T>(caseId: string, fn: () => Promise<T>, opts: { waitMs?: number } = {}): Promise<T> {
  const s = store();
  const deadline = Date.now() + (opts.waitMs ?? 0);
  while (!(await s.lock(caseId))) {
    const remaining = deadline - Date.now();
    if (remaining <= 0) throw new CaseBusyError(caseId);
    await new Promise((resolve) => setTimeout(resolve, Math.min(150, remaining)));
    if (Date.now() >= deadline) throw new CaseBusyError(caseId);
  }
  try {
    return await fn();
  } finally {
    await s.unlock(caseId).catch(() => {});
  }
}

// Appends an event with the next per-case seq. Mutates c; the caller saves it.
export function addEvent(c: Case, type: CaseEventType, actor: Actor, data: Record<string, unknown> = {}): CaseEvent {
  const e: CaseEvent = {
    seq: (c.events.at(-1)?.seq ?? 0) + 1,
    at: new Date().toISOString(),
    type, actor, data,
  };
  c.events.push(e);
  return e;
}
