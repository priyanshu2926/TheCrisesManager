import type { FestivalEvent, Venue, Volunteer } from '../types/festival';

export const TOTAL_BUDGET = 500_000;

const slots = ['S1', 'S2', 'S3', 'S4'];

export const venues: Venue[] = [
  { id: 'VEN-01', name: 'Grand Auditorium', capacity: 2000, costPerSlot: 12000, isClosed: false },
  { id: 'VEN-02', name: 'Open Air Theatre', capacity: 1500, costPerSlot: 9000, isClosed: false },
  { id: 'VEN-03', name: 'Convention Hall', capacity: 1000, costPerSlot: 8000, isClosed: false },
  { id: 'VEN-04', name: 'Innovation Centre', capacity: 800, costPerSlot: 7000, isClosed: false },
  { id: 'VEN-05', name: 'Seminar Hall A', capacity: 600, costPerSlot: 5000, isClosed: false },
  { id: 'VEN-06', name: 'Seminar Hall B', capacity: 450, costPerSlot: 4500, isClosed: false },
  { id: 'VEN-07', name: 'Studio Theatre', capacity: 300, costPerSlot: 4000, isClosed: false },
  { id: 'VEN-08', name: 'Workshop Lab', capacity: 220, costPerSlot: 4500, isClosed: false },
  { id: 'VEN-09', name: 'Media Room', capacity: 180, costPerSlot: 2500, isClosed: false },
  { id: 'VEN-10', name: 'Collaboration Room', capacity: 120, costPerSlot: 2000, isClosed: false },
];

const volunteerNames = [
  'Aarav Sharma', 'Aditi Verma', 'Aditya Nair', 'Aisha Khan', 'Akash Mehta',
  'Ananya Iyer', 'Arjun Rao', 'Avni Patel', 'Dev Malhotra', 'Diya Menon',
  'Farhan Ali', 'Gauri Joshi', 'Harsh Gupta', 'Ishita Das', 'Kabir Singh',
  'Kavya Reddy', 'Kunal Shah', 'Meera Kapoor', 'Mihir Kulkarni', 'Naina Bose',
  'Neel Chawla', 'Nisha Thomas', 'Om Prakash', 'Pranav Desai', 'Rhea Dutta',
  'Rohan Bhat', 'Saanvi Jain', 'Sameer Sheikh', 'Sara Fernandes', 'Shaurya Roy',
  'Shreya Pillai', 'Siddharth Jain', 'Simran Kaur', 'Tanvi Mishra', 'Tara Krishnan',
  'Uday Sethi', 'Vanshika Rao', 'Varun Sood', 'Vedant Patil', 'Yash Agarwal',
  'Zara Qureshi', 'Aniket Ghosh', 'Bhavna Menon', 'Chirag Arora', 'Esha Kulkarni',
  'Manav Bansal', 'Pooja Nambiar', 'Rahul Sinha', 'Sakshi Anand', 'Vivek Shetty',
];

function slotsForIndex(index: number): string[] {
  if (index < 14) return ['S1', 'S2', 'S3', 'S4'];
  if (index < 28) return ['S1', 'S2', 'S3'];
  if (index < 40) return ['S2', 'S3', 'S4'];
  return ['S1', 'S4'];
}

export const volunteers: Volunteer[] = volunteerNames.map((name, index) => ({
  id: `VOL-${String(index + 1).padStart(2, '0')}`,
  name,
  availableSlots: slotsForIndex(index),
}));

type EventDefinition = Omit<
  Pick<
    FestivalEvent,
    'id' | 'name' | 'priority' | 'expectedAttendance' | 'minVolunteers' | 'operatingCost' | 'slot' | 'venueId'
  >,
  'venueId'
> & { venueId: string; completed?: boolean };

const eventDefinitions: EventDefinition[] = [
  { id: 'EVT-01', name: 'Festival Opening Ceremony', priority: 'CRITICAL', expectedAttendance: 1700, minVolunteers: 6, operatingCost: 16000, slot: 'S1', venueId: 'VEN-01', completed: true },
  { id: 'EVT-02', name: 'Indie Bands Showcase', priority: 'HIGH', expectedAttendance: 1300, minVolunteers: 5, operatingCost: 14000, slot: 'S1', venueId: 'VEN-02', completed: true },
  { id: 'EVT-03', name: 'Startup Founders Panel', priority: 'HIGH', expectedAttendance: 700, minVolunteers: 4, operatingCost: 9000, slot: 'S1', venueId: 'VEN-03' },
  { id: 'EVT-04', name: 'Robotics Exhibition', priority: 'MEDIUM', expectedAttendance: 520, minVolunteers: 4, operatingCost: 9000, slot: 'S1', venueId: 'VEN-04' },
  { id: 'EVT-05', name: 'Classical Dance Showcase', priority: 'HIGH', expectedAttendance: 480, minVolunteers: 4, operatingCost: 10000, slot: 'S1', venueId: 'VEN-05', completed: true },
  { id: 'EVT-06', name: 'Film Scoring Masterclass', priority: 'MEDIUM', expectedAttendance: 360, minVolunteers: 3, operatingCost: 7000, slot: 'S1', venueId: 'VEN-06' },
  { id: 'EVT-07', name: 'Campus Photography Walk', priority: 'LOW', expectedAttendance: 240, minVolunteers: 3, operatingCost: 4000, slot: 'S1', venueId: 'VEN-07' },
  { id: 'EVT-08', name: 'Watercolour Workshop', priority: 'MEDIUM', expectedAttendance: 180, minVolunteers: 3, operatingCost: 5000, slot: 'S1', venueId: 'VEN-09' },
  { id: 'EVT-09', name: 'National Debate Final', priority: 'CRITICAL', expectedAttendance: 1500, minVolunteers: 5, operatingCost: 12000, slot: 'S2', venueId: 'VEN-01' },
  { id: 'EVT-10', name: 'Electronic Music Night', priority: 'HIGH', expectedAttendance: 1200, minVolunteers: 5, operatingCost: 15000, slot: 'S2', venueId: 'VEN-02' },
  { id: 'EVT-11', name: 'AI for Social Good Talk', priority: 'HIGH', expectedAttendance: 850, minVolunteers: 4, operatingCost: 8000, slot: 'S2', venueId: 'VEN-03' },
  { id: 'EVT-12', name: 'Sustainable Design Expo', priority: 'MEDIUM', expectedAttendance: 620, minVolunteers: 4, operatingCost: 10000, slot: 'S2', venueId: 'VEN-04' },
  { id: 'EVT-13', name: 'Street Theatre Performance', priority: 'MEDIUM', expectedAttendance: 500, minVolunteers: 4, operatingCost: 9000, slot: 'S2', venueId: 'VEN-05' },
  { id: 'EVT-14', name: 'Career Stories Roundtable', priority: 'MEDIUM', expectedAttendance: 400, minVolunteers: 3, operatingCost: 6000, slot: 'S2', venueId: 'VEN-06' },
  { id: 'EVT-15', name: 'Clay Modelling Session', priority: 'LOW', expectedAttendance: 280, minVolunteers: 3, operatingCost: 5000, slot: 'S2', venueId: 'VEN-07' },
  // 200-person workshop starts in Studio Theatre (300). Demo closes that room; 220 and 120 remain as replacements.
  { id: 'EVT-16', name: 'Arduino Basics Workshop', priority: 'MEDIUM', expectedAttendance: 200, minVolunteers: 4, operatingCost: 8000, slot: 'S4', venueId: 'VEN-07' },
  { id: 'EVT-17', name: 'Intercollege Quiz Championship', priority: 'HIGH', expectedAttendance: 900, minVolunteers: 5, operatingCost: 8000, slot: 'S3', venueId: 'VEN-01' },
  { id: 'EVT-18', name: 'Folk Fusion Concert', priority: 'HIGH', expectedAttendance: 1400, minVolunteers: 5, operatingCost: 16000, slot: 'S3', venueId: 'VEN-02' },
  { id: 'EVT-19', name: 'Entrepreneurship Pitch Night', priority: 'HIGH', expectedAttendance: 780, minVolunteers: 4, operatingCost: 10000, slot: 'S3', venueId: 'VEN-03' },
  { id: 'EVT-20', name: '3D Printing Demonstration', priority: 'MEDIUM', expectedAttendance: 650, minVolunteers: 4, operatingCost: 12000, slot: 'S3', venueId: 'VEN-04' },
  { id: 'EVT-21', name: 'Poetry Slam', priority: 'MEDIUM', expectedAttendance: 550, minVolunteers: 4, operatingCost: 7000, slot: 'S3', venueId: 'VEN-05' },
  { id: 'EVT-22', name: 'Yoga and Mindfulness', priority: 'LOW', expectedAttendance: 350, minVolunteers: 3, operatingCost: 5000, slot: 'S3', venueId: 'VEN-06' },
  { id: 'EVT-23', name: 'Podcasting for Beginners', priority: 'LOW', expectedAttendance: 160, minVolunteers: 3, operatingCost: 6000, slot: 'S3', venueId: 'VEN-09' },
  { id: 'EVT-24', name: 'Cybersecurity Capture-the-Flag', priority: 'CRITICAL', expectedAttendance: 1600, minVolunteers: 6, operatingCost: 13000, slot: 'S4', venueId: 'VEN-01' },
  { id: 'EVT-25', name: 'Closing DJ Set', priority: 'HIGH', expectedAttendance: 1350, minVolunteers: 5, operatingCost: 16000, slot: 'S4', venueId: 'VEN-02' },
  { id: 'EVT-26', name: 'Student Film Festival', priority: 'HIGH', expectedAttendance: 950, minVolunteers: 4, operatingCost: 14000, slot: 'S4', venueId: 'VEN-03' },
  { id: 'EVT-27', name: 'Electric Vehicle Showcase', priority: 'MEDIUM', expectedAttendance: 740, minVolunteers: 4, operatingCost: 11000, slot: 'S4', venueId: 'VEN-04' },
  { id: 'EVT-28', name: 'Fashion and Upcycling Show', priority: 'MEDIUM', expectedAttendance: 580, minVolunteers: 4, operatingCost: 11000, slot: 'S4', venueId: 'VEN-05' },
  { id: 'EVT-29', name: 'Public Speaking Clinic', priority: 'MEDIUM', expectedAttendance: 420, minVolunteers: 3, operatingCost: 6000, slot: 'S4', venueId: 'VEN-06' },
  { id: 'EVT-30', name: 'Origami Art Workshop', priority: 'LOW', expectedAttendance: 200, minVolunteers: 3, operatingCost: 5000, slot: 'S4', venueId: 'VEN-08' },
];

const venueById = new Map<string, Venue>(
  venues.map((venue): [string, Venue] => [venue.id, venue]),
);
const assignedPerSlot: Record<string, number> = {};

export const events: FestivalEvent[] = eventDefinitions.map((definition) => {
  const venue = venueById.get(definition.venueId);
  if (!venue) {
    throw new Error(`Unknown venue ${definition.venueId} for ${definition.id}`);
  }

  const volunteerOffset = assignedPerSlot[definition.slot] ?? 0;
  assignedPerSlot[definition.slot] = volunteerOffset + definition.minVolunteers;

  const { completed, ...rest } = definition;
  return {
    ...rest,
    assignedVolunteerIds: Array.from({ length: definition.minVolunteers }, (_, index) =>
      `VOL-${String(volunteerOffset + index + 1).padStart(2, '0')}`,
    ),
    status: completed ? 'COMPLETED' : 'SCHEDULED',
    totalCost: definition.operatingCost + venue.costPerSlot,
  };
});

export const festivalSeed = {
  totalBudget: TOTAL_BUDGET,
  venues,
  volunteers,
  events,
};
