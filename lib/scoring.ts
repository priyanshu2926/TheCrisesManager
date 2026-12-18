import type { SimulationScore, SimulationState } from '../types/festival';
import { validateSchedule } from './scheduler';

export interface AuditConsistencyResult {
  isConsistent: boolean;
  issues: string[];
}

const roundScore = (value: number, maximum: number): number =>
  Math.round(Math.max(0, Math.min(maximum, value)) * 100) / 100;

export function calculateScore(state: SimulationState): SimulationScore {
  const validation = validateSchedule(state);
  const totalEvents = state.events.length;
  const budgetExceeded = validation.violations.some((violation) => violation.code === 'BUDGET_EXCEEDED');
  const eventViolations = new Set(
    validation.violations.flatMap((violation) => violation.eventId === null ? [] : [violation.eventId]),
  );
  const validStatuses = new Set(['COMPLETED', 'SCHEDULED', 'MOVED']);
  const validEvents = state.events.filter(
    (event) => validStatuses.has(event.status) && !eventViolations.has(event.id) && !budgetExceeded,
  ).length;
  const completedEvents = totalEvents === 0 ? 0 : (validEvents / totalEvents) * 30;

  const cancelledRatio = totalEvents === 0
    ? 0
    : state.events.filter((event) => event.status === 'CANCELLED').length / totalEvents;
  const spend = validation.totalSpend;
  const budgetFactor = spend > state.totalBudget
    ? (spend > 0 ? state.totalBudget / spend : 0)
    : 1 - (state.totalBudget > 0 ? (state.totalBudget - spend) / state.totalBudget : 0) * cancelledRatio;
  const budgetEfficiency = roundScore(20 * budgetFactor, 20);

  const registeredVolunteers = new Set(state.volunteers.map((volunteer) => volunteer.id));
  const assignedVolunteers = new Set(
    state.events
      .filter((event) => event.status !== 'CANCELLED')
      .flatMap((event) => event.assignedVolunteerIds)
      .filter((id) => registeredVolunteers.has(id)),
  );
  const volunteerConflicts = validation.violations.some((violation) => violation.code === 'VOLUNTEER_CONFLICT');
  const utilization = state.volunteers.length === 0
    ? 0
    : Math.min(1, assignedVolunteers.size / state.volunteers.length);
  const resourceAllocation = roundScore(20 * utilization * (volunteerConflicts ? 0 : 1), 20);

  const priorityEvents = state.events.filter((event) => event.priority === 'CRITICAL' || event.priority === 'HIGH');
  const preservedPriorityEvents = priorityEvents.filter(
    (event) => validStatuses.has(event.status) && !eventViolations.has(event.id) && !budgetExceeded,
  ).length;
  const priorityRatio = priorityEvents.length === 0 ? 1 : preservedPriorityEvents / priorityEvents.length;
  const completed = state.events.filter((event) => event.status === 'COMPLETED');
  const changedCompletedIds = new Set(
    state.changeLog
      .filter((entry) => entry.action === 'MOVED' || entry.action === 'CANCELLED' || entry.action === 'STAFF_ADJUSTED')
      .map((entry) => entry.eventId),
  );
  const lockedRatio = completed.length === 0
    ? 1
    : completed.filter((event) => !changedCompletedIds.has(event.id)).length / completed.length;
  const adaptation = roundScore(20 * Math.min(1, Math.max(0, state.step) / 4) * priorityRatio * lockedRatio, 20);

  const audit = checkAuditConsistency(state);
  const consistency = roundScore(10 - audit.issues.length * 2, 10);
  const completedScore = roundScore(completedEvents, 30);
  const total = roundScore(completedScore + budgetEfficiency + resourceAllocation + adaptation + consistency, 100);
  return { completedEvents: completedScore, budgetEfficiency, resourceAllocation, adaptation, consistency, total };
}

export function attachScore(state: SimulationState): SimulationState {
  return { ...state, score: calculateScore(state) };
}

export function checkAuditConsistency(state: SimulationState): AuditConsistencyResult {
  const issues: string[] = [];
  const sum = state.events.reduce(
    (total, event) => total + (event.status === 'CANCELLED' ? 0 : event.totalCost),
    0,
  );
  if (sum !== state.totalSpend) issues.push(`totalSpend is ${state.totalSpend}; event costs sum to ${sum}.`);
  if (state.totalBudget - state.totalSpend !== state.remainingFunds) {
    issues.push(`remainingFunds is ${state.remainingFunds}; expected ${state.totalBudget - state.totalSpend}.`);
  }
  for (const event of state.events) {
    if (event.status !== 'MOVED' && event.status !== 'CANCELLED') continue;
    const action = event.status === 'MOVED' ? 'MOVED' : 'CANCELLED';
    if (!state.changeLog.some((entry) => entry.eventId === event.id && entry.action === action)) {
      issues.push(`${event.id} is ${event.status} without a matching change-log entry.`);
    }
  }
  for (const violation of validateSchedule(state).violations) {
    issues.push(`Schedule violation: ${violation.message}`);
  }
  return { isConsistent: issues.length === 0, issues };
}
