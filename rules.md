### File 2: Project Rules

```markdown
# Project Rules — The Crisis Manager

## Context & Workflow
- Read `PRD.md` before any major feature or refactor.
- Explain your plan briefly in bullet points before editing more than 2 files.
- Never overwrite or remove working solver constraints or seed data without asking.

## Architecture & Modularity
- Keep all business logic (scheduling, validation, scoring) in pure TypeScript functions under `/lib/`. Zero React imports in `/lib/`.
- Max file length: 200 lines. Split large UI panels into separate components under `/components/`.
- Strict TypeScript only: no `any`, no non-null assertions (`!`) on venue/event lookups.

## Hard Domain Rules (Never Violate)
- NEVER count an event as `SCHEDULED` or `MOVED` if: `venue.capacity < event.expectedAttendance`, `assignedVolunteers.length < event.minVolunteers`, there is a time/venue conflict, or `totalSpend > totalBudget`.
- NEVER modify or cancel an event whose status is `COMPLETED`.
- Always verify math consistency: `totalSpend` MUST strictly equal the sum of `totalCost` for all non-cancelled events, and `remainingFunds = totalBudget - totalSpend`.
- Every status change MUST append a clear entry to `changeLog` with `eventId`, `action`, `reason`, and `costDelta`.

## UI & Styling
- Use Tailwind CSS and `lucide-react` exclusively. No external CSS files or heavy chart libraries.
- Visual vibe: crisp, high-contrast dark-mode operations dashboard (`slate-950` bg, `slate-900` cards, `emerald` for feasible, `amber` for moved, `rose` for cancelled/over-budget).
- Format all currency cleanly in INR (`₹3,50,000` or `INR 3.5L`).

## Error Handling & State
- Use `useReducer` for simulation transitions so every disruption step is deterministic and reversible via Reset.
- Display explicit inline warnings if a requested disruption leaves zero feasible venues for a `CRITICAL` event.