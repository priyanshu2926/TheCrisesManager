import type { FestivalEvent, SimulationState, Venue } from '../types/festival';
import {
  appendLog,
  cloneSimulationState,
  pickVolunteersForSlot,
  recalculate,
} from './disruptions';
import { attachScore } from './scoring';
import { validateSchedule } from './scheduler';

export interface AssignmentPreview {
  eventId: string;
  slot: string;
  venueId: string;
  volunteerIds: string[];
  totalCost: number;
  violations: string[];
  feasible: boolean;
}

export function previewAssignment(
  state: SimulationState,
  eventId: string,
  slot: string,
  venueId: string,
): AssignmentPreview {
  const event = state.events.find((item) => item.id === eventId);
  if (!event) throw new Error(`Unknown event ${eventId}.`);
  if (event.status === 'COMPLETED') {
    return {
      eventId,
      slot,
      venueId,
      volunteerIds: event.assignedVolunteerIds,
      totalCost: event.totalCost,
      violations: ['Completed events are locked and cannot be edited.'],
      feasible: false,
    };
  }
  if (event.status === 'CANCELLED') {
    return {
      eventId,
      slot,
      venueId,
      volunteerIds: [],
      totalCost: 0,
      violations: ['Cancelled events must be restored before reassignment.'],
      feasible: false,
    };
  }

  const venue = state.venues.find((item) => item.id === venueId);
  const volunteerIds = pickVolunteersForSlot(state, event, slot, eventId);
  const totalCost = event.operatingCost + (venue?.costPerSlot ?? 0);
  const draft = cloneSimulationState(state, state.step);
  const index = draft.events.findIndex((item) => item.id === eventId);
  draft.events[index] = {
    ...event,
    slot,
    venueId,
    assignedVolunteerIds: volunteerIds,
    totalCost,
    status: event.venueId !== venueId || event.slot !== slot ? 'MOVED' : event.status,
  };

  try {
    recalculate(draft);
  } catch (error: unknown) {
    return {
      eventId,
      slot,
      venueId,
      volunteerIds,
      totalCost,
      violations: [error instanceof Error ? error.message : 'Assignment exceeds budget.'],
      feasible: false,
    };
  }

  const violations = validateSchedule(draft).violations
    .filter((violation) => violation.eventId === eventId || violation.code === 'BUDGET_EXCEEDED')
    .map((violation) => violation.message);

  return {
    eventId,
    slot,
    venueId,
    volunteerIds,
    totalCost,
    violations,
    feasible: violations.length === 0 && volunteerIds.length >= event.minVolunteers,
  };
}

export function applyManualAssignment(
  state: SimulationState,
  eventId: string,
  slot: string,
  venueId: string,
): SimulationState {
  const preview = previewAssignment(state, eventId, slot, venueId);
  if (!preview.feasible) {
    throw new Error(preview.violations[0] ?? 'Assignment is not feasible.');
  }

  const next = cloneSimulationState(state, state.step);
  const event = next.events.find((item) => item.id === eventId);
  if (!event) throw new Error(`Unknown event ${eventId}.`);
  const venue = next.venues.find((item) => item.id === venueId);
  if (!venue) throw new Error(`Unknown venue ${venueId}.`);
  const index = next.events.findIndex((item) => item.id === eventId);
  const previousCost = event.totalCost;
  const moved = event.venueId !== venueId || event.slot !== slot;
  const staffChanged = event.assignedVolunteerIds.join('|') !== preview.volunteerIds.join('|');

  next.events[index] = {
    ...event,
    slot,
    venueId,
    assignedVolunteerIds: preview.volunteerIds,
    totalCost: preview.totalCost,
    status: moved ? 'MOVED' : event.status === 'CANCELLED' ? 'SCHEDULED' : event.status,
  };

  if (moved) {
    appendLog(
      next,
      eventId,
      'Manual reassignment',
      'MOVED',
      `Organizer moved event to ${venue.name} in ${slot}.`,
      preview.totalCost - previousCost,
    );
  }
  if (staffChanged) {
    appendLog(
      next,
      eventId,
      'Manual reassignment',
      'STAFF_ADJUSTED',
      `Volunteer staffing was adjusted for ${slot}.`,
      0,
    );
  }

  return attachScore(recalculate(next));
}

export function markEventCompleted(state: SimulationState, eventId: string): SimulationState {
  const next = cloneSimulationState(state, state.step);
  const index = next.events.findIndex((item) => item.id === eventId);
  const event = next.events[index];
  if (!event) throw new Error(`Unknown event ${eventId}.`);
  if (event.status === 'CANCELLED') throw new Error('Cannot lock a cancelled event.');
  if (event.status === 'COMPLETED') return attachScore(state);
  if (!event.venueId || event.assignedVolunteerIds.length < event.minVolunteers) {
    throw new Error('Event must have a venue and full staffing before it can be marked completed.');
  }

  next.events[index] = { ...event, status: 'COMPLETED' };
  appendLog(
    next,
    eventId,
    'Ops lock',
    'LOCKED',
    'Marked completed — later crises cannot move or cancel this event.',
    0,
  );
  return attachScore(recalculate(next));
}

export function reopenEvent(state: SimulationState, eventId: string): SimulationState {
  const next = cloneSimulationState(state, state.step);
  const index = next.events.findIndex((item) => item.id === eventId);
  const event = next.events[index];
  if (!event) throw new Error(`Unknown event ${eventId}.`);
  if (event.status !== 'COMPLETED') return attachScore(state);
  next.events[index] = { ...event, status: 'SCHEDULED' };
  appendLog(
    next,
    eventId,
    'Ops unlock',
    'STAFF_ADJUSTED',
    'Reopened a completed event so it can be edited again.',
    0,
  );
  return attachScore(recalculate(next));
}

export function cancelEventManually(state: SimulationState, eventId: string): SimulationState {
  const next = cloneSimulationState(state, state.step);
  const index = next.events.findIndex((item) => item.id === eventId);
  const event = next.events[index];
  if (!event) throw new Error(`Unknown event ${eventId}.`);
  if (event.status === 'COMPLETED') throw new Error('Completed events cannot be cancelled.');
  if (event.status === 'CANCELLED') return attachScore(state);
  const previousCost = event.totalCost;
  next.events[index] = {
    ...event,
    status: 'CANCELLED',
    venueId: null,
    assignedVolunteerIds: [],
    totalCost: 0,
  };
  appendLog(
    next,
    eventId,
    'Manual cancellation',
    'CANCELLED',
    'Organizer cancelled this event.',
    -previousCost,
  );
  return attachScore(recalculate(next));
}

export function openVenuesForEvent(state: SimulationState, event: FestivalEvent, slot: string): Venue[] {
  const booked = new Set(
    state.events
      .filter(
        (other) =>
          other.status !== 'CANCELLED' &&
          other.id !== event.id &&
          other.slot === slot &&
          other.venueId !== null,
      )
      .map((other) => other.venueId as string),
  );
  return state.venues
    .filter((venue) => !venue.isClosed && venue.capacity >= event.expectedAttendance && !booked.has(venue.id))
    .sort((a, b) => a.costPerSlot - b.costPerSlot || a.capacity - b.capacity);
}
