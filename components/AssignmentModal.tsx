'use client';

import { useEffect, useMemo, useState } from 'react';
import { AlertTriangle, CheckCircle2, X } from 'lucide-react';
import { openVenuesForEvent, previewAssignment } from '../lib/manualAssign';
import type { FestivalEvent, SimulationState } from '../types/festival';
import { formatINR } from './format';

interface AssignmentModalProps {
  state: SimulationState;
  eventId: string | null;
  onClose: () => void;
  onApply: (eventId: string, slot: string, venueId: string) => void;
}

export function AssignmentModal({ state, eventId, onClose, onApply }: AssignmentModalProps) {
  const event = state.events.find((item) => item.id === eventId);
  const slots = useMemo(
    () => [...new Set(state.volunteers.flatMap((volunteer) => volunteer.availableSlots))].sort(),
    [state.volunteers],
  );
  const [slot, setSlot] = useState(event?.slot ?? '');
  const [venueId, setVenueId] = useState(event?.venueId ?? '');

  useEffect(() => {
    setSlot(event?.slot ?? '');
    setVenueId(event?.venueId ?? '');
  }, [event?.id, event?.slot, event?.venueId]);

  const venues = event ? openVenuesForEvent(state, event, slot) : [];
  const preview = event && venueId ? previewAssignment(state, event.id, slot, venueId) : undefined;

  useEffect(() => {
    if (!event) return;
    const currentVenueIsAvailable = venues.some((venue) => venue.id === venueId);
    if (!currentVenueIsAvailable) setVenueId(venues[0]?.id ?? '');
  }, [event, slot, venueId, venues]);

  if (!event) return null;

  function chooseSlot(nextSlot: string): void {
    if (!event) return;
    setSlot(nextSlot);
    const options = openVenuesForEvent(state, event, nextSlot);
    if (!options.some((venue) => venue.id === venueId)) setVenueId(options[0]?.id ?? '');
  }

  return (
    <div className="fixed inset-0 z-20 grid place-items-center bg-ink/45 p-4" role="dialog" aria-modal="true" aria-labelledby="assignment-title">
      <div className="panel w-full max-w-lg rounded-2xl p-5 sm:p-6">
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-muted">Manual reassignment</p>
            <h2 id="assignment-title" className="mt-1 font-display text-2xl font-bold tracking-tight text-ink">{event.name}</h2>
            <p className="mt-1 text-sm text-muted">{event.expectedAttendance.toLocaleString('en-IN')} attendees · needs {event.minVolunteers} volunteers</p>
          </div>
          <button type="button" onClick={onClose} className="rounded-lg p-2 text-muted transition hover:bg-paper hover:text-ink" aria-label="Close assignment editor">
            <X aria-hidden="true" className="size-5" />
          </button>
        </div>

        <div className="mt-5 grid gap-4 sm:grid-cols-2">
          <label className="block text-sm">
            <span className="font-semibold text-ink">Time slot</span>
            <select value={slot} onChange={(e) => chooseSlot(e.target.value)} className="mt-2 w-full rounded-lg border border-line bg-paper px-3 py-2 text-ink">
              {slots.map((item) => <option key={item} value={item}>{item}</option>)}
            </select>
          </label>
          <label className="block text-sm">
            <span className="font-semibold text-ink">Available venue</span>
            <select value={venueId} onChange={(e) => setVenueId(e.target.value)} className="mt-2 w-full rounded-lg border border-line bg-paper px-3 py-2 text-ink" disabled={venues.length === 0}>
              {venues.length === 0 ? <option value="">No viable venue</option> : venues.map((venue) => (
                <option key={venue.id} value={venue.id}>{venue.name} · {venue.capacity} seats · {formatINR(venue.costPerSlot)}</option>
              ))}
            </select>
          </label>
        </div>

        <div className={`mt-5 rounded-xl border p-4 ${preview?.feasible ? 'border-saved/30 bg-saved-soft' : 'border-signal/30 bg-signal-soft'}`}>
          {preview?.feasible ? <CheckCircle2 aria-hidden="true" className="inline size-4 text-saved" /> : <AlertTriangle aria-hidden="true" className="inline size-4 text-signal" />}
          <span className="ml-2 text-sm font-semibold text-ink">{preview?.feasible ? 'Feasible assignment' : 'Cannot apply this assignment'}</span>
          {preview ? (
            <p className="mt-2 text-sm text-ink-soft">
              {preview.feasible
                ? `${preview.volunteerIds.length}/${event.minVolunteers} volunteers available · total event cost ${formatINR(preview.totalCost)}`
                : preview.violations[0] ?? 'Select an open venue and time slot.'}
            </p>
          ) : <p className="mt-2 text-sm text-ink-soft">Select an available venue to validate the move.</p>}
        </div>

        <div className="mt-5 flex justify-end gap-2">
          <button type="button" onClick={onClose} className="rounded-xl border border-line bg-panel-strong px-4 py-2.5 text-sm font-semibold text-ink-soft">Cancel</button>
          <button type="button" disabled={!preview?.feasible} onClick={() => { onApply(event.id, slot, venueId); onClose(); }} className="rounded-xl bg-signal px-4 py-2.5 text-sm font-bold text-white disabled:cursor-not-allowed disabled:bg-line disabled:text-muted">Apply reassignment</button>
        </div>
      </div>
    </div>
  );
}
