'use client';

import { useEffect, useMemo, useState } from 'react';
import { AlertTriangle, Ban, Landmark, Wallet } from 'lucide-react';
import type { Disruption } from '../lib/disruptions';
import type { SimulationState } from '../types/festival';
import { formatINR } from './format';

type CrisisKind = 'SPEAKER_CANCELLED' | 'VENUES_CLOSED' | 'SPONSOR_WITHDRAWAL';

interface OperatePanelProps {
  state: SimulationState;
  onInject: (disruption: Disruption) => string | undefined;
}

export function OperatePanel({ state, onInject }: OperatePanelProps) {
  const [kind, setKind] = useState<CrisisKind>('SPEAKER_CANCELLED');
  const [eventId, setEventId] = useState('EVT-03');
  const [venueIds, setVenueIds] = useState<string[]>(['VEN-03', 'VEN-04']);
  const [cutMode, setCutMode] = useState<'percentage' | 'amount'>('percentage');
  const [percentage, setPercentage] = useState(30);
  const [amount, setAmount] = useState(150_000);
  const [error, setError] = useState('');

  const cancellableEvents = useMemo(
    () =>
      state.events.filter(
        (event) => event.status !== 'COMPLETED' && event.status !== 'CANCELLED',
      ),
    [state.events],
  );

  const openVenues = useMemo(
    () => state.venues.filter((venue) => !venue.isClosed),
    [state.venues],
  );

  useEffect(() => {
    if (cancellableEvents.length > 0 && !cancellableEvents.some((event) => event.id === eventId)) {
      setEventId(cancellableEvents[0].id);
    }
  }, [cancellableEvents, eventId]);

  useEffect(() => {
    setVenueIds((current) => current.filter((id) => openVenues.some((venue) => venue.id === id)));
  }, [openVenues]);

  function toggleVenue(id: string): void {
    setVenueIds((current) =>
      current.includes(id) ? current.filter((item) => item !== id) : [...current, id],
    );
  }

  function runCrisis(): void {
    setError('');
    try {
      if (kind === 'SPEAKER_CANCELLED') {
        if (!eventId) throw new Error('Pick an event to cancel.');
        const message = onInject({
          type: 'SPEAKER_CANCELLED',
          eventId,
          title: `Ops: speaker cancelled (${eventId})`,
        });
        if (message) throw new Error(message);
        return;
      }
      if (kind === 'VENUES_CLOSED') {
        if (venueIds.length === 0) throw new Error('Pick at least one venue to close.');
        const message = onInject({
          type: 'VENUES_CLOSED',
          venueIds,
          title: `Ops: closed ${venueIds.length} venue${venueIds.length === 1 ? '' : 's'}`,
        });
        if (message) throw new Error(message);
        return;
      }
      if (cutMode === 'percentage') {
        const message = onInject({
          type: 'SPONSOR_WITHDRAWAL',
          percentage,
          title: `Ops: budget cut ${percentage}%`,
        });
        if (message) throw new Error(message);
      } else {
        const message = onInject({
          type: 'SPONSOR_WITHDRAWAL',
          amount,
          title: `Ops: budget cut ${formatINR(amount)}`,
        });
        if (message) throw new Error(message);
      }
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Could not apply crisis.');
    }
  }

  return (
    <section aria-label="Operate festival controls" className="panel animate-rise-delay-2 rounded-2xl p-5">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-muted">Operate mode</p>
          <h2 className="mt-1 font-display text-2xl font-bold tracking-tight text-ink">Inject a crisis</h2>
          <p className="mt-1 max-w-2xl text-sm text-muted">
            Cancel a speaker, close venues, or cut the budget. The planner replans upcoming events; completed
            ones stay locked. Click any schedule row to manually fix an assignment.
          </p>
        </div>
        <div className="rounded-xl bg-paper px-4 py-3 text-sm text-ink-soft">
          Budget {formatINR(state.totalBudget)} · Spend {formatINR(state.totalSpend)}
        </div>
      </div>

      <div className="mt-5 flex flex-wrap gap-2" role="tablist" aria-label="Crisis type">
        {(
          [
            { id: 'SPEAKER_CANCELLED', label: 'Cancel speaker', icon: Ban },
            { id: 'VENUES_CLOSED', label: 'Close venues', icon: Landmark },
            { id: 'SPONSOR_WITHDRAWAL', label: 'Cut budget', icon: Wallet },
          ] as const
        ).map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            type="button"
            role="tab"
            aria-selected={kind === id}
            onClick={() => setKind(id)}
            className={`inline-flex items-center gap-2 rounded-xl border px-3 py-2 text-sm font-semibold transition ${
              kind === id
                ? 'border-signal bg-signal-soft text-signal'
                : 'border-line bg-panel-strong text-ink-soft hover:border-line-strong'
            }`}
          >
            <Icon aria-hidden="true" className="size-4" />
            {label}
          </button>
        ))}
      </div>

      <div className="mt-4 rounded-xl border border-line bg-panel-strong p-4">
        {kind === 'SPEAKER_CANCELLED' && (
          <label className="block text-sm">
            <span className="font-semibold text-ink">Event</span>
            <select
              value={eventId}
              onChange={(event) => setEventId(event.target.value)}
              className="mt-2 w-full rounded-lg border border-line bg-paper px-3 py-2 text-ink"
            >
              {cancellableEvents.map((event) => (
                <option key={event.id} value={event.id}>
                  {event.id} — {event.name}
                </option>
              ))}
            </select>
          </label>
        )}

        {kind === 'VENUES_CLOSED' && (
          <div>
            <p className="text-sm font-semibold text-ink">Open venues to close</p>
            <div className="mt-3 flex flex-wrap gap-2">
              {openVenues.map((venue) => {
                const selected = venueIds.includes(venue.id);
                return (
                  <button
                    key={venue.id}
                    type="button"
                    aria-pressed={selected}
                    onClick={() => toggleVenue(venue.id)}
                    className={`rounded-lg border px-3 py-2 text-left text-xs transition ${
                      selected
                        ? 'border-signal bg-signal-soft text-signal'
                        : 'border-line bg-paper text-ink-soft'
                    }`}
                  >
                    <span className="block font-bold">{venue.name}</span>
                    <span className="text-muted">
                      {venue.capacity.toLocaleString('en-IN')} seats · {formatINR(venue.costPerSlot)}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {kind === 'SPONSOR_WITHDRAWAL' && (
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="flex gap-2">
              <button
                type="button"
                aria-pressed={cutMode === 'percentage'}
                onClick={() => setCutMode('percentage')}
                className={`rounded-lg px-3 py-2 text-sm font-semibold ${
                  cutMode === 'percentage' ? 'bg-ink text-white' : 'bg-paper text-muted'
                }`}
              >
                Percent
              </button>
              <button
                type="button"
                aria-pressed={cutMode === 'amount'}
                onClick={() => setCutMode('amount')}
                className={`rounded-lg px-3 py-2 text-sm font-semibold ${
                  cutMode === 'amount' ? 'bg-ink text-white' : 'bg-paper text-muted'
                }`}
              >
                Amount
              </button>
            </div>
            {cutMode === 'percentage' ? (
              <label className="block text-sm">
                <span className="font-semibold text-ink">Cut %</span>
                <input
                  type="number"
                  min={1}
                  max={100}
                  value={percentage}
                  onChange={(event) => setPercentage(Number(event.target.value))}
                  className="mt-2 w-full rounded-lg border border-line bg-paper px-3 py-2 text-ink"
                />
              </label>
            ) : (
              <label className="block text-sm">
                <span className="font-semibold text-ink">Cut amount (INR)</span>
                <input
                  type="number"
                  min={0}
                  step={1000}
                  value={amount}
                  onChange={(event) => setAmount(Number(event.target.value))}
                  className="mt-2 w-full rounded-lg border border-line bg-paper px-3 py-2 text-ink"
                />
              </label>
            )}
          </div>
        )}
      </div>

      {error && (
        <p className="mt-3 inline-flex items-center gap-2 text-sm text-signal">
          <AlertTriangle aria-hidden="true" className="size-4" />
          {error}
        </p>
      )}

      <div className="mt-4">
        <button
          type="button"
          onClick={runCrisis}
          className="inline-flex items-center gap-2 rounded-xl bg-signal px-5 py-2.5 text-sm font-bold text-white transition hover:brightness-110"
        >
          Apply crisis & replan
        </button>
      </div>
    </section>
  );
}
