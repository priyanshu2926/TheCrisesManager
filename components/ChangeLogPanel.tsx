import { ArrowLeftRight, CircleX, ClipboardCheck, UsersRound } from 'lucide-react';
import type { ChangeLogEntry } from '../types/festival';
import { formatINR } from './format';

const actionStyles: Record<ChangeLogEntry['action'], string> = {
  MOVED: 'bg-warn-soft text-warn',
  CANCELLED: 'bg-signal-soft text-signal',
  STAFF_ADJUSTED: 'bg-info-soft text-info',
  LOCKED: 'bg-saved-soft text-saved',
};

function ActionIcon({ action }: { action: ChangeLogEntry['action'] }) {
  if (action === 'MOVED') return <ArrowLeftRight aria-hidden="true" className="size-3.5" />;
  if (action === 'CANCELLED') return <CircleX aria-hidden="true" className="size-3.5" />;
  if (action === 'STAFF_ADJUSTED') return <UsersRound aria-hidden="true" className="size-3.5" />;
  return <ClipboardCheck aria-hidden="true" className="size-3.5" />;
}

export function ChangeLogPanel({
  entries,
  activeStep = 0,
}: {
  entries: ChangeLogEntry[];
  activeStep?: number;
}) {
  const steps = [...new Set(entries.map((entry) => entry.step))].sort((a, b) => a - b);
  return (
    <aside className="panel overflow-hidden rounded-2xl">
      <div className="border-b border-line p-5">
        <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-muted">Audit trail</p>
        <div className="mt-1 flex items-center justify-between gap-3">
          <h2 className="font-display text-2xl font-bold tracking-tight text-ink">Change log</h2>
          <span className="rounded-full bg-paper px-2.5 py-1 text-xs font-semibold text-muted">
            {entries.length}
          </span>
        </div>
      </div>
      <div className="max-h-[720px] space-y-6 overflow-y-auto p-4">
        {steps.length === 0 && (
          <div className="rounded-xl border border-dashed border-line px-4 py-10 text-center">
            <ClipboardCheck aria-hidden="true" className="mx-auto size-6 text-line-strong" />
            <p className="mt-3 text-sm text-ink-soft">No disruptions yet.</p>
            <p className="mt-1 text-xs text-muted">Every move and cancel lands here with a reason.</p>
          </div>
        )}
        {steps.map((step) => {
          const group = entries.filter((entry) => entry.step === step);
          const isActive = step === activeStep;
          return (
            <section
              key={step}
              aria-label={`Step ${step} changes`}
              className={isActive ? 'rounded-xl ring-2 ring-signal/30 ring-offset-2 ring-offset-panel-strong' : ''}
            >
              <div className="mb-3 flex items-center gap-2 px-1">
                <span
                  className={`grid size-7 place-items-center rounded-full text-xs font-bold ${
                    isActive ? 'bg-signal text-white' : 'bg-paper text-ink-soft'
                  }`}
                >
                  {step}
                </span>
                <h3 className="text-xs font-bold uppercase tracking-wide text-ink-soft">
                  {group[0]?.disruptionTitle ?? 'Simulation update'}
                </h3>
              </div>
              <div className="space-y-2 border-l border-line pl-4">
                {group.map((entry) => (
                  <article key={entry.id} className="rounded-xl border border-line bg-panel-strong p-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span
                        className={`inline-flex items-center gap-1.5 rounded-full px-2 py-1 text-[10px] font-bold ${actionStyles[entry.action]}`}
                      >
                        <ActionIcon action={entry.action} /> {entry.action.replace('_', ' ')}
                      </span>
                      <span
                        className={`text-xs font-bold tabular-nums ${
                          entry.costDelta > 0
                            ? 'text-signal'
                            : entry.costDelta < 0
                              ? 'text-saved'
                              : 'text-muted'
                        }`}
                      >
                        {entry.costDelta > 0 ? '+' : ''}
                        {formatINR(entry.costDelta)}
                      </span>
                    </div>
                    <p className="mt-2 font-mono text-xs text-muted">{entry.eventId}</p>
                    <p className="mt-1 text-sm leading-relaxed text-ink-soft">{entry.reason}</p>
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
