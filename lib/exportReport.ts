import type { SimulationState } from '../types/festival';
import { checkAuditConsistency } from './scoring';

const currency = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  maximumFractionDigits: 0,
});

function formatINR(value: number): string {
  return currency.format(value);
}

function tableCell(value: string): string {
  return value.replace(/\\/g, '\\\\').replace(/\|/g, '\\|').replace(/\r?\n/g, ' ');
}

function formatDelta(value: number): string {
  return value > 0 ? `+${formatINR(value)}` : formatINR(value);
}

export function exportScheduleAsJson(state: SimulationState): string {
  const venuesById = new Map(state.venues.map((venue) => [venue.id, venue.name]));
  const report = {
    step: state.step,
    budget: {
      totalBudget: state.totalBudget,
      totalSpend: state.totalSpend,
      remainingFunds: state.remainingFunds,
    },
    score: state.score,
    unassignedVolunteers: state.unassignedVolunteers,
    events: state.events.map((event) => ({
      id: event.id,
      slot: event.slot,
      venue: event.venueId ? venuesById.get(event.venueId) ?? null : null,
      staffing: {
        assigned: event.assignedVolunteerIds.length,
        minimum: event.minVolunteers,
        volunteerIds: event.assignedVolunteerIds,
      },
      status: event.status,
      cost: event.totalCost,
    })),
    changeLog: state.changeLog,
  };
  return JSON.stringify(report, null, 2);
}

export function exportScheduleAsMarkdown(state: SimulationState): string {
  const venuesById = new Map(state.venues.map((venue) => [venue.id, venue.name]));
  const audit = checkAuditConsistency(state);
  const scores = [
    ['Completed events', state.score.completedEvents, 30],
    ['Budget efficiency', state.score.budgetEfficiency, 20],
    ['Resource allocation', state.score.resourceAllocation, 20],
    ['Adaptation', state.score.adaptation, 20],
    ['Consistency', state.score.consistency, 10],
    ['Total case score', state.score.total, 100],
  ] as const;
  const lines = [
    '# Festival Crisis Manager — Revised Schedule',
    '',
    `Simulation step: **${state.step}**`,
    '',
    '## Budget & Case Score',
    '',
    '| Metric | Result |',
    '| --- | ---: |',
    `| Total budget | ${formatINR(state.totalBudget)} |`,
    `| Total spend | ${formatINR(state.totalSpend)} |`,
    `| Remaining funds | ${formatINR(state.remainingFunds)} |`,
    ...scores.map(([label, score, maximum]) => `| ${label} | ${score.toFixed(2)} / ${maximum} |`),
    '',
    '## Revised Schedule',
    '',
    '| Event ID | Name | Slot | Room | Staffing | Cost | Status |',
    '| --- | --- | --- | --- | ---: | ---: | --- |',
    ...state.events.map((event) => {
      const room = event.venueId ? venuesById.get(event.venueId) ?? 'Unknown venue' : 'Unassigned';
      return `| ${tableCell(event.id)} | ${tableCell(event.name)} | ${tableCell(event.slot)} | ${tableCell(room)} | ${event.assignedVolunteerIds.length}/${event.minVolunteers} | ${formatINR(event.totalCost)} | ${event.status} |`;
    }),
    '',
    '## Change Log',
    '',
    ...(state.changeLog.length
      ? state.changeLog.map((entry) =>
          `- **Step ${entry.step} · ${tableCell(entry.eventId)} · ${entry.action}** — ${tableCell(entry.reason)} (${formatDelta(entry.costDelta)})`,
        )
      : ['- No changes recorded.']),
    '',
    `Unassigned volunteers: **${state.unassignedVolunteers.length}**`,
    `Audit consistency: **${audit.isConsistent ? 'PASS' : 'FAIL'}**`,
    ...audit.issues.map((issue) => `- ${tableCell(issue)}`),
    '',
  ];
  return lines.join('\n');
}
