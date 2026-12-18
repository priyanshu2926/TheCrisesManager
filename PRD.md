# PRD.md — The Crisis Manager (College Festival Planner)

## 1. Core Goal
A constraint-solving festival operations dashboard that generates a feasible baseline schedule for a 5,000-attendee college festival and dynamically re-plans upcoming events as real-time disruptions occur. Built for festival organizers and hackathon judges who need deterministic, auditable schedules, live budget tracking, and clear change logs after every crisis.

## 2. MVP Features (In Scope)
1. **Baseline Plan Generator:** Loads initial festival data (50 volunteers, 10 venues, 30 events, INR 5,00,000 budget) and produces a verified, conflict-free starting schedule with total spend and unassigned volunteer counts.
2. **Sequential Disruption Engine:** Applies ordered updates (speaker cancellation, two venue closures, sponsor withdrawal / budget cut) while **locking completed events** and only re-scheduling upcoming ones.
3. **Hard-Constraint Validator:** Checks every event assignment against four strict rules—venue capacity (`capacity >= attendance`), minimum volunteer staffing (`assigned >= required`), no room/volunteer time overlaps, and remaining budget (`totalSpend <= budget`). Infeasible events are automatically flagged as uncounted/cancelled.
4. **Demo Case Presets:** One-click replay of the exact prompt scenario (30% budget drop to INR 3,50,000 + a 200-person workshop displaced from its room, automatically evaluating the 120-seat vs. 220-seat replacement).
5. **Auditable Snapshot & Change Log:** Displays the revised schedule table (Event ID, Slot, Room, Staffing, Status, Cost), budget metrics (Total Spend, Remaining Funds), unassigned volunteers, and a step-by-step Change Log explaining every move or cancellation.

## 3. Out of Scope (Do Not Build)
- User authentication, login screens, or role-based team permissions.
- External database persistence or backend APIs (keep state deterministic in-memory with JSON seed data + optional `localStorage` reset).
- Real-time notifications, emails, or SMS alerts for volunteers/attendees.
- Complex drag-and-drop Gantt charts or 3D venue maps.
- Multi-day/multi-festival tenancy or payment gateway integrations.

## 4. Tech Stack
- **Framework:** Next.js 15 (App Router) + TypeScript — AI models write reliable, strongly-typed React components and pure solver logic here.
- **Styling:** Tailwind CSS + `lucide-react` icons — clean, high-contrast operational dashboard with zero CSS bloat.
- **State & Persistence:** Pure React state (`useReducer`) + static TypeScript seed data (`/data/festivalSeed.ts`). No external DB needed for deterministic simulation and instant replays.
- **Validation:** Pure TypeScript solver/validator functions (`/lib/scheduler.ts`) with zero side effects so every update produces 100% consistent schedules, costs, and logs.

## 5. Data Model / Schema
```ts
export type EventStatus = 'COMPLETED' | 'SCHEDULED' | 'MOVED' | 'CANCELLED';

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
  availableSlots: string[]; // e.g., ["S1", "S2", "S3"]
}

export interface FestivalEvent {
  id: string;              // e.g., "EVT-01"
  name: string;
  priority: 'CRITICAL' | 'HIGH' | 'MEDIUM' | 'LOW';
  expectedAttendance: number;
  minVolunteers: number;
  operatingCost: number;   // non-venue cost (speaker, equipment, etc.)
  slot: string;            // e.g., "S1", "S2", "S3", "S4"
  venueId: string | null;
  assignedVolunteerIds: string[];
  status: EventStatus;
  totalCost: number;       // operatingCost + venue.costPerSlot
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

export interface SimulationState {
  step: number;
  totalBudget: number;     // starts at 500000 (INR 5L)
  totalSpend: number;
  remainingFunds: number;
  unassignedVolunteers: string[];
  venues: Venue[];
  volunteers: Volunteer[];
  events: FestivalEvent[];
  changeLog: ChangeLogEntry[];
  score: {
    completedEvents: number;   // /30
    budgetEfficiency: number;  // /20
    resourceAllocation: number;// /20
    adaptation: number;        // /20
    consistency: number;       // /10
    total: number;             // /100
  };
}