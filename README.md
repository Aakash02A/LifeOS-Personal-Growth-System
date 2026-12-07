# LifeOS Local Edition

**LifeOS Local Edition** is an offline-first, single-user personal life management Progressive Web App (PWA) built with React, TypeScript, Tailwind CSS, Recharts, date-fns, and Zod. All records live strictly inside your browser's `localStorage`—there is no backend, no database server, no account login, and no network transmission of your data.

---

## Key Features

- **Five Life Pillars**
  1. **Physical Health (`/health`)**: Workouts with exercise sets/reps/weight and personal best tracking, meal calories & macros, quick-add water ring, sleep quality & 7-day chart, and body weight/measurement trends.
  2. **Mental Health (`/mind`)**: Daily mood (1–5) with calendar heat map and 30-day trend, searchable tagged journal, meditation timer (5/10/15/20 min presets + manual log), stress coping checklist, and optional PIN screen lock.
  3. **Knowledge & Learning (`/learn`)**: Learning goals, 1–5 skill trackers, courses with lesson progress, reading library with books finished this year, and a live/manual study timer with weekly hours chart.
  4. **Financial Management (`/money`)**: Integer-cent income & expense ledger, customizable categories, monthly category budgets (amber at 80%, red at 100%), savings goals with contribution history, monthly reports, and CSV export.
  5. **Discipline & Consistency (`/discipline`)**: Tasks with priority & overdue carry-over, habits with daily/weekday/weekly-target streak tracking, resetting morning & evening routines, milestone-driven goals, and weekly reviews.
- **Dashboard (`/`)**: Daily greeting, today's tasks & habits, quick-log modals (Water, Mood, Expense, Meditation), live 0–100 five-pillar rings, 7-day performance chart, upcoming goals, and 14-day backup reminder.
- **Analytics & Reports (`/reports`)**: Weekly & monthly reports, 12-week per-habit consistency heat maps, transparent `"How is this calculated?"` formula panel, print-to-PDF styling, and one-click prefill into Discipline Weekly Reviews.
- **Offline PWA & Local Storage Safety**: Schema-versioned (`lifeos:*`) storage with Zod validation on every read/write, schema migrations, corruption recovery screen, storage usage meter (5 MB budget), and portable JSON backup export/import.

---

## Setup & Development

### Prerequisites
- Node.js 20+ and npm

### Commands
```bash
# Install dependencies
npm install

# Start the development server on http://localhost:3000
npm run dev

# Run the unit test suite (Vitest)
npm test

# Type-check with TypeScript
npm run lint

# Build production bundle (includes PWA manifest & service worker)
npm run build

# Preview the production build locally
npm run preview
```

## Docker Deployment

Docker deployment files are grouped in `deployment/`. From the repository root, build and start the app with:

```bash
docker compose -f deployment/compose.yaml up --build -d
```

Open [http://localhost:8080](http://localhost:8080). To stop it, run:

```bash
docker compose -f deployment/compose.yaml down
```

The Dockerfile-specific ignore file in `deployment/` excludes local environment files, credentials, and build artifacts from the image build context.

---

## Installing as an Offline PWA

1. Build and serve the app (`npm run build && npm run preview` or open the deployed URL).
2. On **Chrome / Edge / Desktop / Android**, click **Install Offline App** in the sidebar (or the **Install** button in the mobile header / browser address bar).
3. On **iOS Safari**, tap **Install on iOS** (or the Safari **Share** button) and choose **Add to Home Screen**.
4. Once installed or cached by the service worker, all routes, charts, and local logging work completely offline.

---

## Backup, Restore & Data Safety

Because LifeOS stores all records locally in browser `localStorage` under `lifeos:*` keys:
- **Clearing browser site data or switching browsers/devices will erase local records unless you export a backup.**
- **Exporting a Backup**: Open **Settings → Backup & Restore → Export All Data**. This downloads `lifeos-backup-YYYY-MM-DD.json` and resets the 14-day backup reminder.
- **Restoring / Transferring**: Open **Settings → Backup & Restore → Import Backup File**, inspect the collection preview table, and choose:
  - **Merge with Existing** (keeps both local and backup records, resolving matching IDs by newest `updatedAt` timestamp), or
  - **Replace All Data** (replaces all local records with the backup file).
- **Screen Lock Disclaimer**: The optional PIN lock in Settings gates the UI on startup and hides journal entries until unlocked, stored as a salted hash. It is a **screen lock only, not encryption**—raw JSON in browser `localStorage` remains readable on the device.

---

## Short User Guide

1. **First Run**: Complete the 3-step Welcome Setup (name, light/dark theme, week start day, currency, and daily targets). You can replay it anytime from **Settings**.
2. **Daily Workflow**: Start on the **Dashboard** to check off today's tasks and habits, and use the **Quick Log** buttons for water, mood, expenses, or meditation.
3. **Explore with Sample Data**: Visit **Settings → Sample Data (1-Year Testing)** and click **Load Sample Data** to generate 365 days of realistic logs across every pillar. Click **Clear Sample Data** anytime to remove generated sample records without deleting records you added yourself.
4. **Weekly Reviews & PDF Reports**: Open **Reports** at the end of the week to inspect pillar averages, habit heat maps, and trends. Click **Print / Save PDF** to export a clean report, or click **Prefill Weekly Review** to carry your weekly metrics directly into **Discipline → Reviews**.
