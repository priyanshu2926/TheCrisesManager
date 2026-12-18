import type { EventStatus, SimulationState, Venue } from '../types/festival';

const slots = ['S1', 'S2', 'S3', 'S4'];
const statusStyles: Record<EventStatus, string> = {
  COMPLETED: 'bg-emerald-400/10 text-emerald-300',
  SCHEDULED: 'bg-sky-400/10 text-sky-300',
  MOVED: 'bg-amber-400/10 text-amber-300',
  CANCELLED: 'bg-rose-400/10 text-rose-300',
};

function VenueSlot({ venue, state, slot }: { venue: Venue; state: SimulationState; slot: string }) {
  const event = state.events.find(
    (item) => item.status !== 'CANCELLED' && item.venueId === venue.id && item.slot === slot,
  );
  if (!event) return <span className="text-xs text-slate-600">—</span>;
  return (
    <div className="min-w-32">
      <p className="text-xs font-medium leading-snug text-slate-200">{event.name}</p>
      <p className="mt-1 font-mono text-[10px] text-slate-500">{event.id}</p>
      <span className={`mt-2 inline-flex rounded-full px-2 py-0.5 text-[10px] font-bold ${statusStyles[event.status]}`}>
        {event.status}
      </span>
    </div>
  );
}

export function VenueMatrix({ state }: { state: SimulationState }) {
  const volunteerSummary = slots.map((slot) => {
    const available = new Set(
      state.volunteers.filter((volunteer) => volunteer.availableSlots.includes(slot)).map((volunteer) => volunteer.id),
    );
    const assigned = new Set(
      state.events
        .filter((event) => event.status !== 'CANCELLED' && event.slot === slot)
        .flatMap((event) => event.assignedVolunteerIds)
        .filter((id) => available.has(id)),
    );
    return { slot, available: available.size, assigned: assigned.size, unassigned: available.size - assigned.size };
  });

  return (
    <div className="space-y-5">
      <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {volunteerSummary.map(({ slot, available, assigned, unassigned }) => (
          <article key={slot} className="rounded-2xl border border-slate-800 bg-slate-900 p-4">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold text-white">{slot} volunteer shift</h2>
              <span className="rounded-full bg-sky-400/10 px-2.5 py-1 text-xs font-semibold text-sky-300">{available} available</span>
            </div>
            <p className="mt-4 text-2xl font-semibold tabular-nums text-emerald-300">{assigned} <span className="text-sm font-normal text-slate-500">assigned</span></p>
            <p className="mt-1 text-sm text-slate-400">{unassigned} unassigned of {available}</p>
          </article>
        ))}
      </section>

      <section className="overflow-hidden rounded-2xl border border-slate-800 bg-slate-900">
        <div className="border-b border-slate-800 p-5">
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-slate-500">Venue operations</p>
          <h2 className="mt-1 text-lg font-semibold text-white">Room occupancy by slot</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[1050px] text-left text-sm">
            <thead className="bg-slate-950/70 text-xs uppercase tracking-wide text-slate-500">
              <tr>
                <th className="sticky left-0 bg-slate-950 px-4 py-3 font-medium">Venue</th>
                <th className="px-3 py-3 font-medium">Capacity</th>
                <th className="px-3 py-3 font-medium">Cost / slot</th>
                <th className="px-3 py-3 font-medium">Status</th>
                {slots.map((slot) => <th key={slot} className="min-w-40 px-3 py-3 font-medium">{slot}</th>)}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800">
              {state.venues.map((venue) => (
                <tr key={venue.id} className="hover:bg-slate-800/30">
                  <th scope="row" className="sticky left-0 bg-slate-900 px-4 py-4 text-left">
                    <p className="font-medium text-slate-100">{venue.name}</p>
                    <p className="mt-1 font-mono text-[10px] text-slate-500">{venue.id}</p>
                  </th>
                  <td className="px-3 py-4 tabular-nums text-slate-300">{venue.capacity.toLocaleString('en-IN')}</td>
                  <td className="px-3 py-4 tabular-nums text-slate-300">{formatINR(venue.costPerSlot)}</td>
                  <td className="px-3 py-4">
                    <span className={`rounded-full px-2.5 py-1 text-[10px] font-bold ${venue.isClosed ? 'bg-rose-400/10 text-rose-300' : 'bg-emerald-400/10 text-emerald-300'}`}>
                      {venue.isClosed ? 'CLOSED' : 'OPEN'}
                    </span>
                  </td>
                  {slots.map((slot) => <td key={slot} className="px-3 py-4 align-top"><VenueSlot venue={venue} state={state} slot={slot} /></td>)}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}

function formatINR(value: number): string {
  return new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(value);
}
