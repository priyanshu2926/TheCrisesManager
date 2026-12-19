import { ArrowLeftRight, CircleX, IndianRupee, Sparkles } from 'lucide-react';
import type { SimulationState } from '../types/festival';
import { formatINR } from './format';

const stepBlurbs: Record<number, string> = {
  0: 'Baseline plan locked. Press Next Update to walk the crisis timeline.',
  1: 'A keynote speaker cancelled — that session is off the board.',
  2: 'Convention Hall and Innovation Centre closed. Displaced events reassigned or cut.',
  3: 'Sponsor withdrawal cuts the budget 30%. Lowest-priority spend gets trimmed first.',
  4: 'Demo crisis: 200-person workshop loses its room. Prefer 220 seats; 120 alone cannot serve 200.',
};

export function ImpactStrip({ state }: { state: SimulationState }) {
  const stepEntries = state.changeLog.filter((entry) => entry.step === state.step);
  const moved = stepEntries.filter((entry) => entry.action === 'MOVED').length;
  const cancelled = stepEntries.filter((entry) => entry.action === 'CANCELLED').length;
  const staffed = stepEntries.filter((entry) => entry.action === 'STAFF_ADJUSTED').length;
  const costDelta = stepEntries.reduce((sum, entry) => sum + entry.costDelta, 0);
  const workshop = state.events.find((event) => event.id === 'EVT-16');
  const workshopNote =
    state.step === 4 && workshop
      ? workshop.status === 'CANCELLED'
        ? 'Workshop cancelled — no affordable 220-seat option stayed open.'
        : `Workshop now in ${state.venues.find((venue) => venue.id === workshop.venueId)?.name ?? 'a new room'} (${workshop.status}).`
      : null;

  return (
    <section
      aria-label="Impact of latest update"
      className="panel animate-rise-delay-1 overflow-hidden rounded-2xl"
    >
      <div className="grid gap-0 lg:grid-cols-[1.4fr_1fr]">
        <div className="border-b border-line p-5 lg:border-b-0 lg:border-r">
          <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-muted">
            Step {state.step} impact
          </p>
          <p className="mt-2 max-w-2xl text-base leading-relaxed text-ink-soft">
            {stepBlurbs[state.step] ?? 'Simulation update applied.'}
          </p>
          {workshopNote && (
            <p className="mt-3 inline-flex items-start gap-2 rounded-lg bg-warn-soft px-3 py-2 text-sm text-warn">
              <Sparkles aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
              {workshopNote}
            </p>
          )}
        </div>
        <div className="grid grid-cols-2 gap-px bg-line sm:grid-cols-4 lg:grid-cols-2 xl:grid-cols-4">
          <Metric icon={ArrowLeftRight} label="Moved" value={String(moved)} tone="text-warn" />
          <Metric icon={CircleX} label="Cancelled" value={String(cancelled)} tone="text-signal" />
          <Metric icon={Sparkles} label="Staff tweaks" value={String(staffed)} tone="text-info" />
          <Metric
            icon={IndianRupee}
            label="Spend Δ"
            value={`${costDelta > 0 ? '+' : ''}${formatINR(costDelta)}`}
            tone={costDelta > 0 ? 'text-signal' : costDelta < 0 ? 'text-saved' : 'text-muted'}
          />
        </div>
      </div>
    </section>
  );
}

function Metric({
  icon: Icon,
  label,
  value,
  tone,
}: {
  icon: typeof ArrowLeftRight;
  label: string;
  value: string;
  tone: string;
}) {
  return (
    <div className="bg-panel-strong px-4 py-4">
      <div className="flex items-center justify-between gap-2">
        <p className="text-[11px] font-semibold uppercase tracking-wide text-muted">{label}</p>
        <Icon aria-hidden="true" className={`size-3.5 ${tone}`} />
      </div>
      <p className={`mt-2 font-display text-xl font-bold tabular-nums ${tone}`}>{value}</p>
    </div>
  );
}
