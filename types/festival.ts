export type EventStatus = 'COMPLETED' | 'SCHEDULED' | 'MOVED' | 'CANCELLED';

export type EventPriority = 'CRITICAL' | 'HIGH' | 'MEDIUM' | 'LOW';

export interface Venue {
  id: string;
  name: string;
  capacity: number;
  costPerSlot: number;
  isClosed: boolean;
}

export interface Volunteer {
  id: string;
  name: string;
  availableSlots: string[];
}

export interface FestivalEvent {
  id: string;
  name: string;
  priority: EventPriority;
  expectedAttendance: number;
  minVolunteers: number;
  operatingCost: number;
  slot: string;
  venueId: string | null;
  assignedVolunteerIds: string[];
  status: EventStatus;
  totalCost: number;
}

export interface ChangeLogEntry {
  id: string;
  step: number;
  disruptionTitle: string;
  eventId: string;
  action: 'MOVED' | 'CANCELLED' | 'STAFF_ADJUSTED' | 'LOCKED';
  reason: string;
  costDelta: number;
}

export interface SimulationScore {
  completedEvents: number;
  budgetEfficiency: number;
  resourceAllocation: number;
  adaptation: number;
  consistency: number;
  total: number;
}

export interface SimulationState {
  step: number;
  totalBudget: number;
  totalSpend: number;
  remainingFunds: number;
  unassignedVolunteers: string[];
  venues: Venue[];
  volunteers: Volunteer[];
  events: FestivalEvent[];
  changeLog: ChangeLogEntry[];
  score: SimulationScore;
}
