import { Activity, BadgeCheck, Banknote, CalendarCheck2, UsersRound, Wallet } from 'lucide-react';
import type { SimulationState } from '../types/festival';
import { checkAuditConsistency } from '../lib/scoring';
import { validateSchedule } from '../lib/scheduler';
import { formatINR } from './format';

export function KpiStrip({ state }: { state: SimulationState }) {
  const audit = checkAuditConsistency(state);
  const validation = validateSchedule(state);
  const invalidEvents = new Set(
    validation.violations.flatMap((violation) => (violation.eventId === null ? [] : [violation.eventId])),
  );
  const overBudget = validation.violations.some((violation) => violation.code === 'BUDGET_EXCEEDED');
  const feasibleCount = state.events.filter(
    (event) => event.status !== 'CANCELLED' && !invalidEvents.has(event.id) && !overBudget,
  ).length;

  const metrics = [
    { label: 'Budget', value: formatINR(state.totalBudget), icon: Wallet, tone: 'text-info' },
    { label: 'Spend', value: formatINR(state.totalSpend), icon: Banknote, tone: 'text-ink' },
    {
      label: 'Remaining',
      value: formatINR(state.remainingFunds),
      icon: Activity,
      tone: state.remainingFunds < 0 ? 'text-signal' : 'text-saved',
    },
    {
      label: 'Unassigned staff',
      value: state.unassignedVolunteers.length.toLocaleString('en-IN'),
      icon: UsersRound,
      tone: 'text-warn',
    },
    {
      label: 'Feasible events',
      value: `${feasibleCount}/${state.events.length}`,
      icon: CalendarCheck2,
      tone: 'text-saved',
    },
    {
      label: 'Case score',
      value: `${state.score.total.toFixed(1)}`,
      icon: BadgeCheck,
      tone: 'text-info',
      suffix: '/100',
    },
  ];

  return (
    <section
      aria-label="Festival key performance indicators"
      className="animate-rise-delay-1 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 2xl:grid-cols-7"
    >
      {metrics.map(({ label, value, icon: Icon, tone, suffix }) => (
        <article key={label} className="panel min-w-0 rounded-2xl p-4">
          <div className="flex items-center justify-between gap-2">
            <p className="text-[11px] font-semibold uppercase tracking-wide text-muted">{label}</p>
            <Icon aria-hidden="true" className={`size-4 shrink-0 ${tone}`} />
          </div>
          <p className={`mt-3 truncate font-display text-2xl font-bold tabular-nums leading-none ${tone}`}>
            {value}
            {suffix ? <span className="ml-1 text-sm font-semibold text-muted">{suffix}</span> : null}
          </p>
        </article>
      ))}
      <article
        className={`rounded-2xl border p-4 shadow-[var(--shadow)] ${
          audit.isConsistent
            ? 'border-saved/30 bg-saved-soft'
            : 'border-signal/30 bg-signal-soft'
        }`}
      >
        <p className="text-[11px] font-semibold uppercase tracking-wide text-muted">Audit</p>
        <div
          className={`mt-3 inline-flex items-center gap-2 font-display text-lg font-bold ${
            audit.isConsistent ? 'text-saved' : 'text-signal'
          }`}
        >
          <span className={`size-2 rounded-full ${audit.isConsistent ? 'bg-saved' : 'bg-signal'}`} />
          {audit.isConsistent ? 'PASS' : `FAIL · ${audit.issues.length}`}
        </div>
      </article>
    </section>
  );
}
