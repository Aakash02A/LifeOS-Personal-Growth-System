# LifeOS Local Edition
 
**LifeOS Local Edition** is an offline-first, single-user personal life management Progressive Web App (PWA) built with React, TypeScript, Tailwind CSS, Recharts, date-fns, and Zod. All text records live in your browser's `localStorage` and Docs images live in the browser's IndexedDB. There is no backend, no database server, no account login, and no network transmission of your data.
 
---
 
## Key Features
 
- **Five Life Pillars plus Docs**
  1. **Physical Health (`/health`)**: Workouts with exercise sets/reps/weight and personal best tracking, meal calories & macros, quick-add water ring, sleep quality & 7-day chart, and body weight/measurement trends.
  2. **Mental Health (`/mind`)**: Daily mood (1–5) with calendar heat map and 30-day trend, searchable tagged journal, meditation timer (5/10/15/20 min presets + manual log), stress coping checklist, and optional PIN screen lock.
  3. **Knowledge & Learning (`/learn`)**: Learning goals, 1–5 skill trackers, courses with lesson progress, reading library with books finished this year, and a live/manual study timer with weekly hours chart.
  4. **Financial Management (`/money`)**: Integer-cent income & expense ledger, customizable categories, monthly category budgets (amber at 80%, red at 100%), savings goals with contribution history, monthly reports, and CSV export.
  5. **Discipline & Consistency (`/discipline`)**: Tasks with priority & overdue carry-over, habits with daily/weekday/weekly-target streak tracking, resetting morning & evening routines, milestone-driven goals, and weekly reviews.
- **Docs Library (`/docs`)**: A personal library for long-term guides, routines, checklists, and reference notes across 15 life categories (Physical Appearance, Posture & Body Language, Communication, Behaviour, Personality, Mental Strength, Intellectual Growth, Physical Fitness, Nutrition & Sleep, Financial Management, Digital Discipline, Lifestyle & Environment, Career & Skills, Relationships & Social Life, and Values & Character). Docs is a reference space, not a tracking pillar, so it has no score.
  - Rename any category or add your own custom categories (default categories cannot be deleted).
  - Write in Markdown with an Edit / Preview toggle, and use the optional starter template (Why it matters, What to do, Daily practice, Mistakes to avoid, Notes).
  - Insert images by upload or by pasting a screenshot (PNG, JPEG, WebP, or GIF up to 10 MB). Images are resized and stored locally on your device, and clicking any image enlarges it.
  - Search titles and content, star favourites, and jump back into your 5 most recently updated documents.
- **Dashboard (`/`)**: Daily greeting, today's tasks & habits, quick-log modals (Water, Mood, Expense, Meditation), live 0–100 five-pillar rings, 7-day performance chart, upcoming goals, and 14-day backup reminder.
- **Analytics & Reports (`/reports`)**: Weekly & monthly reports, 12-week per-habit consistency heat maps, transparent `"How is this calculated?"` formula panel, print-to-PDF styling, and one-click prefill into Discipline Weekly Reviews.
- **Offline PWA & Local Storage Safety**: Schema-versioned (`lifeos:*`) storage with Zod validation on every read/write, schema migrations, corruption recovery screen, storage usage meter (5 MB budget for text data), and portable JSON backup export/import.
 
---
 
## Tech Stack
 
| Layer | Technology |
|---|---|
| UI | React + TypeScript |
| Build tool | Vite |
| Styling | Tailwind CSS |
| Routing | React Router |
| Charts | Recharts |
| Dates | date-fns |
| Validation | Zod |
| Text storage | Browser `localStorage` behind a storage layer |
| Image storage | Browser IndexedDB (Docs images) |
| Offline | Service worker + web app manifest (PWA) |
| Testing | Vitest |
 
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
 
### Project Structure
```text
lifeos/
  src/
    app/            routing, providers, layout, PWA install hook
    components/     shared UI (buttons, cards, modals, rings, chart wrappers)
    modules/
      health/       Physical Health
      mind/         Mental Health
      learn/        Knowledge & Learning
      money/        Financial Management
      discipline/   Tasks, habits, routines, goals, reviews
      docs/         Docs library
    dashboard/      dashboard page and pillar score logic
    storage/        storage client, schemas, migrations, backup, asset store
    utils/          dates, ids, money, formatting
    types/          shared TypeScript types
  public/           icons and static files
  README.md
  CONTRIBUTING.md
  LICENSE
```
Only the storage layer (`src/storage`) touches `localStorage` and IndexedDB. Pages call hooks, hooks call services, and services call storage.
 
---
 
## Installing as an Offline PWA
 
1. Build and serve the app (`npm run build && npm run preview` or open the deployed URL) **in its own browser tab**. The install option does not appear inside an embedded preview frame.
2. On **Chrome / Edge / Desktop / Android**, click **Install Offline App** in the sidebar (or the **Install** button in the mobile header, the **Offline App Installation** card in **Settings**, or the browser address bar). The browser asks you to confirm.
3. On **iOS Safari**, tap **Install on iOS** (or the Safari **Share** button) and choose **Add to Home Screen**. Apple does not allow a one-click install button.
4. Once installed or cached by the service worker, all routes, charts, and local logging work completely offline.
 
The install option only appears when the app is served over **HTTPS** (or `localhost`) with a valid web app manifest and service worker.
 
---
 
## Deployment
 
LifeOS builds to static files, so any static host works. Run `npm run build` and publish the `dist/` folder.
 
### Docker

With Docker Engine and the Docker Compose plugin installed, run from the repository root:

```bash
docker compose -f deployment/compose.yaml up --build -d
```

Open [http://localhost:8080](http://localhost:8080). The container serves the production build through unprivileged nginx and binds to localhost only. To stop it:

```bash
docker compose -f deployment/compose.yaml down
```

LifeOS stores data in the browser, not in the container, so no database or persistent Docker volume is needed. Browser data is separate for each origin; data at `http://localhost:8080` is separate from data at another URL.

| Host | Notes |
|---|---|
| **Netlify** | Drag and drop `dist/`, or connect the repo with build command `npm run build` and publish directory `dist`. |
| **Vercel** | Import the repo. Vercel detects Vite automatically. |
| **GitHub Pages** | Set `base` in `vite.config.ts` to `"/your-repo-name/"` and use the same path for `start_url` and `scope` in the manifest. |
 
If the install option does not appear after deploying, open the site in Chrome, press F12, go to **Application → Manifest**, and read the **Installability** section.
 
---
 
## Using LifeOS on Mobile
 
The layout is responsive, with a bottom tab bar on mobile. Deploy the app, open the HTTPS address on your phone, and install it to the Home Screen.
 
- **Data is stored per device and per browser.** Your phone and computer have separate data. Export a backup on one and import it on the other to move data between them.
- **iPhone and iPad:** Safari can clear storage for websites you have not opened for about a week. Install the app to your Home Screen and export backups regularly.
- Choosing a storage file on disk is a desktop Chromium feature and is not available on phones.
 
---
 
## Backup, Restore & Data Safety
 
Because LifeOS stores all records locally in your browser (`lifeos:*` keys in `localStorage`, plus IndexedDB for Docs images):
- **Clearing browser site data or switching browsers/devices will erase local records unless you export a backup.**
- **The installed app and the website at the same address share data on a device, but a different address (for example `localhost` versus your deployed site) has separate data.**
- **Exporting a Backup**: Open **Settings → Backup & Restore → Export All Data**. This downloads `lifeos-backup-YYYY-MM-DD.json` and resets the 14-day backup reminder. The backup includes all pillar data, Docs documents and categories, and attached Docs images.
- **Restoring / Transferring**: Open **Settings → Backup & Restore → Import Backup File**, inspect the collection preview table, and choose:
  - **Merge with Existing** (keeps both local and backup records, resolving matching IDs by newest `updatedAt` timestamp), or
  - **Replace All Data** (replaces all local records with the backup file).
- **Screen Lock Disclaimer**: The optional PIN lock in Settings gates the UI on startup and hides journal entries until unlocked, stored as a salted hash. It is a **screen lock only, not encryption**—raw data in browser storage remains readable on the device.
 
---
 
## Short User Guide
 
1. **First Run**: Complete the 3-step Welcome Setup (name, light/dark theme, week start day, currency, and daily targets). You can replay it anytime from **Settings**.
2. **Daily Workflow**: Start on the **Dashboard** to check off today's tasks and habits, and use the **Quick Log** buttons for water, mood, expenses, or meditation.
3. **Keep Your Guides**: Open **Docs** to save posture guides, routines, checklists, and notes you want to read again. Pick a category, click **New Document**, and use **Use starter template** if you want a ready structure.
4. **Explore with Sample Data**: Visit **Settings → Sample Data (1-Year Testing)** and click **Load Sample Data** to generate 365 days of realistic logs across every pillar. Click **Clear Sample Data** anytime to remove generated sample records without deleting records you added yourself.
5. **Weekly Reviews & PDF Reports**: Open **Reports** at the end of the week to inspect pillar averages, habit heat maps, and trends. Click **Print / Save PDF** to export a clean report, or click **Prefill Weekly Review** to carry your weekly metrics directly into **Discipline → Reviews**.
6. **Back Up Regularly**: Export a backup often, and always before clearing browser data or changing devices.
 
---
 
## Roadmap
 
- [x] Five pillars with dashboard, analytics, and reports
- [x] Docs library with local image storage
- [x] JSON backup and restore
- [ ] Install button verified on a deployed HTTPS address
- [ ] Optional storage file location on desktop Chromium browsers (File System Access API)
- [ ] Final polish pass: accessibility, empty states, onboarding
- [ ] Optional encrypted journal with a passphrase
 
---
 
## Contributing
 
Ideas and contributions are welcome. Open an issue with the **Feature idea** form first, and read `CONTRIBUTING.md` before sending a pull request.
 
Core rules: no backend or tracking, all data access goes through `src/storage`, validate with Zod, and keep logic in tested services. Never commit personal backup files.
 
---
 
## License
 
MIT. See the `LICENSE` file.
 