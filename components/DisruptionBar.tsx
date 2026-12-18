import { ArrowRight, Check, RotateCcw } from 'lucide-react';

const steps = [
  'Baseline',
  '1: Speaker Cancels',
  '2: Two Venues Close',
  '3: Sponsor Withdraws (-30% Budget)',
  'Demo: 200-Seat Workshop Crisis',
];

interface DisruptionBarProps {
  activeStep: number;
  onSelectStep: (step: number) => void;
  onNext: () => void;
  onReset: () => void;
}

export function DisruptionBar({ activeStep, onSelectStep, onNext, onReset }: DisruptionBarProps) {
  return (
    <section aria-label="Disruption controls" className="rounded-2xl border border-slate-800 bg-slate-900 p-4 sm:p-5">
      <div className="flex flex-col justify-between gap-4 xl:flex-row xl:items-center">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-slate-500">Simulation timeline</p>
          <h2 className="mt-1 text-lg font-semibold text-white">Disruption control</h2>
        </div>
        <div className="flex flex-wrap gap-2">
          {steps.map((label, index) => {
            const active = activeStep === index;
            const complete = activeStep > index;
            return (
              <button
                key={label}
                type="button"
                aria-current={active ? 'step' : undefined}
                onClick={() => onSelectStep(index)}
                className={`inline-flex items-center gap-2 rounded-full border px-3 py-2 text-xs font-medium transition ${
                  active
                    ? 'border-emerald-400/50 bg-emerald-400/10 text-emerald-200'
                    : complete
                      ? 'border-emerald-900 bg-emerald-950/40 text-emerald-400'
                      : 'border-slate-700 bg-slate-950/60 text-slate-400 hover:border-slate-500 hover:text-slate-200'
                }`}
              >
                {complete && <Check aria-hidden="true" className="size-3.5" />}
                {label}
              </button>
            );
          })}
        </div>
      </div>
      <div className="mt-5 flex flex-wrap items-center gap-2 border-t border-slate-800 pt-4">
        <p className="mr-auto text-sm text-slate-400">Active step <span className="font-semibold text-white">{activeStep}/4</span></p>
        <button
          type="button"
          onClick={onReset}
          className="inline-flex items-center gap-2 rounded-lg border border-slate-700 px-4 py-2 text-sm font-medium text-slate-300 hover:bg-slate-800"
        >
          <RotateCcw aria-hidden="true" className="size-4" /> Reset
        </button>
        <button
          type="button"
          onClick={onNext}
          disabled={activeStep >= steps.length - 1}
          className="inline-flex items-center gap-2 rounded-lg bg-emerald-400 px-4 py-2 text-sm font-bold text-slate-950 transition hover:bg-emerald-300 disabled:cursor-not-allowed disabled:bg-slate-700 disabled:text-slate-400"
        >
          Next Update <ArrowRight aria-hidden="true" className="size-4" />
        </button>
      </div>
    </section>
  );
}
