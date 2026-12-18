import { Activity, BadgeCheck, Banknote, CalendarCheck2, UsersRound, Wallet } from 'lucide-react';
import type { SimulationState } from '../types/festival';
import { checkAuditConsistency } from '../lib/scoring';
import { validateSchedule } from '../lib/scheduler';
import { formatINR } from './format';

export function KpiStrip({ state }: { state: SimulationState }) {
  const audit = checkAuditConsistency(state);
  const validation = validateSchedule(state);
  const invalidEvents = new Set(
    validation.violations.flatMap((violation) => violation.eventId === null ? [] : [violation.eventId]),
  );
  const overBudget = validation.violations.some((violation) => violation.code === 'BUDGET_EXCEEDED');
  const feasibleCount = state.events.filter(
    (event) => event.status !== 'CANCELLED' && !invalidEvents.has(event.id) && !overBudget,
  ).length;
  const metrics = [
    { label: 'Total budget', value: formatINR(state.totalBudget), icon: Wallet, tone: 'text-violet-300' },
    { label: 'Total spend', value: formatINR(state.totalSpend), icon: Banknote, tone: 'text-sky-300' },
    {
      label: 'Remaining funds',
      value: formatINR(state.remainingFunds),
      icon: Activity,
      tone: state.remainingFunds < 0 ? 'text-rose-300' : 'text-emerald-300',
    },
    { label: 'Unassigned volunteers', value: state.unassignedVolunteers.length.toLocaleString('en-IN'), icon: UsersRound, tone: 'text-amber-300' },
    { label: 'Feasible events', value: `${feasibleCount}/${state.events.length}`, icon: CalendarCheck2, tone: 'text-emerald-300' },
    { label: 'Live case score', value: `${state.score.total.toFixed(1)} / 100`, icon: BadgeCheck, tone: 'text-sky-300' },
  ];

  return (
    <section aria-label="Festival key performance indicators" className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 2xl:grid-cols-7">
      {metrics.map(({ label, value, icon: Icon, tone }) => (
        <article key={label} className="min-w-0 rounded-2xl border border-slate-800 bg-slate-900 p-4 shadow-lg shadow-black/10">
          <div className="flex items-center justify-between gap-2">
            <p className="text-xs font-medium uppercase tracking-wide text-slate-400">{label}</p>
            <Icon aria-hidden="true" className={`size-4 shrink-0 ${tone}`} />
          </div>
          <p className={`mt-3 truncate text-lg font-semibold tabular-nums ${tone}`}>{value}</p>
        </article>
      ))}
      <article className={`rounded-2xl border p-4 ${audit.isConsistent ? 'border-emerald-900 bg-emerald-950/40' : 'border-rose-900 bg-rose-950/40'}`}>
        <p className="text-xs font-medium uppercase tracking-wide text-slate-400">Audit consistency</p>
        <div className={`mt-3 inline-flex items-center gap-2 text-sm font-semibold ${audit.isConsistent ? 'text-emerald-300' : 'text-rose-300'}`}>
          <span className={`size-2 rounded-full ${audit.isConsistent ? 'bg-emerald-400' : 'bg-rose-400'}`} />
          {audit.isConsistent ? 'PASS' : `FAIL · ${audit.issues.length}`}
        </div>
      </article>
    </section>
  );
}
