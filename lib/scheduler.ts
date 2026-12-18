import type {
  ChangeLogEntry,
  EventPriority,
  FestivalEvent,
  SimulationState,
  Venue,
  Volunteer,
} from '../types/festival';

export type ScheduleViolationCode =
  | 'MISSING_VENUE'
  | 'VENUE_CAPACITY'
  | 'VENUE_CLOSED'
  | 'INSUFFICIENT_VOLUNTEERS'
  | 'VENUE_CONFLICT'
  | 'VOLUNTEER_CONFLICT'
  | 'BUDGET_EXCEEDED';

export interface ScheduleViolation {
  code: ScheduleViolationCode;
  eventId: string | null;
  message: string;
}

export interface ScheduleValidationResult {
  violations: ScheduleViolation[];
  totalSpend: number;
  remainingFunds: number;
}

export interface BaselineScheduleResult {
  events: FestivalEvent[];
  totalSpend: number;
  remainingFunds: number;
  unassignedVolunteers: string[];
  changeLog: ChangeLogEntry[];
}

const priorityRank: Record<EventPriority, number> = {
  CRITICAL: 0,
  HIGH: 1,
  MEDIUM: 2,
  LOW: 3,
};

const bookingKey = (slot: string, resourceId: string): string => `${slot}\u0000${resourceId}`;

export function validateSchedule(state: SimulationState): ScheduleValidationResult {
  const violations: ScheduleViolation[] = [];
  const report = (code: ScheduleViolationCode, eventId: string | null, message: string): void => {
    violations.push({ code, eventId, message });
  };
  const venuesById = new Map<string, Venue>(
    state.venues.map((venue): [string, Venue] => [venue.id, venue]),
  );
  const venueBookings = new Map<string, string>();
  const volunteerBookings = new Map<string, string>();
  let totalSpend = 0;

  for (const event of state.events) {
    if (event.status === 'CANCELLED') continue;
    totalSpend += event.totalCost;

    const venue = event.venueId === null ? undefined : venuesById.get(event.venueId);
    if (!venue) {
      report('MISSING_VENUE', event.id, `${event.id} has no assigned venue.`);
    } else {
      if (venue.capacity < event.expectedAttendance) {
        report('VENUE_CAPACITY', event.id, `${venue.name} cannot fit ${event.expectedAttendance} attendees.`);
      }
      if (venue.isClosed) report('VENUE_CLOSED', event.id, `${venue.name} is closed.`);

      const key = bookingKey(event.slot, venue.id);
      const previous = venueBookings.get(key);
      if (previous) report('VENUE_CONFLICT', event.id, `${venue.name} is double-booked in ${event.slot} with ${previous}.`);
      else venueBookings.set(key, event.id);
    }

    if (event.assignedVolunteerIds.length < event.minVolunteers) {
      report(
        'INSUFFICIENT_VOLUNTEERS',
        event.id,
        `${event.id} has ${event.assignedVolunteerIds.length} volunteers; ${event.minVolunteers} are required.`,
      );
    }
    for (const volunteerId of event.assignedVolunteerIds) {
      const key = bookingKey(event.slot, volunteerId);
      const previous = volunteerBookings.get(key);
      if (previous) report('VOLUNTEER_CONFLICT', event.id, `Volunteer ${volunteerId} is double-booked in ${event.slot} with ${previous}.`);
      else volunteerBookings.set(key, event.id);
    }
  }

  const remainingFunds = state.totalBudget - totalSpend;
  if (totalSpend > state.totalBudget) {
    report('BUDGET_EXCEEDED', null, `Schedule spend ${totalSpend} exceeds budget ${state.totalBudget}.`);
  }
  return { violations, totalSpend, remainingFunds };
}

export function buildFeasibleBaseline(
  venues: Venue[],
  volunteers: Volunteer[],
  events: FestivalEvent[],
  totalBudget: number,
): BaselineScheduleResult {
  const resultEvents = events.map((event) => ({
    ...event,
    assignedVolunteerIds: [...event.assignedVolunteerIds],
  }));
  const venueBookings = new Set<string>();
  const volunteerBookings = new Set<string>();
  const changeLog: ChangeLogEntry[] = [];
  let totalSpend = 0;

  for (const event of resultEvents) {
    if (event.status !== 'COMPLETED') continue;
    totalSpend += event.totalCost;
    if (event.venueId !== null) venueBookings.add(bookingKey(event.slot, event.venueId));
    for (const id of event.assignedVolunteerIds) volunteerBookings.add(bookingKey(event.slot, id));
  }

  const pending = resultEvents
    .map((event, index) => ({ event, index }))
    .filter(({ event }) => event.status !== 'COMPLETED')
    .sort((a, b) => priorityRank[a.event.priority] - priorityRank[b.event.priority] || a.index - b.index);

  for (const { event, index } of pending) {
    const venue = venues
      .map((candidate, venueIndex) => ({ candidate, venueIndex }))
      .filter(({ candidate }) =>
        !candidate.isClosed &&
        candidate.capacity >= event.expectedAttendance &&
        !venueBookings.has(bookingKey(event.slot, candidate.id)),
      )
      .sort((a, b) =>
        a.candidate.costPerSlot - b.candidate.costPerSlot || a.venueIndex - b.venueIndex,
      )[0]?.candidate;

    if (!venue) {
      cancelEvent(resultEvents, index, event, `No open, unbooked venue can fit ${event.expectedAttendance} attendees in ${event.slot}.`, changeLog);
      continue;
    }

    const assignedVolunteerIds: string[] = [];
    const selectedIds = new Set<string>();
    for (const volunteer of volunteers) {
      if (assignedVolunteerIds.length >= event.minVolunteers) break;
      const key = bookingKey(event.slot, volunteer.id);
      if (volunteer.availableSlots.includes(event.slot) && !volunteerBookings.has(key) && !selectedIds.has(volunteer.id)) {
        assignedVolunteerIds.push(volunteer.id);
        selectedIds.add(volunteer.id);
      }
    }
    if (assignedVolunteerIds.length < event.minVolunteers) {
      cancelEvent(
        resultEvents,
        index,
        event,
        `Only ${assignedVolunteerIds.length} volunteers are available in ${event.slot}; ${event.minVolunteers} are required.`,
        changeLog,
      );
      continue;
    }

    const totalCost = event.operatingCost + venue.costPerSlot;
    if (totalSpend + totalCost > totalBudget) {
      cancelEvent(resultEvents, index, event, `Scheduling this event would exceed the remaining budget of ${totalBudget - totalSpend}.`, changeLog);
      continue;
    }

    resultEvents[index] = {
      ...event,
      venueId: venue.id,
      assignedVolunteerIds,
      status: 'SCHEDULED',
      totalCost,
    };
    venueBookings.add(bookingKey(event.slot, venue.id));
    for (const id of assignedVolunteerIds) volunteerBookings.add(bookingKey(event.slot, id));
    totalSpend += totalCost;
  }

  const usedVolunteerIds = new Set(
    resultEvents.filter((event) => event.status !== 'CANCELLED').flatMap((event) => event.assignedVolunteerIds),
  );
  return {
    events: resultEvents,
    totalSpend,
    remainingFunds: totalBudget - totalSpend,
    unassignedVolunteers: volunteers.filter((volunteer) => !usedVolunteerIds.has(volunteer.id)).map((volunteer) => volunteer.id),
    changeLog,
  };
}

function cancelEvent(
  events: FestivalEvent[],
  index: number,
  event: FestivalEvent,
  reason: string,
  changeLog: ChangeLogEntry[],
): void {
  changeLog.push({
    id: `BASELINE-${event.id}`,
    step: 0,
    disruptionTitle: 'Baseline Scheduling',
    eventId: event.id,
    action: 'CANCELLED',
    reason,
    costDelta: -event.totalCost,
  });
  events[index] = { ...event, status: 'CANCELLED', venueId: null, assignedVolunteerIds: [], totalCost: 0 };
}
