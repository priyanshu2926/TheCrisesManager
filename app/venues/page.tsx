import Link from 'next/link';
import { ArrowLeft, MapPinned } from 'lucide-react';
import { VenueMatrix } from '../../components/VenueMatrix';
import { createStateAtStep } from '../../lib/simulation';
import { PRESET_DISRUPTIONS } from '../../lib/disruptions';

type PageProps = {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

export default async function VenuesPage({ searchParams }: PageProps) {
  const params = await searchParams;
  const parsedStep = typeof params.step === 'string' ? Number(params.step) : 0;
  const targetStep = Number.isInteger(parsedStep)
    ? Math.max(0, Math.min(PRESET_DISRUPTIONS.length, parsedStep))
    : 0;
  const state = createStateAtStep(targetStep);

  return (
    <main className="min-h-screen px-4 py-6 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-[1800px] space-y-5">
        <header className="panel flex flex-wrap items-center justify-between gap-4 rounded-3xl p-6">
          <div className="flex items-center gap-3">
            <div className="grid size-11 place-items-center rounded-xl bg-info-soft text-info">
              <MapPinned aria-hidden="true" className="size-5" />
            </div>
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-muted">
                The Crisis Manager · Step {state.step}
              </p>
              <h1 className="font-display text-2xl font-bold tracking-tight text-ink sm:text-3xl">
                Venue & volunteer matrix
              </h1>
            </div>
          </div>
          <Link
            href="/"
            className="inline-flex items-center gap-2 rounded-xl border border-line bg-panel-strong px-4 py-2.5 text-sm font-semibold text-ink-soft transition hover:border-line-strong hover:text-ink"
          >
            <ArrowLeft aria-hidden="true" className="size-4" /> Back to crisis desk
          </Link>
        </header>
        <VenueMatrix state={state} />
      </div>
    </main>
  );
}
