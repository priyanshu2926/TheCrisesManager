import type { ChangeLogEntry, EventPriority, FestivalEvent, SimulationState, Venue } from '../types/festival';

export type Disruption =
  | { type: 'SPEAKER_CANCELLED'; eventId: string; title?: string }
  | { type: 'VENUES_CLOSED'; venueIds: string[]; title?: string }
  | { type: 'SPONSOR_WITHDRAWAL'; amount: number; percentage?: never; title?: string }
  | { type: 'SPONSOR_WITHDRAWAL'; percentage: number; amount?: never; title?: string }
  | { type: 'DEMO_WORKSHOP_CRISIS'; eventId?: string; title?: string };

export const PRESET_DISRUPTIONS: Disruption[] = [
  { type: 'SPEAKER_CANCELLED', eventId: 'EVT-03', title: 'Step 1: Speaker cancels' },
  { type: 'VENUES_CLOSED', venueIds: ['VEN-03', 'VEN-04'], title: 'Step 2: Two venues close' },
  { type: 'SPONSOR_WITHDRAWAL', percentage: 30, title: 'Step 3: Sponsor withdraws 30%' },
  { type: 'DEMO_WORKSHOP_CRISIS', eventId: 'EVT-16', title: 'Step 4: 200-person workshop crisis' },
];

const priorityRank: Record<EventPriority, number> = { CRITICAL: 0, HIGH: 1, MEDIUM: 2, LOW: 3 };
const key = (slot: string, id: string): string => `${slot}\u0000${id}`;

export function cloneSimulationState(state: SimulationState, nextStep = state.step + 1): SimulationState {
  return {
    ...state,
    step: nextStep,
    venues: state.venues.map((venue) => ({ ...venue })),
    volunteers: state.volunteers.map((v) => ({ ...v, availableSlots: [...v.availableSlots] })),
    events: state.events.map((e) =>
      e.status === 'COMPLETED' ? e : { ...e, assignedVolunteerIds: [...e.assignedVolunteerIds] },
    ),
    changeLog: [...state.changeLog],
    unassignedVolunteers: [...state.unassignedVolunteers],
    score: { ...state.score },
  };
}

export function applyDisruption(state: SimulationState, disruption: Disruption): SimulationState {
  const next = cloneSimulationState(state, state.step + 1);
  const title = disruption.title ?? disruption.type;

  switch (disruption.type) {
    case 'SPEAKER_CANCELLED':
      cancel(next, requireEvent(next, disruption.eventId), title, 'The speaker cancelled this event.');
      break;
    case 'VENUES_CLOSED': {
      for (const id of new Set(disruption.venueIds)) closeVenue(next, id);
      const closed = new Set(disruption.venueIds);
      reassign(
        next,
        next.events
          .filter(
            (e) =>
              e.status !== 'COMPLETED' &&
              e.status !== 'CANCELLED' &&
              e.venueId !== null &&
              closed.has(e.venueId),
          )
          .map((e) => e.id),
        title,
      );
      break;
    }
    case 'SPONSOR_WITHDRAWAL': {
      const reduction = sponsorReduction(next.totalBudget, disruption);
      next.totalBudget = Math.max(0, next.totalBudget - reduction);
      downgradeToBudget(next, title);
      cancelToBudget(next, title);
      break;
    }
    case 'DEMO_WORKSHOP_CRISIS': {
      const workshop = disruption.eventId
        ? requireEvent(next, disruption.eventId)
        : next.events.find((event) => event.expectedAttendance === 200 && /workshop/i.test(event.name));
      if (!workshop) throw new Error('No 200-person workshop was found for the demo crisis.');
      if (workshop.expectedAttendance !== 200) throw new Error(`${workshop.id} is not a 200-person workshop.`);
      next.totalBudget = Math.min(next.totalBudget, 350_000);
      downgradeToBudget(next, title, workshop.id);
      cancelToBudget(next, title, workshop.id);
      const closedVenueId = workshop.venueId;
      if (closedVenueId !== null) closeVenue(next, closedVenueId);
      const displaced =
        closedVenueId === null
          ? []
          : next.events
              .filter(
                (e) =>
                  e.status !== 'COMPLETED' &&
                  e.status !== 'CANCELLED' &&
                  e.venueId === closedVenueId,
              )
              .map((e) => e.id);
      if (workshop.status !== 'COMPLETED' && workshop.status !== 'CANCELLED') displaced.push(workshop.id);
      if (displaced.length > 0) {
        const small = next.venues.find((v) => v.capacity === 120);
        const large = next.venues.find((v) => v.capacity === 220);
        const note = `Rejected ${small?.name ?? '120-seat venue'}: 120 seats cannot accommodate 200 attendees. Prefer ${large?.name ?? '220-seat venue'} if affordable, open, and staffed.`;
        reassign(next, [...new Set(displaced)], title, note, large?.id, workshop.id);
      }
      break;
    }
  }

  return recalculate(next);
}

function sponsorReduction(
  budget: number,
  disruption: Extract<Disruption, { type: 'SPONSOR_WITHDRAWAL' }>,
): number {
  if ('amount' in disruption && typeof disruption.amount === 'number') {
    if (!Number.isFinite(disruption.amount) || disruption.amount < 0) {
      throw new Error('Sponsor withdrawal amount must be non-negative.');
    }
    return disruption.amount;
  }
  if ('percentage' in disruption && typeof disruption.percentage === 'number') {
    if (
      !Number.isFinite(disruption.percentage) ||
      disruption.percentage < 0 ||
      disruption.percentage > 100
    ) {
      throw new Error('Sponsor withdrawal percentage must be between 0 and 100.');
    }
    return Math.round((budget * disruption.percentage) / 100);
  }
  throw new Error('Sponsor withdrawal requires an amount or percentage.');
}

/** Move events into cheaper feasible rooms before cancelling. */
function downgradeToBudget(state: SimulationState, title: string, protectedId?: string): void {
  let spend = eventSpend(state.events);
  if (spend <= state.totalBudget) return;

  const candidates = state.events
    .map((event, index) => ({ event, index }))
    .filter(
      ({ event }) =>
        event.status !== 'COMPLETED' &&
        event.status !== 'CANCELLED' &&
        event.id !== protectedId &&
        event.priority !== 'CRITICAL',
    )
    .sort(
      (a, b) =>
        b.event.totalCost - a.event.totalCost ||
        priorityRank[b.event.priority] - priorityRank[a.event.priority] ||
        a.index - b.index,
    );

  for (const { event, index } of candidates) {
    if (spend <= state.totalBudget) break;

    const rooms = new Set<string>();
    const bookedVolunteers = new Set<string>();
    for (const other of state.events) {
      if (other.status === 'CANCELLED' || other.id === event.id) continue;
      if (other.venueId !== null) rooms.add(key(other.slot, other.venueId));
      for (const id of other.assignedVolunteerIds) bookedVolunteers.add(key(other.slot, id));
    }

    const spendWithout = spend - event.totalCost;
    const cheaper = findAssignment(
      state,
      event,
      rooms,
      bookedVolunteers,
      spendWithout,
      undefined,
      false,
      event.totalCost,
    );
    if (!cheaper) continue;

    const moved = event.venueId !== cheaper.venue.id || event.slot !== cheaper.slot;
    const staffChanged = event.assignedVolunteerIds.join('|') !== cheaper.volunteerIds.join('|');
    state.events[index] = {
      ...event,
      venueId: cheaper.venue.id,
      slot: cheaper.slot,
      assignedVolunteerIds: cheaper.volunteerIds,
      totalCost: cheaper.cost,
      status: moved ? 'MOVED' : event.status,
    };
    if (moved) {
      log(
        state,
        event.id,
        title,
        'MOVED',
        `Moved to cheaper ${cheaper.venue.name} in ${cheaper.slot} to fit the reduced budget.`,
        cheaper.cost - event.totalCost,
      );
    }
    if (staffChanged) {
      log(state, event.id, title, 'STAFF_ADJUSTED', `Volunteer staffing was adjusted for ${cheaper.slot}.`, 0);
    }
    spend = spendWithout + cheaper.cost;
  }
}

function cancelToBudget(state: SimulationState, title: string, protectedId?: string): void {
  let spend = eventSpend(state.events);
  const candidates = state.events
    .map((event, index) => ({ event, index }))
    .filter(
      ({ event }) =>
        event.status !== 'COMPLETED' && event.status !== 'CANCELLED' && event.id !== protectedId,
    )
    .sort(
      (a, b) =>
        priorityRank[b.event.priority] - priorityRank[a.event.priority] ||
        b.event.totalCost - a.event.totalCost ||
        a.index - b.index,
    );
  for (const { event } of candidates) {
    if (spend <= state.totalBudget) break;
    spend -= event.totalCost;
    cancel(
      state,
      event,
      title,
      `Cancelled to bring spend within the reduced budget of ${state.totalBudget}.`,
    );
  }
}

function reassign(
  state: SimulationState,
  ids: string[],
  title: string,
  note = '',
  preferredVenueId?: string,
  demoEventId?: string,
): void {
  const targetIds = new Set(ids);
  const roomBookings = new Set<string>();
  const volunteerBookings = new Set<string>();
  let spend = 0;
  for (const event of state.events) {
    if (event.status === 'CANCELLED' || targetIds.has(event.id)) continue;
    spend += event.totalCost;
    if (event.venueId !== null) roomBookings.add(key(event.slot, event.venueId));
    for (const id of event.assignedVolunteerIds) volunteerBookings.add(key(event.slot, id));
  }

  const targets = state.events
    .map((event, index) => ({ event, index }))
    .filter(
      ({ event }) => targetIds.has(event.id) && event.status !== 'COMPLETED' && event.status !== 'CANCELLED',
    )
    .sort(
      (a, b) =>
        priorityRank[a.event.priority] - priorityRank[b.event.priority] || a.index - b.index,
    );

  for (const { event, index } of targets) {
    const isDemo = event.id === demoEventId;
    const eventNote = isDemo ? note : '';
    const assignment = findAssignment(
      state,
      event,
      roomBookings,
      volunteerBookings,
      spend,
      preferredVenueId,
      isDemo,
    );
    if (!assignment) {
      cancel(
        state,
        event,
        title,
        `${eventNote ? `${eventNote} ` : ''}No available slot has an open venue, sufficient staffing, and affordable capacity.`,
      );
      continue;
    }
    const moved = event.venueId !== assignment.venue.id || event.slot !== assignment.slot;
    const staffChanged = event.assignedVolunteerIds.join('|') !== assignment.volunteerIds.join('|');
    const reason = `${eventNote ? `${eventNote} ` : ''}Reassigned to ${assignment.venue.name} in ${assignment.slot}.`;
    state.events[index] = {
      ...event,
      venueId: assignment.venue.id,
      slot: assignment.slot,
      assignedVolunteerIds: assignment.volunteerIds,
      totalCost: assignment.cost,
      status: moved ? 'MOVED' : event.status,
    };
    if (moved) log(state, event.id, title, 'MOVED', reason, assignment.cost - event.totalCost);
    if (staffChanged) {
      log(state, event.id, title, 'STAFF_ADJUSTED', `Volunteer staffing was adjusted for ${assignment.slot}.`, 0);
    }
    roomBookings.add(key(assignment.slot, assignment.venue.id));
    for (const id of assignment.volunteerIds) volunteerBookings.add(key(assignment.slot, id));
    spend += assignment.cost;
  }
}

function findAssignment(
  state: SimulationState,
  event: FestivalEvent,
  rooms: Set<string>,
  bookedVolunteers: Set<string>,
  spend: number,
  preferredVenueId?: string,
  demo = false,
  mustBeCheaperThan?: number,
): { venue: Venue; slot: string; volunteerIds: string[]; cost: number } | undefined {
  const slots = [...new Set([event.slot, ...state.volunteers.flatMap((volunteer) => volunteer.availableSlots)])];
  for (let slotIndex = 0; slotIndex < slots.length; slotIndex++) {
    const slot = slots[slotIndex];
    const venues = state.venues
      .filter(
        (v) =>
          !v.isClosed &&
          v.capacity >= event.expectedAttendance &&
          !rooms.has(key(slot, v.id)) &&
          !(demo && slotIndex === 0 && preferredVenueId && v.id !== preferredVenueId),
      )
      .sort(
        (a, b) =>
          Number(b.id === preferredVenueId) - Number(a.id === preferredVenueId) ||
          a.costPerSlot - b.costPerSlot,
      );
    for (const venue of venues) {
      const volunteerIds: string[] = [];
      const selected = new Set<string>();
      const available = [...event.assignedVolunteerIds, ...state.volunteers.map((volunteer) => volunteer.id)];
      for (const id of available) {
        const person = state.volunteers.find((volunteer) => volunteer.id === id);
        if (
          person &&
          person.availableSlots.includes(slot) &&
          !bookedVolunteers.has(key(slot, id)) &&
          !selected.has(id) &&
          volunteerIds.length < event.minVolunteers
        ) {
          volunteerIds.push(id);
          selected.add(id);
        }
      }
      const cost = event.operatingCost + venue.costPerSlot;
      if (
        volunteerIds.length >= event.minVolunteers &&
        spend + cost <= state.totalBudget &&
        (mustBeCheaperThan === undefined || cost < mustBeCheaperThan)
      ) {
        return { venue, slot, volunteerIds, cost };
      }
    }
  }
  return undefined;
}

function cancel(state: SimulationState, event: FestivalEvent, title: string, reason: string): void {
  if (event.status === 'COMPLETED' || event.status === 'CANCELLED') return;
  const index = state.events.findIndex((item) => item.id === event.id);
  state.events[index] = {
    ...event,
    status: 'CANCELLED',
    venueId: null,
    assignedVolunteerIds: [],
    totalCost: 0,
  };
  log(state, event.id, title, 'CANCELLED', reason, -event.totalCost);
}

export function appendLog(
  state: SimulationState,
  eventId: string,
  title: string,
  action: ChangeLogEntry['action'],
  reason: string,
  costDelta: number,
): void {
  log(state, eventId, title, action, reason, costDelta);
}

function log(
  state: SimulationState,
  eventId: string,
  title: string,
  action: ChangeLogEntry['action'],
  reason: string,
  costDelta: number,
): void {
  state.changeLog.push({
    id: `STEP-${state.step}-${eventId}-${state.changeLog.length + 1}`,
    step: state.step,
    disruptionTitle: title,
    eventId,
    action,
    reason,
    costDelta,
  });
}

function requireEvent(state: SimulationState, id: string): FestivalEvent {
  const event = state.events.find((item) => item.id === id);
  if (!event) throw new Error(`Unknown event ${id}.`);
  return event;
}

function closeVenue(state: SimulationState, id: string): void {
  const venue = state.venues.find((item) => item.id === id);
  if (!venue) throw new Error(`Unknown venue ${id}.`);
  if (state.events.some((event) => event.status === 'COMPLETED' && event.venueId === id)) {
    throw new Error(`Cannot close ${venue.name}; it hosts a completed event.`);
  }
  venue.isClosed = true;
}

function eventSpend(events: FestivalEvent[]): number {
  return events.reduce((total, event) => total + (event.status === 'CANCELLED' ? 0 : event.totalCost), 0);
}

export function recalculate(state: SimulationState): SimulationState {
  state.totalSpend = eventSpend(state.events);
  if (state.totalSpend > state.totalBudget) {
    throw new Error(`Spend ${state.totalSpend} exceeds budget ${state.totalBudget}.`);
  }
  state.remainingFunds = state.totalBudget - state.totalSpend;
  const assigned = new Set(
    state.events.filter((e) => e.status !== 'CANCELLED').flatMap((e) => e.assignedVolunteerIds),
  );
  state.unassignedVolunteers = state.volunteers.filter((v) => !assigned.has(v.id)).map((v) => v.id);
  return state;
}

export function pickVolunteersForSlot(
  state: SimulationState,
  event: FestivalEvent,
  slot: string,
  excludeEventId: string,
): string[] {
  const booked = new Set<string>();
  for (const other of state.events) {
    if (other.status === 'CANCELLED' || other.id === excludeEventId || other.slot !== slot) continue;
    for (const id of other.assignedVolunteerIds) booked.add(id);
  }
  const selected: string[] = [];
  const seen = new Set<string>();
  const preferred = [...event.assignedVolunteerIds, ...state.volunteers.map((v) => v.id)];
  for (const id of preferred) {
    if (selected.length >= event.minVolunteers) break;
    if (seen.has(id) || booked.has(id)) continue;
    const person = state.volunteers.find((v) => v.id === id);
    if (!person?.availableSlots.includes(slot)) continue;
    selected.push(id);
    seen.add(id);
  }
  return selected;
}
