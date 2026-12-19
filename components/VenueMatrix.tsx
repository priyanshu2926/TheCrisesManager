import type { EventStatus, SimulationState, Venue } from '../types/festival';
import { formatINR } from './format';

const slots = ['S1', 'S2', 'S3', 'S4'];
const statusStyles: Record<EventStatus, string> = {
  COMPLETED: 'bg-saved-soft text-saved',
  SCHEDULED: 'bg-info-soft text-info',
  MOVED: 'bg-warn-soft text-warn',
  CANCELLED: 'bg-signal-soft text-signal',
};

function VenueSlot({ venue, state, slot }: { venue: Venue; state: SimulationState; slot: string }) {
  const event = state.events.find(
    (item) => item.status !== 'CANCELLED' && item.venueId === venue.id && item.slot === slot,
  );
  if (!event) return <span className="text-xs text-muted">—</span>;
  return (
    <div className="min-w-32">
      <p className="text-xs font-semibold leading-snug text-ink">{event.name}</p>
      <p className="mt-1 font-mono text-[10px] text-muted">{event.id}</p>
      <span className={`mt-2 inline-flex rounded-full px-2 py-0.5 text-[10px] font-bold ${statusStyles[event.status]}`}>
        {event.status}
      </span>
    </div>
  );
}

export function VenueMatrix({ state }: { state: SimulationState }) {
  const volunteerSummary = slots.map((slot) => {
    const available = new Set(
      state.volunteers
        .filter((volunteer) => volunteer.availableSlots.includes(slot))
        .map((volunteer) => volunteer.id),
    );
    const assigned = new Set(
      state.events
        .filter((event) => event.status !== 'CANCELLED' && event.slot === slot)
        .flatMap((event) => event.assignedVolunteerIds)
        .filter((id) => available.has(id)),
    );
    return {
      slot,
      available: available.size,
      assigned: assigned.size,
      unassigned: available.size - assigned.size,
    };
  });

  return (
    <div className="space-y-5">
      <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {volunteerSummary.map(({ slot, available, assigned, unassigned }) => (
          <article key={slot} className="panel rounded-2xl p-4">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-sm font-bold text-ink">{slot} volunteer shift</h2>
              <span className="rounded-full bg-info-soft px-2.5 py-1 text-xs font-bold text-info">
                {available} available
              </span>
            </div>
            <p className="mt-4 font-display text-3xl font-bold tabular-nums text-saved">
              {assigned}{' '}
              <span className="text-sm font-semibold text-muted">assigned</span>
            </p>
            <p className="mt-1 text-sm text-muted">
              {unassigned} unassigned of {available}
            </p>
          </article>
        ))}
      </section>

      <section className="panel overflow-hidden rounded-2xl">
        <div className="border-b border-line p-5">
          <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-muted">Venue operations</p>
          <h2 className="mt-1 font-display text-2xl font-bold tracking-tight text-ink">
            Room occupancy by slot
          </h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[1050px] text-left text-sm">
            <thead className="bg-paper/80 text-[11px] uppercase tracking-wide text-muted">
              <tr>
                <th className="sticky left-0 bg-paper px-4 py-3 font-semibold">Venue</th>
                <th className="px-3 py-3 font-semibold">Capacity</th>
                <th className="px-3 py-3 font-semibold">Cost / slot</th>
                <th className="px-3 py-3 font-semibold">Status</th>
                {slots.map((slot) => (
                  <th key={slot} className="min-w-40 px-3 py-3 font-semibold">
                    {slot}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {state.venues.map((venue) => (
                <tr key={venue.id} className="hover:bg-paper/50">
                  <th scope="row" className="sticky left-0 bg-panel-strong px-4 py-4 text-left">
                    <p className="font-semibold text-ink">{venue.name}</p>
                    <p className="mt-1 font-mono text-[10px] text-muted">{venue.id}</p>
                  </th>
                  <td className="px-3 py-4 tabular-nums text-ink-soft">
                    {venue.capacity.toLocaleString('en-IN')}
                  </td>
                  <td className="px-3 py-4 tabular-nums text-ink-soft">
                    {formatINR(venue.costPerSlot)}
                  </td>
                  <td className="px-3 py-4">
                    <span
                      className={`rounded-full px-2.5 py-1 text-[10px] font-bold ${
                        venue.isClosed ? 'bg-signal-soft text-signal' : 'bg-saved-soft text-saved'
                      }`}
                    >
                      {venue.isClosed ? 'CLOSED' : 'OPEN'}
                    </span>
                  </td>
                  {slots.map((slot) => (
                    <td key={slot} className="px-3 py-4 align-top">
                      <VenueSlot venue={venue} state={state} slot={slot} />
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
