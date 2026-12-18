import { ArrowLeftRight, CircleX, ClipboardCheck, UsersRound } from 'lucide-react';
import type { ChangeLogEntry } from '../types/festival';
import { formatINR } from './format';

const actionStyles: Record<ChangeLogEntry['action'], string> = {
  MOVED: 'bg-amber-400/10 text-amber-300',
  CANCELLED: 'bg-rose-400/10 text-rose-300',
  STAFF_ADJUSTED: 'bg-sky-400/10 text-sky-300',
  LOCKED: 'bg-emerald-400/10 text-emerald-300',
};

function ActionIcon({ action }: { action: ChangeLogEntry['action'] }) {
  if (action === 'MOVED') return <ArrowLeftRight aria-hidden="true" className="size-3.5" />;
  if (action === 'CANCELLED') return <CircleX aria-hidden="true" className="size-3.5" />;
  if (action === 'STAFF_ADJUSTED') return <UsersRound aria-hidden="true" className="size-3.5" />;
  return <ClipboardCheck aria-hidden="true" className="size-3.5" />;
}

export function ChangeLogPanel({ entries }: { entries: ChangeLogEntry[] }) {
  const steps = [...new Set(entries.map((entry) => entry.step))].sort((a, b) => a - b);
  return (
    <aside className="rounded-2xl border border-slate-800 bg-slate-900">
      <div className="border-b border-slate-800 p-5">
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-slate-500">Audit trail</p>
        <div className="mt-1 flex items-center justify-between gap-3">
          <h2 className="text-lg font-semibold text-white">Change log</h2>
          <span className="rounded-full bg-slate-800 px-2.5 py-1 text-xs text-slate-400">{entries.length} entries</span>
        </div>
      </div>
      <div className="max-h-[720px] space-y-6 overflow-y-auto p-4">
        {steps.length === 0 && (
          <div className="rounded-xl border border-dashed border-slate-700 px-4 py-10 text-center">
            <ClipboardCheck aria-hidden="true" className="mx-auto size-6 text-slate-600" />
            <p className="mt-3 text-sm text-slate-400">No disruptions applied.</p>
            <p className="mt-1 text-xs text-slate-600">Every action will be recorded here.</p>
          </div>
        )}
        {steps.map((step) => {
          const group = entries.filter((entry) => entry.step === step);
          return (
            <section key={step} aria-label={`Step ${step} changes`}>
              <div className="mb-3 flex items-center gap-2">
                <span className="grid size-7 place-items-center rounded-full border border-slate-700 bg-slate-950 text-xs font-bold text-emerald-300">{step}</span>
                <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-300">{group[0]?.disruptionTitle ?? 'Simulation update'}</h3>
              </div>
              <div className="space-y-2 border-l border-slate-800 pl-4">
                {group.map((entry) => (
                  <article key={entry.id} className="rounded-xl border border-slate-800 bg-slate-950/70 p-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className={`inline-flex items-center gap-1.5 rounded-full px-2 py-1 text-[10px] font-bold ${actionStyles[entry.action]}`}>
                        <ActionIcon action={entry.action} /> {entry.action.replace('_', ' ')}
                      </span>
                      <span className={`text-xs font-semibold tabular-nums ${entry.costDelta > 0 ? 'text-rose-300' : entry.costDelta < 0 ? 'text-emerald-300' : 'text-slate-500'}`}>
                        {entry.costDelta > 0 ? '+' : ''}{formatINR(entry.costDelta)}
                      </span>
                    </div>
                    <p className="mt-2 font-mono text-xs text-slate-400">{entry.eventId}</p>
                    <p className="mt-1 text-sm leading-relaxed text-slate-300">{entry.reason}</p>
                  </article>
                ))}
              </div>
            </section>
          );
        })}
      </div>
    </aside>
  );
}
