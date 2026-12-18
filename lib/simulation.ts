import { festivalSeed } from '../data/festivalSeed';
import { applyDisruption, PRESET_DISRUPTIONS } from './disruptions';
import { attachScore } from './scoring';
import { buildFeasibleBaseline } from './scheduler';
import type { SimulationState } from '../types/festival';

export function createBaseline(): SimulationState {
  const baseline = buildFeasibleBaseline(
    festivalSeed.venues,
    festivalSeed.volunteers,
    festivalSeed.events,
    festivalSeed.totalBudget,
  );
  return attachScore({
    step: 0,
    totalBudget: festivalSeed.totalBudget,
    totalSpend: baseline.totalSpend,
    remainingFunds: baseline.remainingFunds,
    unassignedVolunteers: baseline.unassignedVolunteers,
    venues: festivalSeed.venues,
    volunteers: festivalSeed.volunteers,
    events: baseline.events,
    changeLog: baseline.changeLog,
    score: { completedEvents: 0, budgetEfficiency: 0, resourceAllocation: 0, adaptation: 0, consistency: 0, total: 0 },
  });
}

export function advanceSimulation(state: SimulationState): SimulationState {
  const disruption = PRESET_DISRUPTIONS[state.step];
  return disruption ? attachScore(applyDisruption(state, disruption)) : state;
}

export function createStateAtStep(step: number): SimulationState {
  const targetStep = Number.isInteger(step)
    ? Math.max(0, Math.min(PRESET_DISRUPTIONS.length, step))
    : 0;
  let state = createBaseline();
  while (state.step < targetStep) state = advanceSimulation(state);
  return state;
}
