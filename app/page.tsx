'use client';

import { useReducer } from 'react';
import Link from 'next/link';
import { Activity, ArrowUpRight } from 'lucide-react';
import { ChangeLogPanel } from '../components/ChangeLogPanel';
import { DisruptionBar } from '../components/DisruptionBar';
import { ExportModal } from '../components/ExportModal';
import { KpiStrip } from '../components/KpiStrip';
import { ScheduleTable } from '../components/ScheduleTable';
import { advanceSimulation, createBaseline, createStateAtStep } from '../lib/simulation';
import { PRESET_DISRUPTIONS } from '../lib/disruptions';
import type { SimulationState } from '../types/festival';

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
  return (
    <main className="min-h-screen bg-slate-950 px-4 py-6 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-[1800px] space-y-5">
        <header className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="grid size-11 place-items-center rounded-xl border border-emerald-400/20 bg-emerald-400/10 text-emerald-300">
              <Activity aria-hidden="true" className="size-5" />
            </div>
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-emerald-400">Festival operations</p>
              <h1 className="text-xl font-bold tracking-tight text-white sm:text-2xl">Command Center</h1>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <ExportModal state={state} />
            <Link href={`/venues?step=${state.step}`} className="inline-flex items-center gap-2 rounded-lg border border-slate-700 bg-slate-900 px-4 py-2 text-sm font-medium text-slate-300 transition hover:border-slate-500 hover:text-white">
              Venue matrix <ArrowUpRight aria-hidden="true" className="size-4" />
            </Link>
          </div>
        </header>

        <KpiStrip state={state} />
        <DisruptionBar
          activeStep={state.step}
          onSelectStep={(step) => dispatch({ type: 'GO_TO_STEP', step })}
          onNext={() => dispatch({ type: 'NEXT' })}
          onReset={() => dispatch({ type: 'RESET' })}
        />
        <div className="grid gap-5 xl:grid-cols-[minmax(0,7fr)_minmax(320px,3fr)]">
          <ScheduleTable events={state.events} venues={state.venues} />
          <ChangeLogPanel entries={state.changeLog} />
        </div>
        <footer className="pb-2 text-center text-xs text-slate-600">
          Deterministic simulation · Step {state.step} of {PRESET_DISRUPTIONS.length} · Reset restores the baseline plan
        </footer>
      </div>
    </main>
  );
}
