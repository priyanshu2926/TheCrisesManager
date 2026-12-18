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
    <main className="min-h-screen bg-slate-950 px-4 py-6 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-[1800px] space-y-5">
        <header className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="grid size-11 place-items-center rounded-xl border border-sky-400/20 bg-sky-400/10 text-sky-300">
              <MapPinned aria-hidden="true" className="size-5" />
            </div>
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-sky-400">Festival operations · Step {state.step}</p>
              <h1 className="text-xl font-bold tracking-tight text-white sm:text-2xl">Venue & Volunteer Matrix</h1>
            </div>
          </div>
          <Link href="/" className="inline-flex items-center gap-2 rounded-lg border border-slate-700 bg-slate-900 px-4 py-2 text-sm font-medium text-slate-300 transition hover:border-slate-500 hover:text-white">
            <ArrowLeft aria-hidden="true" className="size-4" /> Command Center
          </Link>
        </header>
        <VenueMatrix state={state} />
      </div>
    </main>
  );
}
