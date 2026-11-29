// The agent's tools. Every refusal here holds whatever the model asks for (MASTER_PROMPT.md s8).
// Each call that really happens appends a CaseEvent; the console animates from those.
import type { ActionDraft, Case, Fact, FactKey, Scenario, Skill, SkillResult, SkillState } from "@contracts/types";
import { addEvent, AgentError, applying, ASKABLE_FACTS, norm, type AgentDeps } from "./state";
import { applySubmit, LABELS } from "./transitions";

export type ToolOutcome = { ok: true; [k: string]: unknown } | { ok: false; error: string };
export interface ProposedFact { key: string; value: unknown; quote?: string; quote_en?: string }

const BOOLEAN = new Set<FactKey>([
  "liable_for_bill", "on_universal_credit", "income_dropped", "other_debts", "heard_from_council",
]);
const NUMERIC = new Set<FactKey>(["adults_in_home", "uc_weeks_since_claim"]);

function coerce(key: FactKey, value: unknown): Fact["value"] | undefined {
  if (value === "unsure") return "unsure";
  if (BOOLEAN.has(key)) {
    if (typeof value === "boolean") return value;
    if (value === "true" || value === "yes") return true;
    if (value === "false" || value === "no") return false;
    return undefined;
  }
  if (NUMERIC.has(key)) {
    const n = typeof value === "number" ? value : typeof value === "string" && value.trim() !== "" ? Number(value) : NaN;
    const min = key === "adults_in_home" ? 1 : 0;
    const max = key === "adults_in_home" ? 30 : 520;
    return Number.isInteger(n) && n >= min && n <= max ? n : undefined;
  }
  if (key === "age_band") return value === "working_age" || value === "pension_age" ? value : undefined;
  return undefined;
}

const signature = (r: SkillResult) => `${r.status}|${r.status === "needs_fact" ? r.fact : r.why}`;

export function summarise(results: Record<string, SkillResult>) {
  return Object.entries(results).map(([skill_id, r]) => ({
    skill_id,
    status: r.status,
    ...(r.status === "needs_fact" ? { fact: r.fact, hint: r.hint } : { why: r.why }),
    ...(r.status === "applies" ? { title: r.action.title } : {}),
  }));
}

export function createToolbox(c: Case, deps: AgentDeps, skillState: Record<string, SkillState>) {
  const now = () => deps.now();
  const fail = (error: string): ToolOutcome => ({ ok: false, error });

  const enabledSkills = (): Skill[] =>
    deps.skills.filter(
      (s) =>
        (skillState[s.id]?.enabled ?? false) &&
        s.subject === c.subject &&
        (s.councils === "any" || s.councils.includes(c.councilId)),
    );

  function check(skill: Skill): SkillResult {
    const prev = c.skillResults[skill.id];
    const result = skill.check(c.facts, { caseId: c.id, signal: c.signal });
    c.skillResults[skill.id] = result;
    if (!prev || signature(prev) !== signature(result)) {
      addEvent(c, "skill_checked", "agent", {
        skillId: skill.id,
        status: result.status,
        ...(result.status === "needs_fact" ? { fact: result.fact } : { why: result.why }),
      }, now());
    }
    return result;
  }

  // Runs every enabled skill that matches this case. Results for skills that no longer match are dropped.
  function checkAll(): Record<string, SkillResult> {
    const enabled = enabledSkills();
    const ids = new Set(enabled.map((s) => s.id));
    for (const id of Object.keys(c.skillResults)) if (!ids.has(id)) delete c.skillResults[id];
    for (const s of enabled) check(s);
    return c.skillResults;
  }

  function addDrafts(drafts: ActionDraft[]): ActionDraft[] {
    const fresh: ActionDraft[] = [];
    for (const d of drafts) {
      const i = c.drafts.findIndex((x) => x.id === d.id);
      if (i === -1) { c.drafts.push(d); fresh.push(d); }
      else if (JSON.stringify(c.drafts[i]) !== JSON.stringify(d)) { c.drafts[i] = d; fresh.push(d); }
    }
    if (fresh.length) addEvent(c, "actions_drafted", "agent", { drafts: fresh }, now());
    return fresh;
  }

  return {
    enabledSkills,
    checkAll,

    getCase(): ToolOutcome {
      return {
        ok: true,
        council: c.councilId, subject: c.subject, status: c.status, awaiting: c.awaiting,
        signal: { type: c.signal.type, note: c.signal.note },
        facts: Object.values(c.facts).map((f) => ({ key: f!.key, value: f!.value, status: f!.status })),
        skill_results: summarise(c.skillResults),
        drafts: c.drafts.map((d) => ({ id: d.id, title: d.title })),
        sent_for_review: c.queue.length > 0,
      };
    },

    // Facts must use a known key, the right type, and the resident's own words as evidence.
    proposeFacts(list: ProposedFact[]): ToolOutcome {
      if (!Array.isArray(list) || list.length === 0) return fail("facts must be a non-empty array.");
      const said = c.messages.filter((m) => m.from === "resident").map((m) => norm(m.text));
      const accepted: Fact[] = [];
      const rejected: { key: string; reason: string }[] = [];
      let changed = false;
      for (const p of list) {
        const key = p?.key as FactKey;
        if (!ASKABLE_FACTS.includes(key)) {
          rejected.push({ key: String(p?.key), reason: "unknown fact key, or one the resident cannot set" });
          continue;
        }
        const value = coerce(key, p.value);
        if (value === undefined) { rejected.push({ key, reason: "value has the wrong type for this fact" }); continue; }
        const quote = typeof p.quote === "string" ? p.quote.trim() : "";
        const q = norm(quote);
        if (!q || !said.some((m) => m.includes(q))) {
          rejected.push({ key, reason: "quote must be copied exactly from the resident's own message, in their language" });
          continue;
        }
        const prev = c.facts[key];
        if (prev && prev.value === value) continue;
        const quoteEn = typeof p.quote_en === "string" && p.quote_en.trim() ? p.quote_en.trim() : undefined;
        const fact: Fact = { key, value, quote, ...(quoteEn ? { quoteEn } : {}), status: "proposed", source: "resident" };
        c.facts[key] = fact;
        accepted.push(fact);
        changed = true;
      }
      if (changed) {
        // A changed fact makes earlier drafts and any unsent consent stale.
        if (c.queue.length === 0) {
          c.drafts = [];
          c.consent = null;
          if (c.awaiting === "resident_consent") c.awaiting = "nothing";
        }
        addEvent(c, "facts_proposed", "agent", { facts: accepted }, now());
      }
      const results = checkAll();
      return { ok: true, accepted: accepted.map((f) => f.key), rejected, skill_results: summarise(results) };
    },

    listSkills(): ToolOutcome {
      const list = enabledSkills().map((s) => ({
        skill_id: s.id, title: s.title, needs: s.requiredFacts, source: s.sourceUrl, version: s.version,
      }));
      return list.length
        ? { ok: true, skills: list }
        : { ok: true, skills: [], note: `No enabled skill covers ${c.councilId} for a ${c.subject} case. Log a skill gap and hand off.` };
    },

    checkSkill(skillId: string): ToolOutcome {
      const skill = enabledSkills().find((s) => s.id === skillId);
      if (!skill) return fail(`${skillId} is not an enabled skill for this council and case type.`);
      const r = check(skill);
      return { ok: true, ...summarise({ [skill.id]: r })[0] };
    },

    // Stores the skill's own draft. The model cannot write a title, body or amount.
    draftAction(skillId: string): ToolOutcome {
      const skill = enabledSkills().find((s) => s.id === skillId);
      if (!skill) return fail(`${skillId} is not an enabled skill for this council and case type.`);
      if (c.queue.length > 0) return fail("This case has already been sent for review.");
      const r = check(skill);
      if (r.status !== "applies") return fail(`${skillId} does not apply (${r.status}), so there is nothing to draft.`);
      if (r.action.kind === "self_help") return fail(`${skillId} is a step the resident does themselves. It is shown on their plan and is never sent to the council.`);
      addDrafts([r.action]);
      return { ok: true, draft_id: r.action.id, title: r.action.title };
    },

    requestConsent(): ToolOutcome {
      if (c.queue.length > 0) return fail("This case has already been sent for review.");
      if (c.subject === "household" && c.facts.liable_for_bill?.value !== true) {
        return fail("Only the person responsible for the bill can agree to send anything, and that is not confirmed.");
      }
      const results = checkAll();
      const actions = applying(results);   // self-help steps are left out: nothing about them is sent
      const before = c.drafts.map((d) => d.id).sort().join("|");
      c.drafts = c.drafts.filter((d) => actions.some((a) => a.id === d.id));
      addDrafts(actions);
      if (c.drafts.length === 0) return fail("No skill applies, so there is nothing to ask consent for.");
      const draftIds = c.drafts.map((d) => d.id);
      const unchanged = c.awaiting === "resident_consent" && before === [...draftIds].sort().join("|");
      if (!unchanged) c.consent = null;   // consent only ever covers the list the resident was shown
      c.awaiting = "resident_consent";
      c.status = "Awaiting response";
      if (!unchanged) addEvent(c, "consent_requested", "agent", { draftIds }, now());
      return { ok: true, awaiting: "resident_consent", drafts: c.drafts.map((d) => d.title) };
    },

    submitForReview(): ToolOutcome {
      try {
        return { ok: true, queue_ids: applySubmit(c, now()) };
      } catch (e) {
        if (e instanceof AgentError) return fail(e.message);
        throw e;
      }
    },

    noteForCaseworker(text: string): ToolOutcome {
      if (typeof text !== "string" || !text.trim()) return fail("text is required.");
      addEvent(c, "note_added", "agent", { text: text.trim().slice(0, 600) }, now());
      return { ok: true };
    },

    handoffToHuman(reason: string): ToolOutcome {
      if (c.queue.length === 0) {
        c.status = "Needs review";
        c.awaiting = "caseworker";
        c.outcomeLabel = LABELS.handedOff;
      }
      addEvent(c, "handed_to_human", "agent", { reason: String(reason || "Needs a person").slice(0, 400) }, now());
      return { ok: true };
    },

    logSkillGap(need: string): ToolOutcome {
      if (typeof need !== "string" || !need.trim()) return fail("need is required.");
      addEvent(c, "skill_gap_logged", "agent", { need: need.trim().slice(0, 400), councilId: c.councilId }, now());
      return { ok: true };
    },

    runForecast(scenario: Scenario = null): ToolOutcome {
      if (c.subject !== "business" || !c.ledger) return fail("Only a business case with a ledger has a forecast.");
      try {
        const f = deps.forecast(c.ledger, scenario);
        addEvent(c, "forecast_run", "agent", {
          scenario, payrollBalancePence: f.payrollBalancePence, firstShortfall: f.firstShortfall,
        }, now());
        return { ok: true, forecast: f };
      } catch (e) {
        return fail(e instanceof Error ? e.message : "forecast failed");
      }
    },
  };
}

export type Toolbox = ReturnType<typeof createToolbox>;
