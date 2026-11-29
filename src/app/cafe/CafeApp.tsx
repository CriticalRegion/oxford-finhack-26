"use client";

import { useEffect, useState } from "react";
import { CAFE_DEFERRAL, SKILL_IDS } from "@contracts/fixtures";
import type { Case, Forecast } from "@contracts/types";
import { COUNCIL_NAME, sessionRef } from "@/app/resident/strings";
import { BUTTON_INK, BUTTON_PAPER, HEADING, LABEL, SMALL, TAG } from "@/app/resident/ui";
import { postJson, useCase } from "@/app/resident/useCase";

function money(pence: number): string {
  const value = Math.abs(pence) / 100;
  return `${pence < 0 ? "−" : ""}£${value.toLocaleString("en-GB", {
    minimumFractionDigits: value % 1 ? 2 : 0,
    maximumFractionDigits: 2,
  })}`;
}

function Timeline({ forecast, payrollLabel }: { forecast: Forecast; payrollLabel: string | undefined }) {
  return (
    <ol className="mt-4 border-t border-(--hairline)">
      {forecast.points.map((point, i) => (
        <li key={`${point.day}-${i}`} className="grid grid-cols-[4rem_1fr_auto] gap-x-2 border-b border-(--hairline) py-3">
          <span className={`text-muted ${SMALL}`}>Day {point.day}</span>
          <span>
            {point.label}
            {point.label === payrollLabel && <span className={`ms-2 ${TAG}`}>Payroll</span>}
          </span>
          <span className={`text-right font-medium ${point.balancePence < 0 ? "text-signal-red" : ""}`}>
            {money(point.balancePence)}
            {point.balancePence < 0 && <span className={`block ${SMALL}`}>Short by {money(-point.balancePence)}</span>}
          </span>
        </li>
      ))}
    </ol>
  );
}

function Shortfall({ forecast }: { forecast: Forecast }) {
  const shortfall = forecast.firstShortfall;
  return shortfall
    ? <p className="mt-4">{shortfall.label} on day {shortfall.day} leaves the account {money(shortfall.shortPence)} short.</p>
    : <p className="mt-4">No shortfall is shown in this forecast.</p>;
}

export function CafeApp({ caseId, creditor }: { caseId: string; creditor: boolean }) {
  const { state, refresh } = useCase(caseId);
  const c = state.status === "ready" ? state.data : null;
  const response = c?.events.findLast((event) => event.type === "creditor_responded");
  const responseKey = response ? `${response.seq}-${response.at}` : "before";
  const [forecasts, setForecasts] = useState<{ key: string; baseline: Forecast; scenario: Forecast } | null>(null);
  const [forecastError, setForecastError] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [deferred, setDeferred] = useState(false);
  const validCase = !!c?.ledger;

  useEffect(() => {
    if (!validCase) return;
    let active = true;
    async function load() {
      const baseline = await postJson<Forecast>("/api/forecast", { caseId });
      if (!active) return;
      if (!baseline.ok) { setForecastError(baseline.error ?? "Could not load the forecast."); return; }
      const scenario = await postJson<Forecast>("/api/forecast", { caseId, scenario: CAFE_DEFERRAL });
      if (!active) return;
      if (!scenario.ok) { setForecastError(scenario.error ?? "Could not load the forecast."); return; }
      setForecasts({ key: responseKey, baseline: baseline.data, scenario: scenario.data });
      setForecastError(null);
    }
    void load();
    return () => { active = false; };
  }, [caseId, responseKey, validCase]);

  async function act(path: string, body: unknown) {
    if (busy) return;
    setBusy(true);
    setActionError(null);
    const result = await postJson<Case>(path, body);
    if (!result.ok) setActionError(result.error ?? "That did not go through. Try again.");
    await refresh();
    setBusy(false);
  }

  const currentForecasts = forecasts?.key === responseKey ? forecasts : null;
  const rent = c?.ledger?.find((event) => event.id === CAFE_DEFERRAL.moveEventId);
  const payroll = c?.ledger?.find((event) => event.id === "payroll");
  const draft = c?.drafts.find((item) => item.skillId === SKILL_IDS.cafeDeferral);
  const casePath = `/api/cases/${encodeURIComponent(caseId)}`;

  return (
    <div className="min-h-dvh bg-paper-warm text-ink">
      <div className="mx-auto min-h-dvh max-w-xl border-x border-(--hairline)">
        <header className="sticky top-0 z-10 border-b border-(--hairline) bg-paper-warm px-4 pb-3 pt-3">
          <p className={HEADING}>{COUNCIL_NAME}</p>
          <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1">
            <p className={`text-muted ${LABEL}`}>Case ref {sessionRef(caseId)}</p>
            <span className={TAG}>Synthetic case</span>
          </div>
          <p className={`mt-3 text-muted ${SMALL}`}>Prototype. The café, its ledger and the landlord are synthetic.</p>
        </header>
        <main className="space-y-8 px-4 py-6">
          {state.status === "loading" && <p role="status" className="text-muted">Loading</p>}
          {(state.status === "missing" || (c && !c.ledger)) && (
            <div><h1 className={HEADING}>Case not found</h1><p className="mt-2 text-muted">Check the link and try again.</p></div>
          )}
          {c?.ledger && creditor && (
            <section className="space-y-6">
              <h1 className={HEADING}>Simulated creditor view</h1>
              {!c.consent && <p>No proposal has been sent.</p>}
              {c.consent && !response && (
                <>
                  {draft && <div className="border-t border-(--hairline) pt-4"><h2 className="font-medium">{draft.title}</h2><p className="mt-2">{draft.body}</p></div>}
                  <div className="grid grid-cols-2 gap-3">
                    <button type="button" className={BUTTON_INK} disabled={busy} onClick={() => void act(`${casePath}/creditor-response`, { decision: "accept" })}>Accept</button>
                    <button type="button" className={BUTTON_PAPER} disabled={busy} onClick={() => void act(`${casePath}/creditor-response`, { decision: "decline" })}>Decline</button>
                  </div>
                </>
              )}
              {response?.data.decision === "accept" && <p role="status">You accepted. The rent is now due on day {CAFE_DEFERRAL.toDay} and stays payable in full.</p>}
              {response?.data.decision === "decline" && rent && <p role="status">You declined. The rent stays due on day {rent.day}.</p>}
            </section>
          )}
          {c?.ledger && !creditor && (
            <>
              {response && c.outcomeLabel && <h1 role="status" className={HEADING}>{c.outcomeLabel}</h1>}
              <section>
                <h2 className={HEADING}>Cash over the next two weeks</h2>
                {currentForecasts && <><Timeline forecast={currentForecasts.baseline} payrollLabel={payroll?.label} /><Shortfall forecast={currentForecasts.baseline} /></>}
              </section>
              {!response && (
                <section className="space-y-4 border-t border-(--hairline) pt-6">
                  <h2 className={HEADING}>One change that may help</h2>
                  {rent && <p>Move {rent.label.toLowerCase()} from day {rent.day} to day {CAFE_DEFERRAL.toDay}. The rent stays payable in full.</p>}
                  {currentForecasts && (
                    <>
                      <Timeline forecast={currentForecasts.scenario} payrollLabel={payroll?.label} />
                      <p>
                        {currentForecasts.scenario.payrollBalancePence >= 0
                          ? `Payroll is covered with ${money(currentForecasts.scenario.payrollBalancePence)} left.`
                          : `Payroll is short by ${money(-currentForecasts.scenario.payrollBalancePence)}.`}
                        {" "}
                        {currentForecasts.scenario.firstShortfall
                          ? `On day ${currentForecasts.scenario.firstShortfall.day} the ${currentForecasts.scenario.firstShortfall.label.toLowerCase()} leaves the account ${money(currentForecasts.scenario.firstShortfall.shortPence)} short.`
                          : "No shortfall is shown in this forecast."}
                      </p>
                    </>
                  )}
                  <p>The landlord decides.</p>
                  {c.consent ? (
                    <div role="status" className="space-y-2 border-t border-(--hairline) pt-4">
                      <p className="font-medium">Proposal sent. Waiting for the landlord.</p>
                      {draft && <p>{draft.body}</p>}
                    </div>
                  ) : deferred ? (
                    <div role="status" className="space-y-3">
                      <p>Nothing was sent.</p>
                      <button type="button" className={BUTTON_PAPER} onClick={() => setDeferred(false)}>Show proposal</button>
                    </div>
                  ) : (
                    <div className="grid grid-cols-2 gap-3">
                      <button type="button" className={BUTTON_INK} disabled={busy} onClick={() => void act(`${casePath}/proposal`, {})}>Send proposal</button>
                      <button type="button" className={BUTTON_PAPER} disabled={busy} onClick={() => setDeferred(true)}>Not now</button>
                    </div>
                  )}
                </section>
              )}
            </>
          )}
          {forecastError && <p role="alert" className={SMALL}>{forecastError}</p>}
          {actionError && <p role="alert" className={SMALL}>{actionError}</p>}
        </main>
      </div>
    </div>
  );
}
