import { festivalSeed } from '../data/festivalSeed';
import { applyDisruption, PRESET_DISRUPTIONS, type Disruption } from './disruptions';
import { attachScore } from './scoring';
import { buildFeasibleBaseline } from './scheduler';
import type { ChangeLogEntry, SimulationState } from '../types/festival';

export function createBaseline(): SimulationState {
  const baseline = buildFeasibleBaseline(
    festivalSeed.venues.map((venue) => ({ ...venue })),
    festivalSeed.volunteers.map((volunteer) => ({
      ...volunteer,
      availableSlots: [...volunteer.availableSlots],
    })),
    festivalSeed.events.map((event) => ({
      ...event,
      assignedVolunteerIds: [...event.assignedVolunteerIds],
    })),
    festivalSeed.totalBudget,
  );

  const lockEntries: ChangeLogEntry[] = baseline.events
    .filter((event) => event.status === 'COMPLETED')
    .map((event) => ({
      id: `BASELINE-LOCK-${event.id}`,
      step: 0,
      disruptionTitle: 'Baseline lock',
      eventId: event.id,
      action: 'LOCKED',
      reason: 'Already completed before the crisis window — locked in place.',
      costDelta: 0,
    }));

  return attachScore({
    step: 0,
    totalBudget: festivalSeed.totalBudget,
    totalSpend: baseline.totalSpend,
    remainingFunds: baseline.remainingFunds,
    unassignedVolunteers: baseline.unassignedVolunteers,
    venues: festivalSeed.venues.map((venue) => ({ ...venue })),
    volunteers: festivalSeed.volunteers.map((volunteer) => ({
      ...volunteer,
      availableSlots: [...volunteer.availableSlots],
    })),
    events: baseline.events,
    changeLog: [...lockEntries, ...baseline.changeLog],
    score: {
      completedEvents: 0,
      budgetEfficiency: 0,
      resourceAllocation: 0,
      adaptation: 0,
      consistency: 0,
      total: 0,
    },
  });
}

export function advanceSimulation(state: SimulationState): SimulationState {
  const disruption = PRESET_DISRUPTIONS[state.step];
  return disruption ? attachScore(applyDisruption(state, disruption)) : state;
}

export function applyCustomDisruption(state: SimulationState, disruption: Disruption): SimulationState {
  return attachScore(applyDisruption(state, disruption));
}

export function createStateAtStep(step: number): SimulationState {
  const targetStep = Number.isInteger(step)
    ? Math.max(0, Math.min(PRESET_DISRUPTIONS.length, step))
    : 0;
  let state = createBaseline();
  while (state.step < targetStep) state = advanceSimulation(state);
  return state;
}
