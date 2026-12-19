'use client';

import { useReducer } from 'react';
import Link from 'next/link';
import { ArrowUpRight, Siren } from 'lucide-react';
import { ChangeLogPanel } from '../components/ChangeLogPanel';
import { DisruptionBar } from '../components/DisruptionBar';
import { ExportModal } from '../components/ExportModal';
import { ImpactStrip } from '../components/ImpactStrip';
import { KpiStrip } from '../components/KpiStrip';
import { ScheduleTable } from '../components/ScheduleTable';
import { advanceSimulation, createBaseline, createStateAtStep } from '../lib/simulation';
import { PRESET_DISRUPTIONS } from '../lib/disruptions';
import type { SimulationState } from '../types/festival';
import { formatINR } from '../components/format';

type Action = { type: 'NEXT' } | { type: 'RESET' } | { type: 'GO_TO_STEP'; step: number };

function reducer(state: SimulationState, action: Action): SimulationState {
  if (action.type === 'RESET') return createBaseline();
  if (action.type === 'NEXT') return advanceSimulation(state);
  const targetStep = Math.max(0, Math.min(PRESET_DISRUPTIONS.length, action.step));
  if (targetStep === state.step) return state;
  return createStateAtStep(targetStep);
}

export default function HomePage() {
  const [state, dispatch] = useReducer(reducer, undefined, createBaseline);
  const changedEventIds = [
    ...new Set(state.changeLog.filter((entry) => entry.step === state.step).map((entry) => entry.eventId)),
  ];
  const feasible = state.events.filter((event) => event.status !== 'CANCELLED').length;

  return (
    <main className="min-h-screen px-4 py-6 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-[1800px] space-y-5">
        <header className="panel animate-rise overflow-hidden rounded-3xl">
          <div className="grid gap-0 lg:grid-cols-[1.35fr_0.85fr]">
            <div className="relative overflow-hidden border-b border-line p-6 sm:p-8 lg:border-b-0 lg:border-r">
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -right-16 -top-20 size-64 rounded-full bg-signal/10 blur-2xl"
              />
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -bottom-24 left-10 size-56 rounded-full bg-saved/15 blur-2xl"
              />
              <div className="relative flex flex-wrap items-center gap-3">
                <span className="inline-flex items-center gap-2 rounded-full bg-signal-soft px-3 py-1 text-[11px] font-bold uppercase tracking-[0.18em] text-signal">
                  <Siren aria-hidden="true" className="size-3.5" /> Live crisis desk
                </span>
                <span className="text-xs font-semibold text-muted">
                  5,000 attendees · 50 volunteers · 10 venues · 30 events
                </span>
              </div>
              <h1 className="brand-mark relative mt-5 font-display text-4xl font-extrabold leading-[0.95] tracking-tight text-ink sm:text-5xl lg:text-6xl">
                The Crisis
                <br />
                Manager
              </h1>
              <p className="relative mt-4 max-w-xl text-base leading-relaxed text-ink-soft sm:text-lg">
                Two venues close. How much of the festival can you save?
              </p>
              <div className="relative mt-6 flex flex-wrap items-center gap-2">
                <ExportModal state={state} />
                <Link
                  href={`/venues?step=${state.step}`}
                  className="inline-flex items-center gap-2 rounded-xl border border-line bg-panel-strong px-4 py-2.5 text-sm font-semibold text-ink-soft transition hover:border-line-strong hover:text-ink"
                >
                  Venue matrix <ArrowUpRight aria-hidden="true" className="size-4" />
                </Link>
              </div>
            </div>

            <div className="grid grid-rows-[auto_1fr] bg-ink text-white">
              <div className="border-b border-white/10 p-6 sm:p-8">
                <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-white/55">
                  Judge script · 60 seconds
                </p>
                <ol className="mt-4 space-y-3 text-sm leading-relaxed text-white/85">
                  <li>
                    <span className="font-bold text-white">1.</span> Start at baseline — feasible plan under{' '}
                    {formatINR(500_000)}.
                  </li>
                  <li>
                    <span className="font-bold text-white">2.</span> Hit <span className="text-white">Next Update</span>{' '}
                    four times: speaker → venues → budget → workshop.
                  </li>
                  <li>
                    <span className="font-bold text-white">3.</span> Read the impact strip + change log, then Export.
                  </li>
                </ol>
              </div>
              <div className="grid grid-cols-2 gap-px bg-white/10">
                <Stat label="Still running" value={`${feasible}/30`} />
                <Stat label="Funds left" value={formatINR(state.remainingFunds)} />
                <Stat label="Case score" value={`${state.score.total.toFixed(0)}`} hint="/100" />
                <Stat label="Crisis step" value={`${state.step}/4`} />
              </div>
            </div>
          </div>
        </header>

        <KpiStrip state={state} />
        <DisruptionBar
          activeStep={state.step}
          onSelectStep={(step) => dispatch({ type: 'GO_TO_STEP', step })}
          onNext={() => dispatch({ type: 'NEXT' })}
          onReset={() => dispatch({ type: 'RESET' })}
        />
        <ImpactStrip state={state} />
        <div className="grid gap-5 xl:grid-cols-[minmax(0,7fr)_minmax(320px,3fr)]">
          <ScheduleTable
            events={state.events}
            venues={state.venues}
            changedEventIds={changedEventIds}
            step={state.step}
          />
          <ChangeLogPanel entries={state.changeLog} activeStep={state.step} />
        </div>
        <footer className="pb-4 text-center text-xs text-muted">
          Deterministic simulation · completed events stay locked · infeasible assignments earn no credit
        </footer>
      </div>
    </main>
  );
}

function Stat({ label, value, hint }: { label: string; value: string; hint?: string }) {
  return (
    <div className="bg-ink px-5 py-5">
      <p className="text-[11px] font-semibold uppercase tracking-wide text-white/50">{label}</p>
      <p className="mt-2 font-display text-2xl font-bold tabular-nums tracking-tight">
        {value}
        {hint ? <span className="ml-1 text-sm font-semibold text-white/45">{hint}</span> : null}
      </p>
    </div>
  );
}
