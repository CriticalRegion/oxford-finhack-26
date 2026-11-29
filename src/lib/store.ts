// Owner: t2-store-api. One store behind the Store interface in contracts/types.ts.
// In memory for now. TODO(t2-store-api): Neon Postgres when DATABASE_URL is set. Vercel functions don't
// share memory between requests, so the hosted app needs it.
import type { Case, SkillState, Store } from "@contracts/types";
import { DEFAULT_SKILL_STATE, seedCases } from "@contracts/fixtures";

interface Memory { cases: Map<string, Case>; skills: Record<string, SkillState> }

function fresh(): Memory {
  return {
    cases: new Map(seedCases().map((c) => [c.id, c])),
    skills: structuredClone(DEFAULT_SKILL_STATE),
  };
}

// Kept on globalThis so `next dev` hot reloads don't wipe the demo state.
const g = globalThis as unknown as { __frontlineMemory?: Memory };
const mem = () => (g.__frontlineMemory ??= fresh());

const memoryStore: Store = {
  async listCases() { return [...mem().cases.values()].map((c) => structuredClone(c)); },
  async getCase(id) { const c = mem().cases.get(id); return c ? structuredClone(c) : null; },
  async saveCase(c) { mem().cases.set(c.id, structuredClone(c)); },
  async getSkillState() { return structuredClone(mem().skills); },
  async setSkillState(id, state) { mem().skills[id] = { ...state }; },
  async reset() { g.__frontlineMemory = fresh(); },
};

export function getStore(): Store {
  return memoryStore;
}
