'use client';

import { useState } from 'react';
import type { EventPriority, EventStatus, FestivalEvent, Venue } from '../types/festival';
import { formatINR } from './format';

type StatusFilter = EventStatus | 'ALL';
const statuses: StatusFilter[] = ['ALL', 'COMPLETED', 'SCHEDULED', 'MOVED', 'CANCELLED'];
const statusStyles: Record<EventStatus, string> = {
  COMPLETED: 'bg-emerald-400/10 text-emerald-300 ring-emerald-400/20',
  SCHEDULED: 'bg-sky-400/10 text-sky-300 ring-sky-400/20',
  MOVED: 'bg-amber-400/10 text-amber-300 ring-amber-400/20',
  CANCELLED: 'bg-rose-400/10 text-rose-300 ring-rose-400/20',
};
const priorityStyles: Record<EventPriority, string> = {
  CRITICAL: 'text-rose-300',
  HIGH: 'text-amber-300',
  MEDIUM: 'text-sky-300',
  LOW: 'text-slate-400',
};

export function ScheduleTable({ events, venues }: { events: FestivalEvent[]; venues: Venue[] }) {
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('ALL');
  const [slotFilter, setSlotFilter] = useState('ALL');
  const slots = [...new Set(events.map((event) => event.slot))].sort();
  const venuesById = new Map<string, Venue>(venues.map((venue): [string, Venue] => [venue.id, venue]));
  const filteredEvents = events.filter(
    (event) => (statusFilter === 'ALL' || event.status === statusFilter) && (slotFilter === 'ALL' || event.slot === slotFilter),
  );

  return (
    <section className="min-w-0 rounded-2xl border border-slate-800 bg-slate-900">
      <div className="flex flex-col gap-4 border-b border-slate-800 p-5">
        <div className="flex items-center justify-between gap-3">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-slate-500">Operations</p>
            <h2 className="mt-1 text-lg font-semibold text-white">Revised schedule</h2>
          </div>
          <span className="rounded-full bg-slate-800 px-3 py-1 text-xs tabular-nums text-slate-300">{filteredEvents.length} events</span>
        </div>
        <div className="space-y-2">
          <div className="flex flex-wrap gap-2" aria-label="Filter by status">
            {statuses.map((status) => (
              <button key={status} type="button" aria-pressed={statusFilter === status} onClick={() => setStatusFilter(status)}
                className={`rounded-full px-3 py-1.5 text-xs font-medium ${statusFilter === status ? 'bg-slate-100 text-slate-950' : 'bg-slate-800 text-slate-400 hover:text-white'}`}>
                {status === 'ALL' ? 'All statuses' : status}
              </button>
            ))}
          </div>
          <div className="flex flex-wrap gap-2" aria-label="Filter by slot">
            {['ALL', ...slots].map((slot) => (
              <button key={slot} type="button" aria-pressed={slotFilter === slot} onClick={() => setSlotFilter(slot)}
                className={`rounded-full px-3 py-1.5 text-xs font-medium ${slotFilter === slot ? 'bg-slate-700 text-white' : 'bg-slate-950 text-slate-500 hover:text-slate-200'}`}>
                {slot === 'ALL' ? 'All slots' : slot}
              </button>
            ))}
          </div>
        </div>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[850px] text-left text-sm">
          <thead className="bg-slate-950/60 text-xs uppercase tracking-wide text-slate-500">
            <tr>
              <th className="px-4 py-3 font-medium">Event</th><th className="px-3 py-3 font-medium">Priority</th>
              <th className="px-3 py-3 font-medium">Slot</th><th className="px-3 py-3 font-medium">Room</th>
              <th className="px-3 py-3 font-medium">Staffing</th><th className="px-3 py-3 font-medium">Cost</th>
              <th className="px-3 py-3 font-medium">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-800/80">
            {filteredEvents.map((event) => {
              const venue = event.venueId === null ? undefined : venuesById.get(event.venueId);
              return (
                <tr key={event.id} className={`transition hover:bg-slate-800/40 ${event.status === 'CANCELLED' ? 'opacity-65' : ''}`}>
                  <td className="px-4 py-3">
                    <p className="font-mono text-xs text-slate-500">{event.id}</p>
                    <p className="mt-1 max-w-56 font-medium text-slate-100">{event.name}</p>
                  </td>
                  <td className={`px-3 py-3 text-xs font-bold ${priorityStyles[event.priority]}`}>{event.priority}</td>
                  <td className="px-3 py-3 font-mono text-slate-300">{event.slot}</td>
                  <td className="px-3 py-3">
                    <p className="text-slate-200">{venue?.name ?? 'Unassigned'}</p>
                    <p className="mt-1 text-xs text-slate-500">{venue ? `${venue.capacity.toLocaleString('en-IN')} seats` : 'No room'}</p>
                  </td>
                  <td className="px-3 py-3 tabular-nums text-slate-300">{event.assignedVolunteerIds.length}/{event.minVolunteers}</td>
                  <td className="px-3 py-3 tabular-nums text-slate-300">{formatINR(event.totalCost)}</td>
                  <td className="px-3 py-3">
                    <span className={`whitespace-nowrap rounded-full px-2.5 py-1 text-[10px] font-bold tracking-wide ring-1 ring-inset ${statusStyles[event.status]}`}>
                      {event.status}
                    </span>
                  </td>
                </tr>
              );
            })}
            {filteredEvents.length === 0 && <tr><td colSpan={7} className="px-4 py-12 text-center text-sm text-slate-500">No events match these filters.</td></tr>}
          </tbody>
        </table>
      </div>
    </section>
  );
}
