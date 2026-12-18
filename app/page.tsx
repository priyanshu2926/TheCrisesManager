'use client';

import { useReducer } from 'react';
import Link from 'next/link';
import { Activity, ArrowUpRight } from 'lucide-react';
import { ChangeLogPanel } from '../components/ChangeLogPanel';
import { DisruptionBar } from '../components/DisruptionBar';
import { KpiStrip } from '../components/KpiStrip';
import { ScheduleTable } from '../components/ScheduleTable';
import { festivalSeed } from '../data/festivalSeed';
import { applyDisruption, PRESET_DISRUPTIONS } from '../lib/disruptions';
import { attachScore } from '../lib/scoring';
import { buildFeasibleBaseline } from '../lib/scheduler';
import type { SimulationState } from '../types/festival';

type Action = { type: 'NEXT' } | { type: 'RESET' } | { type: 'GO_TO_STEP'; step: number };

function createBaseline(): SimulationState {
  const baseline = buildFeasibleBaseline(
    festivalSeed.venues,
    festivalSeed.volunteers,
    festivalSeed.events,
    festivalSeed.totalBudget,
  );
  return attachScore({
    step: 0,
    totalBudget: festivalSeed.totalBudget,
    totalSpend: baseline.totalSpend,
    remainingFunds: baseline.remainingFunds,
    unassignedVolunteers: baseline.unassignedVolunteers,
    venues: festivalSeed.venues,
    volunteers: festivalSeed.volunteers,
    events: baseline.events,
    changeLog: baseline.changeLog,
    score: { completedEvents: 0, budgetEfficiency: 0, resourceAllocation: 0, adaptation: 0, consistency: 0, total: 0 },
  });
}

function advance(state: SimulationState): SimulationState {
  const disruption = PRESET_DISRUPTIONS[state.step];
  return disruption ? attachScore(applyDisruption(state, disruption)) : state;
}

function reducer(state: SimulationState, action: Action): SimulationState {
  if (action.type === 'RESET') return createBaseline();
  if (action.type === 'NEXT') return advance(state);
  const targetStep = Math.max(0, Math.min(PRESET_DISRUPTIONS.length, action.step));
  if (targetStep === state.step) return state;
  let replayed = createBaseline();
  while (replayed.step < targetStep) replayed = advance(replayed);
  return replayed;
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
          <Link href="/venues" className="inline-flex items-center gap-2 rounded-lg border border-slate-700 bg-slate-900 px-4 py-2 text-sm font-medium text-slate-300 transition hover:border-slate-500 hover:text-white">
            Venue matrix <ArrowUpRight aria-hidden="true" className="size-4" />
          </Link>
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
