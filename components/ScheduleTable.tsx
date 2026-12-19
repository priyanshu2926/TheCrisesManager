'use client';

import { useEffect, useMemo, useState } from 'react';
import type { EventPriority, EventStatus, FestivalEvent, Venue } from '../types/festival';
import { Pencil } from 'lucide-react';
import { formatINR } from './format';

type StatusFilter = EventStatus | 'ALL' | 'CHANGED';
const statuses: StatusFilter[] = ['ALL', 'CHANGED', 'COMPLETED', 'SCHEDULED', 'MOVED', 'CANCELLED'];
const statusStyles: Record<EventStatus, string> = {
  COMPLETED: 'bg-saved-soft text-saved',
  SCHEDULED: 'bg-info-soft text-info',
  MOVED: 'bg-warn-soft text-warn',
  CANCELLED: 'bg-signal-soft text-signal',
};
const priorityStyles: Record<EventPriority, string> = {
  CRITICAL: 'text-signal',
  HIGH: 'text-warn',
  MEDIUM: 'text-info',
  LOW: 'text-muted',
};

export function ScheduleTable({
  events,
  venues,
  changedEventIds = [],
  step = 0,
  onEditEvent,
}: {
  events: FestivalEvent[];
  venues: Venue[];
  changedEventIds?: string[];
  step?: number;
  onEditEvent?: (eventId: string) => void;
}) {
  const changedSet = useMemo(() => new Set(changedEventIds), [changedEventIds]);
  const [statusFilter, setStatusFilter] = useState<StatusFilter>(step > 0 ? 'CHANGED' : 'ALL');
  const [slotFilter, setSlotFilter] = useState('ALL');
  const slots = [...new Set(events.map((event) => event.slot))].sort();
  const venuesById = new Map<string, Venue>(venues.map((venue): [string, Venue] => [venue.id, venue]));

  useEffect(() => {
    setStatusFilter(step > 0 && changedSet.size > 0 ? 'CHANGED' : 'ALL');
  }, [step, changedSet]);

  const filteredEvents = events.filter((event) => {
    const statusOk =
      statusFilter === 'ALL'
        ? true
        : statusFilter === 'CHANGED'
          ? changedSet.has(event.id)
          : event.status === statusFilter;
    const slotOk = slotFilter === 'ALL' || event.slot === slotFilter;
    return statusOk && slotOk;
  });

  return (
    <section className="panel min-w-0 overflow-hidden rounded-2xl">
      <div className="flex flex-col gap-4 border-b border-line p-5">
        <div className="flex items-center justify-between gap-3">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-muted">Operations</p>
            <h2 className="mt-1 font-display text-2xl font-bold tracking-tight text-ink">Revised schedule</h2>
          </div>
          <span className="rounded-full bg-paper px-3 py-1 text-xs font-semibold tabular-nums text-ink-soft">
            {filteredEvents.length} shown
          </span>
        </div>
        <div className="space-y-2">
          <div className="flex flex-wrap gap-2" aria-label="Filter by status">
            {statuses.map((status) => (
              <button
                key={status}
                type="button"
                aria-pressed={statusFilter === status}
                onClick={() => setStatusFilter(status)}
                className={`rounded-full px-3 py-1.5 text-xs font-semibold transition ${
                  statusFilter === status
                    ? 'bg-ink text-white'
                    : 'bg-paper text-muted hover:text-ink'
                }`}
              >
                {status === 'ALL' ? 'All' : status === 'CHANGED' ? 'This step' : status}
              </button>
            ))}
          </div>
          <div className="flex flex-wrap gap-2" aria-label="Filter by slot">
            {['ALL', ...slots].map((slot) => (
              <button
                key={slot}
                type="button"
                aria-pressed={slotFilter === slot}
                onClick={() => setSlotFilter(slot)}
                className={`rounded-full px-3 py-1.5 text-xs font-semibold transition ${
                  slotFilter === slot ? 'bg-info text-white' : 'bg-panel-strong text-muted hover:text-ink'
                }`}
              >
                {slot === 'ALL' ? 'All slots' : slot}
              </button>
            ))}
          </div>
        </div>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[850px] text-left text-sm">
          <thead className="bg-paper/80 text-[11px] uppercase tracking-wide text-muted">
            <tr>
              <th className="px-4 py-3 font-semibold">Event</th>
              <th className="px-3 py-3 font-semibold">Priority</th>
              <th className="px-3 py-3 font-semibold">Slot</th>
              <th className="px-3 py-3 font-semibold">Room</th>
              <th className="px-3 py-3 font-semibold">Staffing</th>
              <th className="px-3 py-3 font-semibold">Cost</th>
              <th className="px-3 py-3 font-semibold">Status</th>
              {onEditEvent ? <th className="px-4 py-3 font-semibold"><span className="sr-only">Edit</span></th> : null}
            </tr>
          </thead>
          <tbody className="divide-y divide-line/80">
            {filteredEvents.map((event) => {
              const venue = event.venueId === null ? undefined : venuesById.get(event.venueId);
              const changed = changedSet.has(event.id);
              return (
                <tr
                  key={`${event.id}-${step}-${event.status}-${event.venueId}-${event.slot}`}
                  className={`transition hover:bg-paper/60 ${
                    changed
                      ? event.status === 'CANCELLED'
                        ? 'row-cancelled'
                        : 'row-changed'
                      : event.status === 'CANCELLED'
                        ? 'opacity-60'
                        : ''
                  }`}
                >
                  <td className="px-4 py-3">
                    <p className="font-mono text-[11px] text-muted">{event.id}</p>
                    <p className="mt-1 max-w-56 font-semibold text-ink">{event.name}</p>
                  </td>
                  <td className={`px-3 py-3 text-xs font-bold ${priorityStyles[event.priority]}`}>
                    {event.priority}
                  </td>
                  <td className="px-3 py-3 font-mono text-ink-soft">{event.slot}</td>
                  <td className="px-3 py-3">
                    <p className="font-medium text-ink">{venue?.name ?? 'Unassigned'}</p>
                    <p className="mt-1 text-xs text-muted">
                      {venue ? `${venue.capacity.toLocaleString('en-IN')} seats` : 'No room'}
                    </p>
                  </td>
                  <td className="px-3 py-3 tabular-nums text-ink-soft">
                    {event.assignedVolunteerIds.length}/{event.minVolunteers}
                  </td>
                  <td className="px-3 py-3 tabular-nums text-ink-soft">{formatINR(event.totalCost)}</td>
                  <td className="px-3 py-3">
                    <span
                      className={`whitespace-nowrap rounded-full px-2.5 py-1 text-[10px] font-bold tracking-wide ${statusStyles[event.status]}`}
                    >
                      {event.status}
                    </span>
                  </td>
                  {onEditEvent ? (
                    <td className="px-4 py-3 text-right">
                      <button
                        type="button"
                        onClick={() => onEditEvent(event.id)}
                        disabled={event.status === 'COMPLETED' || event.status === 'CANCELLED'}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-line bg-panel-strong px-2.5 py-1.5 text-xs font-semibold text-ink-soft transition hover:border-line-strong hover:text-ink disabled:cursor-not-allowed disabled:opacity-40"
                        aria-label={`Edit ${event.name}`}
                      >
                        <Pencil aria-hidden="true" className="size-3.5" /> Edit
                      </button>
                    </td>
                  ) : null}
                </tr>
              );
            })}
            {filteredEvents.length === 0 && (
              <tr>
                <td colSpan={onEditEvent ? 8 : 7} className="px-4 py-12 text-center text-sm text-muted">
                  No events match these filters.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </section>
  );
}
