import { ArrowRight, Check, RotateCcw } from 'lucide-react';

const steps = [
  { short: 'Baseline', detail: 'Feasible opening plan' },
  { short: 'Speaker out', detail: 'Keynote cancelled' },
  { short: 'Venues close', detail: 'Two halls offline' },
  { short: 'Budget −30%', detail: 'Sponsor withdraws' },
  { short: 'Workshop crisis', detail: '200 vs 120 / 220' },
];

interface DisruptionBarProps {
  activeStep: number;
  onSelectStep: (step: number) => void;
  onNext: () => void;
  onReset: () => void;
}

export function DisruptionBar({ activeStep, onSelectStep, onNext, onReset }: DisruptionBarProps) {
  const atEnd = activeStep >= steps.length - 1;

  return (
    <section aria-label="Disruption controls" className="panel animate-rise-delay-2 rounded-2xl p-5">
      <div className="flex flex-col justify-between gap-4 xl:flex-row xl:items-end">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-muted">Crisis timeline</p>
          <h2 className="mt-1 font-display text-2xl font-bold tracking-tight text-ink">Walk the disruptions</h2>
          <p className="mt-1 max-w-xl text-sm text-muted">
            Judges: Reset → Next Update four times → skim the change log → Export.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={onReset}
            className="inline-flex items-center gap-2 rounded-xl border border-line bg-panel-strong px-4 py-2.5 text-sm font-semibold text-ink-soft transition hover:border-line-strong"
          >
            <RotateCcw aria-hidden="true" className="size-4" /> Reset
          </button>
          <button
            type="button"
            onClick={onNext}
            disabled={atEnd}
            className="inline-flex items-center gap-2 rounded-xl bg-signal px-5 py-2.5 text-sm font-bold text-white transition hover:brightness-110 disabled:cursor-not-allowed disabled:bg-line disabled:text-muted"
          >
            {atEnd ? 'Demo complete' : 'Next Update'}
            {!atEnd && <ArrowRight aria-hidden="true" className="size-4" />}
          </button>
        </div>
      </div>

      <ol className="mt-5 grid gap-2 sm:grid-cols-2 xl:grid-cols-5">
        {steps.map((step, index) => {
          const active = activeStep === index;
          const complete = activeStep > index;
          return (
            <li key={step.short}>
              <button
                type="button"
                aria-current={active ? 'step' : undefined}
                onClick={() => onSelectStep(index)}
                className={`flex w-full items-start gap-3 rounded-xl border px-3 py-3 text-left transition ${
                  active
                    ? 'border-signal bg-signal-soft'
                    : complete
                      ? 'border-saved/40 bg-saved-soft'
                      : 'border-line bg-panel-strong hover:border-line-strong'
                }`}
              >
                <span
                  className={`mt-0.5 grid size-6 shrink-0 place-items-center rounded-full text-[11px] font-bold ${
                    active
                      ? 'bg-signal text-white'
                      : complete
                        ? 'bg-saved text-white'
                        : 'bg-paper text-muted'
                  }`}
                >
                  {complete ? <Check aria-hidden="true" className="size-3.5" /> : index}
                </span>
                <span>
                  <span className="block text-sm font-bold text-ink">{step.short}</span>
                  <span className="mt-0.5 block text-xs text-muted">{step.detail}</span>
                </span>
              </button>
            </li>
          );
        })}
      </ol>
    </section>
  );
}
