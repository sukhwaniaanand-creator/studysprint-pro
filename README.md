# StudySprint Pro — Smart Study Planner & Analytics

**StudySprint Pro** is a responsive, browser-based study planner, focus workspace, and analytics tracker built for school students (**IAIB 2026 — PS 03: Education: StudySprint — Smart Study Planner**). It runs completely locally in the browser using `LocalStorage` with zero backend servers, zero accounts, and zero external API dependencies.

## Features Implemented

### Mandatory Requirements (F1–F6)
- **F1 — Add Study Sessions**: Record subject (8 predefined school subjects + custom subjects), local calendar date, duration in minutes, confidence rating (1–5), and optional topic notes. Enforces positive integer durations, rejects impossible and future dates, rejects blank/duplicate subject names (case-insensitive), and enforces the `1,440`-minute daily cap across sessions.
- **F2 — Persistent Study History**: Versioned `LocalStorage` persistence (`studysprint_pro_v1`), newest-first ordering, empty states, corruption recovery with raw backup (`studysprint_pro_corrupt_backup`), and explicit write-error reporting (`QuotaExceededError` / unavailable storage).
- **F3 — Edit & Delete Records**: Full session editing (excluding the edited session's original duration from the daily 1,440-minute limit), confirmation-guarded deletion, and immediate live recalculation across all dashboard metrics, charts, weakest subject, and alerts.
- **F4 — Search & Filtering**: Filter history by subject, local `From`/`To` date range, and text search across subject names and notes, plus `Clear`. Filtering never alters global dashboard totals or alerts.
- **F5 — Dashboard & Weekly Goals**:
  - Rolling 7-day study time (`[today - 6 days, today]` in local calendar time) with animated numeric counters.
  - Configurable weekly goal in hours with smooth progress bar (handles `>100%` cleanly), target, completed, and remaining/surplus time.
  - Responsive custom SVG subject-wise horizontal bar chart with explicit `Last 7 Days` / `All Time` time-range labels.
  - Weakest-subject detection across all saved sessions with deterministic tie-breaking (lowest average confidence → lowest recent confidence → fewest total minutes → alphabetical) and clean 0-session / 1-subject states.
- **F6 — Dynamic Smart Alerts**:
  - 3-day subject inactivity warnings evaluated strictly on previously studied subjects using local calendar dates.
  - Live weekly goal remaining/achieved alert.
  - Low-confidence revision reminders when a subject's average confidence drops below `3.0/5`.

### Productivity & Companion Modules
- **Study To-Do List & Dashboard Today's Tasks**:
  - Full task CRUD (add, edit, complete/reopen, delete, confirmation-guarded `Clear completed`).
  - Optional subject assignment and optional due date, with status (`All`, `Pending`, `Completed`), subject, and text filters.
  - Separate pending and completed sections, live task completion percentage, and attractive empty states.
  - Compact **Today's Tasks** widget on the Dashboard with pending count, quick-add input, inline completion toggle, and direct navigation to the full To-Do workspace.
- **Mini Study Timer**:
  - Circular SVG countdown ring paired with a custom study cat illustration and ambient controls.
  - Presets (`15`, `25`, `45`, `60` minutes) plus custom target (`1–180` minutes), Start, Pause, Resume, and Reset.
  - Wall-clock `Date.now()` elapsed calculation with a single active interval, background-tab `visibilitychange` / `focus` resync, live `document.title` countdown, and `LocalStorage` recovery (`studysprint_pro_timer_v1`) across page navigation and browser refreshes.
  - Never auto-logs a study session without explicit user confirmation (handoff into F1 only when the user clicks to save/log).
- **Daily Study Streak & Analytics**: Consecutive local study days (preserving earned streaks when yesterday was the most recent study day), week-over-week comparison, average session length, and subject breakdown table with quick-log shortcuts.
- **Exam Countdowns**: Add, edit, and delete upcoming exam dates (`>= today`) with remaining days and a one-click `"Log Study"` shortcut.
- **Subject Catalogue Identity**: Stable `subjectId` foreign keys; renaming updates all historical sessions and charts without breaking data; archiving hides subjects from new sessions while preserving history.
- **Data Backup & Sample Isolation**: Export and validate-before-replace JSON import (sessions, subjects, exams, goals, and to-do tasks); isolated sample week (`isSample: true`) that never overwrites personal records.

## Tech Stack & LocalStorage Usage

- **Framework**: React 19 + TypeScript
- **Build Tool**: Vite 8
- **Styling**: Tailwind CSS v4 (`Outfit` display typography and `Plus Jakarta Sans` UI/body typography)
- **Icons**: `lucide-react`
- **Charts**: Custom responsive inline SVG horizontal bar chart & circular timer ring
- **Persistence**: Browser `window.localStorage`:
  - `studysprint_pro_v1`: Primary study workspace store (schema version `1` — sessions, weekly goal, subjects, exams, and to-do tasks).
  - `studysprint_pro_timer_v1`: Active/paused focus timer snapshot (`targetSeconds`, `remainingSeconds`, `status`, `endTimestamp`, `selectedSubjectId`) for cross-navigation and refresh recovery.
  - `studysprint_pro_corrupt_backup`: Automatic raw backup saved before resetting malformed store payloads.

## Running Locally & Testing

```bash
# Install dependencies
npm install

# Run all unit tests (node:test via tsx)
npx --yes tsx --test src/utils/*.test.ts

# Typecheck
npm run lint

# Start development server (port 3000)
npm run dev

# Build static production bundle (output in dist/)
npm run build
```

## Screenshots & Key Views

After starting the app at `http://localhost:3000`, the main workspace provides:
- **Dashboard**: Hero greeting & weekly goal progress card, rolling 7-day study time, weakest subject card, **Today's Tasks** quick widget, Subject Breakdown SVG bar chart, Smart Alerts, and upcoming exam countdowns.
- **Study To-Do List**: Quick task composer (title, subject, due date), completion progress bar, status/subject/search filters, and separate Pending and Completed task lists.
- **Focus Timer**: Circular countdown ring with cat study illustration, Start/Pause/Resume/Reset controls, collapsible `15 / 25 / 45 / 60m` presets & custom input, and optional session logging.
- **Study History & Analytics**: Full filterable session history (subject, date range, text search) with inline Edit/Delete confirmation, plus deep-dive analytics and subject breakdown summary.

## Known Limitations

- **Single-Browser Local Persistence**: Because the app uses `window.localStorage` with no backend or user accounts, data is stored per browser profile on a single device; use **Settings → Export JSON Backup** to transfer data across browsers or devices.
- **Browser Storage Quota**: Browser `LocalStorage` is typically capped around 5 MB per origin; StudySprint Pro catches `QuotaExceededError` and surfaces an error banner/toast if storage fills up.
- **Visual Completion Cue**: Focus Timer completion uses an in-app toast notification and browser tab title update rather than an external audio chime so it works reliably under browser autoplay policies.

## Disclosure of Tools, Libraries & Technologies Used

- **Libraries**: React, React DOM, TypeScript, Tailwind CSS, Vite, Lucide React (`lucide-react`), `tsx` (dev/test runner).
- **AI / App Builder Disclosure**: Built with the assistance of Google AI Studio Build for architecture, UI implementation, unit testing, and verification.
- **External Services / Secrets**: None. Zero backend APIs, zero AI runtime calls, and zero secrets or credentials are used or required.
