'use client';

import { useEffect, useReducer, useState } from 'react';
import Link from 'next/link';
import { ArrowUpRight, PlayCircle, RotateCcw, Siren, SlidersHorizontal, Undo2 } from 'lucide-react';
import { AssignmentModal } from '../components/AssignmentModal';
import { ChangeLogPanel } from '../components/ChangeLogPanel';
import { DisruptionBar } from '../components/DisruptionBar';
import { ExportModal } from '../components/ExportModal';
import { ImpactStrip } from '../components/ImpactStrip';
import { KpiStrip } from '../components/KpiStrip';
import { OperatePanel } from '../components/OperatePanel';
import { ScheduleTable } from '../components/ScheduleTable';
import { applyManualAssignment } from '../lib/manualAssign';
import { PRESET_DISRUPTIONS, type Disruption } from '../lib/disruptions';
import { advanceSimulation, applyCustomDisruption, createBaseline, createStateAtStep } from '../lib/simulation';
import type { SimulationState } from '../types/festival';
import { formatINR } from '../components/format';

type Mode = 'DEMO' | 'OPERATE';
type Workspace = { mode: Mode; state: SimulationState; history: SimulationState[] };
type Action =
  | { type: 'NEXT' }
  | { type: 'RESET' }
  | { type: 'GO_TO_STEP'; step: number }
  | { type: 'COMMIT'; next: SimulationState }
  | { type: 'UNDO' }
  | { type: 'SELECT_MODE'; mode: Mode }
  | { type: 'HYDRATE'; workspace: Workspace };

const STORAGE_KEY = 'crisis-manager-workspace-v1';
const initialWorkspace = (): Workspace => ({ mode: 'DEMO', state: createBaseline(), history: [] });

function remember(workspace: Workspace, next: SimulationState): Workspace {
  return { ...workspace, state: next, history: [...workspace.history, workspace.state].slice(-20) };
}

function reducer(workspace: Workspace, action: Action): Workspace {
  if (action.type === 'HYDRATE') return action.workspace;
  if (action.type === 'COMMIT') return remember(workspace, action.next);
  if (action.type === 'UNDO') {
    const previous = workspace.history.at(-1);
    return previous ? { ...workspace, state: previous, history: workspace.history.slice(0, -1) } : workspace;
  }
  if (action.type === 'RESET') return { ...workspace, state: createBaseline(), history: [] };
  if (action.type === 'SELECT_MODE') {
    return action.mode === workspace.mode ? workspace : { mode: action.mode, state: createBaseline(), history: [] };
  }
  if (action.type === 'NEXT') return remember(workspace, advanceSimulation(workspace.state));
  const targetStep = Math.max(0, Math.min(PRESET_DISRUPTIONS.length, action.step));
  return targetStep === workspace.state.step ? workspace : remember(workspace, createStateAtStep(targetStep));
}

function readSavedWorkspace(): Workspace | undefined {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return undefined;
    const saved: unknown = JSON.parse(raw);
    if (
      typeof saved === 'object' && saved !== null && 'state' in saved && 'mode' in saved &&
      ((saved as Workspace).mode === 'DEMO' || (saved as Workspace).mode === 'OPERATE') &&
      Array.isArray((saved as Workspace).history)
    ) return saved as Workspace;
  } catch {
    // A malformed saved workspace should never stop the planner from opening.
  }
  return undefined;
}

export default function HomePage() {
  const [workspace, dispatch] = useReducer(reducer, undefined, initialWorkspace);
  const [readyToSave, setReadyToSave] = useState(false);
  const [editingEventId, setEditingEventId] = useState<string | null>(null);
  const state = workspace.state;
  const isDemo = workspace.mode === 'DEMO';

  useEffect(() => {
    const saved = readSavedWorkspace();
    if (saved) dispatch({ type: 'HYDRATE', workspace: saved });
    setReadyToSave(true);
  }, []);

  useEffect(() => {
    if (readyToSave) window.localStorage.setItem(STORAGE_KEY, JSON.stringify(workspace));
  }, [workspace, readyToSave]);

  const changedEventIds = [...new Set(state.changeLog.filter((entry) => entry.step === state.step).map((entry) => entry.eventId))];
  const feasible = state.events.filter((event) => event.status !== 'CANCELLED').length;

  function inject(disruption: Disruption): string | undefined {
    try {
      dispatch({ type: 'COMMIT', next: applyCustomDisruption(state, disruption) });
      return undefined;
    } catch (error: unknown) {
      return error instanceof Error ? error.message : 'The crisis could not be applied.';
    }
  }

  function assign(eventId: string, slot: string, venueId: string): void {
    dispatch({ type: 'COMMIT', next: applyManualAssignment(state, eventId, slot, venueId) });
  }

  function selectMode(mode: Mode): void {
    if (mode !== workspace.mode && workspace.history.length > 0 && !window.confirm('Switching modes starts a fresh workspace. Your current local scenario will be replaced. Continue?')) return;
    dispatch({ type: 'SELECT_MODE', mode });
  }

  function resetScenario(): void {
    if (workspace.history.length > 0 && !window.confirm('Start over from the baseline? The current local scenario will be replaced.')) return;
    dispatch({ type: 'RESET' });
  }

  return (
    <main className="min-h-screen px-4 py-6 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-[1800px] space-y-5">
        <header className="panel animate-rise overflow-hidden rounded-3xl">
          <div className="grid gap-0 lg:grid-cols-[1.35fr_0.85fr]">
            <div className="relative overflow-hidden border-b border-line p-6 sm:p-8 lg:border-b-0 lg:border-r">
              <div aria-hidden="true" className="pointer-events-none absolute -right-16 -top-20 size-64 rounded-full bg-signal/10 blur-2xl" />
              <div className="relative flex flex-wrap items-center gap-3">
                <span className="inline-flex items-center gap-2 rounded-full bg-signal-soft px-3 py-1 text-[11px] font-bold uppercase tracking-[0.18em] text-signal"><Siren aria-hidden="true" className="size-3.5" /> {isDemo ? 'Demo replay' : 'Live operating workspace'}</span>
                <span className="text-xs font-semibold text-muted">5,000 attendees · 50 volunteers · 10 venues · 30 events</span>
              </div>
              <h1 className="brand-mark relative mt-5 font-display text-4xl font-extrabold leading-[0.95] tracking-tight text-ink sm:text-5xl lg:text-6xl">The Crisis<br />Manager</h1>
              <p className="relative mt-4 max-w-xl text-base leading-relaxed text-ink-soft sm:text-lg">{isDemo ? 'See the planner protect the festival through a preset crisis sequence.' : 'Model the crisis in front of you, then make and validate the next operational move.'}</p>
              <div className="relative mt-6 flex flex-wrap items-center gap-2">
                <ExportModal state={state} />
                {isDemo ? <Link href={`/venues?step=${state.step}`} className="inline-flex items-center gap-2 rounded-xl border border-line bg-panel-strong px-4 py-2.5 text-sm font-semibold text-ink-soft transition hover:border-line-strong hover:text-ink">Venue matrix <ArrowUpRight aria-hidden="true" className="size-4" /></Link> : null}
                {workspace.history.length > 0 ? <button type="button" onClick={() => dispatch({ type: 'UNDO' })} className="inline-flex items-center gap-2 rounded-xl border border-line bg-panel-strong px-4 py-2.5 text-sm font-semibold text-ink-soft transition hover:border-line-strong hover:text-ink"><Undo2 aria-hidden="true" className="size-4" /> Undo</button> : null}
                {!isDemo ? <button type="button" onClick={resetScenario} className="inline-flex items-center gap-2 rounded-xl border border-line bg-panel-strong px-4 py-2.5 text-sm font-semibold text-ink-soft transition hover:border-line-strong hover:text-ink"><RotateCcw aria-hidden="true" className="size-4" /> Start over</button> : null}
              </div>
            </div>
            <div className="grid grid-rows-[auto_1fr] bg-ink text-white">
              <div className="border-b border-white/10 p-6 sm:p-8">
                <div className="flex rounded-xl bg-white/10 p-1" role="tablist" aria-label="Workspace mode">
                  <button type="button" role="tab" aria-selected={isDemo} onClick={() => selectMode('DEMO')} className={`flex flex-1 items-center justify-center gap-2 rounded-lg px-3 py-2 text-sm font-semibold ${isDemo ? 'bg-white text-ink' : 'text-white/70 hover:text-white'}`}><PlayCircle aria-hidden="true" className="size-4" /> Demo</button>
                  <button type="button" role="tab" aria-selected={!isDemo} onClick={() => selectMode('OPERATE')} className={`flex flex-1 items-center justify-center gap-2 rounded-lg px-3 py-2 text-sm font-semibold ${!isDemo ? 'bg-white text-ink' : 'text-white/70 hover:text-white'}`}><SlidersHorizontal aria-hidden="true" className="size-4" /> Operate</button>
                </div>
                <p className="mt-4 text-[11px] font-semibold uppercase tracking-[0.22em] text-white/55">{isDemo ? 'Sample scenario · 60 seconds' : 'Your scenario · autosaved locally'}</p>
                <p className="mt-3 text-sm leading-relaxed text-white/85">{isDemo ? 'Use Next Update to replay the supplied speaker, venue, budget, and workshop disruptions.' : 'Inject a real disruption below. Each action is validated, recorded, and can be undone.'}</p>
              </div>
              <div className="grid grid-cols-2 gap-px bg-white/10">
                <Stat label="Still running" value={`${feasible}/30`} /><Stat label="Funds left" value={formatINR(state.remainingFunds)} /><Stat label="Case score" value={`${state.score.total.toFixed(0)}`} hint="/100" /><Stat label={isDemo ? 'Crisis step' : 'Actions saved'} value={isDemo ? `${state.step}/4` : `${workspace.history.length}`} />
              </div>
            </div>
          </div>
        </header>
        <KpiStrip state={state} />
        {isDemo ? <DisruptionBar activeStep={state.step} onSelectStep={(step) => dispatch({ type: 'GO_TO_STEP', step })} onNext={() => dispatch({ type: 'NEXT' })} onReset={() => dispatch({ type: 'RESET' })} /> : <OperatePanel state={state} onInject={inject} />}
        <ImpactStrip state={state} />
        <div className="grid gap-5 xl:grid-cols-[minmax(0,7fr)_minmax(320px,3fr)]">
          <ScheduleTable events={state.events} venues={state.venues} changedEventIds={changedEventIds} step={state.step} onEditEvent={isDemo ? undefined : setEditingEventId} />
          <ChangeLogPanel entries={state.changeLog} activeStep={state.step} />
        </div>
        <footer className="pb-4 text-center text-xs text-muted">{isDemo ? 'Deterministic replay · completed events stay locked · infeasible assignments earn no credit' : 'Saved on this device · completed events remain locked · every manual move is constraint-checked'}</footer>
      </div>
      {!isDemo ? <AssignmentModal state={state} eventId={editingEventId} onClose={() => setEditingEventId(null)} onApply={assign} /> : null}
    </main>
  );
}

function Stat({ label, value, hint }: { label: string; value: string; hint?: string }) {
  return <div className="bg-ink px-5 py-5"><p className="text-[11px] font-semibold uppercase tracking-wide text-white/50">{label}</p><p className="mt-2 font-display text-2xl font-bold tabular-nums tracking-tight">{value}{hint ? <span className="ml-1 text-sm font-semibold text-white/45">{hint}</span> : null}</p></div>;
}
