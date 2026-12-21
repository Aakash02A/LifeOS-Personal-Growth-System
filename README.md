# LifeOS

**Grow with Purpose.**

LifeOS is an offline-first personal life management application designed to help you organize, track, and improve different areas of your life in one place.

It brings five essential areas of personal development together: Physical Health, Mental Health, Knowledge & Learning, Financial Management, and Discipline & Consistency.

Alongside these five pillars, LifeOS includes a personal Docs Library for storing useful guides and reference materials, and an independent Task Tracker for managing everyday responsibilities.

LifeOS is designed for individual use. Your personal records stay on your device, without requiring an account, subscription, or cloud database.

**Access LifeOS:** [Open LifeOS](https://life-os-personal-growth-system.vercel.app/)

---

## Explore the Five Life Pillars

LifeOS organizes personal development into five equally important pillars.

### 1. Physical Health

Track your physical well-being and build healthier habits.

- Record workouts, exercises, sets, repetitions, and weights.
- Track personal bests.
- Log meals, calories, and nutritional macros.
- Monitor daily water consumption.
- Record sleep duration and quality.
- Track body weight and measurements.
- Review progress through charts and trends.

### 2. Mental Health

Understand your emotions and develop better mental well-being.

- Record daily moods using a 1–5 rating.
- View mood history through calendar heat maps.
- Maintain a searchable personal journal with tags.
- Use the meditation timer with customizable durations.
- Record completed meditation sessions.
- Follow stress management and coping checklists.
- Optionally enable a PIN screen lock.

### 3. Knowledge & Learning

Organize your learning activities and monitor personal growth.

- Set learning goals.
- Track skill development.
- Organize courses and lesson progress.
- Maintain a personal reading library.
- Track completed books.
- Record study sessions using a timer or manual logging.
- Review weekly study hours.

### 4. Financial Management

Understand your spending habits and manage personal finances.

- Record income and expenses.
- Create customizable transaction categories.
- Set monthly budgets for different categories.
- Monitor budget usage with visual indicators.
- Create savings goals.
- Record savings contributions.
- Review monthly financial summaries.
- Export financial records as CSV.

### 5. Discipline & Consistency

Build consistency through daily actions and structured routines.

- Create and organize daily tasks.
- Set task priorities.
- Carry overdue tasks forward.
- Create and track habits.
- Monitor daily, weekday, and weekly habit streaks.
- Build morning and evening routines.
- Set milestone-based personal goals.
- Complete weekly self-reviews.

---

## Additional Features

### Dashboard

The Dashboard brings your daily activities into one place.

- Personalized daily greeting.
- Today's tasks and habits.
- Quick logging for water, mood, expenses, and meditation.
- Five-pillar progress rings.
- Seven-day performance chart.
- Upcoming goals.
- Backup reminders.

### Docs Library

<text> </text>

A personal reference library for saving information you want to revisit.

Docs is separate from the five life pillars. It is designed for long-term knowledge storage rather than daily progress tracking.

**Available features:**

- 15 default life categories.
- Create custom categories and rename existing categories.
- Write documents using Markdown.
- Switch between Edit and Preview modes.
- Use an optional starter template.
- Upload images or paste screenshots.
- Search document titles and content.
- Mark important documents as favourites.
- Quickly access your five most recently updated documents.
- Enlarge images when viewing them.

Images are stored locally on your device.

### Independent Task Tracker

Manage everyday responsibilities separately from the Discipline pillar.

- Create, edit, and delete tasks.
- Organize tasks by status.
- Track today's, upcoming, overdue, and completed tasks.
- Set priorities.
- Organize tasks using categories and tags.
- Filter and manage your task list.

The Task Tracker does not contribute to your five-pillar scores.

### Analytics & Reports

Understand your progress through meaningful summaries.

- Weekly and monthly reports.
- Pillar performance averages.
- Twelve-week habit consistency heat maps.
- Performance trends.
- Transparent explanations of score calculations.
- Print or save reports as PDF.
- Prefill weekly reviews using recorded metrics.

---

## Getting Started

LifeOS is available as a deployed web application.

1. Open [LifeOS](https://life-os-personal-growth-system.vercel.app/).
2. Complete the three-step Welcome Setup.
3. Enter your name and select your preferred theme.
4. Configure your week start day, currency, and daily targets.
5. Explore the Dashboard and begin using the five pillars.

You can replay the Welcome Setup later from Settings.

No account registration or login is required.

---

## Install LifeOS on Your Devices

LifeOS supports installation as a Progressive Web App (PWA).

Once installed, you can access it from your device like a regular application.

### Windows and macOS

1. Open LifeOS using Chrome or Edge.
2. Look for the Install option in the application sidebar, mobile-style header where applicable, or browser address bar.
3. Select Install.
4. Confirm the installation.
5. Launch LifeOS from your desktop or application launcher.

### Android

1. Open LifeOS using Chrome.
2. Use the Install option or browser menu.
3. Select Install App or Add to Home Screen, depending on the browser.
4. Launch LifeOS from your home screen.

### iPhone and iPad

1. Open LifeOS in Safari.
2. Tap the Share button.
3. Select Add to Home Screen.
4. Confirm the installation.
5. Open LifeOS from your home screen.

Apple requires the manual Add to Home Screen process.

---

## Offline Functionality

LifeOS is designed to work without a continuous internet connection.

After successfully loading the application and allowing its resources to be cached:

- Access cached application pages.
- Record daily activities.
- Manage tasks and habits.
- Update personal records.
- View locally available charts and reports.
- Access locally stored Docs and images.

**Important:** The initial visit and application updates require an internet connection. Offline access depends on successful service-worker caching. Some browser-specific installation and update behavior may differ.

---

## Data Storage & Privacy

Your personal information belongs to you.

LifeOS follows a local-first storage approach.

- No mandatory account or registration.
- No backend server or cloud database.
- No automatic cloud synchronization.
- Personal records remain in your browser's local storage.
- Docs images are stored in your browser's local database.
- Different browsers and devices maintain separate data.

### Important data safety information

Your data is associated with the browser and application address where it was created.

For example:
- Your desktop browser has its own records.
- Your mobile browser has separate records.
- Switching browsers creates a separate storage environment.
- Clearing browser site data can permanently erase your records.

**Always maintain a backup of your personal data.**

The optional PIN screen lock is an interface-level protection feature, not encryption. Data stored in the browser is not encrypted by this feature.

---

## Backup & Restore

LifeOS includes portable JSON backup and restore functionality to help protect your personal records.

### Export your data

1. Open Settings.
2. Navigate to Backup & Restore.
3. Select Export All Data.
4. Save the generated backup file.

The backup includes supported records from all five pillars, Docs documents, categories, and attached Docs images.

The exported file uses a dated filename:

`lifeos-backup-YYYY-MM-DD.json`

### Restore your data

1. Open Settings.
2. Navigate to Backup & Restore.
3. Select Import Backup File.
4. Choose your previously exported backup.
5. Review the collection preview.
6. Select your preferred restoration method.

**Merge with Existing**

Combines existing and imported records. Matching IDs are resolved using the newest `updatedAt` timestamp.

**Replace All Data**

Replaces the existing local records with the imported backup.

### Transfer data between devices

To move your LifeOS data from one device to another:

1. Export a backup from your original device.
2. Transfer the backup file securely.
3. Open LifeOS on the new device.
4. Import the backup file.

This allows you to transfer your personal records without cloud synchronization.

---

## Limitations You Should Know

- LifeOS is designed for a single user and does not support multiple personal accounts.
- Automatic synchronization between devices is not available.
- Browser storage is subject to browser-specific storage limits and clearing policies.
- iOS Safari may remove website storage under certain conditions.
- Offline functionality requires the application to have been cached previously.
- The optional PIN screen lock does not encrypt stored records.
- Selecting an arbitrary storage location for application data is not currently supported across all browsers and devices.
- The desktop storage-file selection capability, if introduced, will be limited to compatible Chromium-based browsers.

---

## Future Improvements

LifeOS will continue to evolve with a focus on usability, reliability, and personal data safety.

Potential improvements include:

- Further accessibility and usability enhancements.
- Optional encrypted journal with passphrase protection.
- Additional storage management capabilities.

---

## Versioning

LifeOS follows Semantic Versioning:

`MAJOR.MINOR.PATCH`

| Version component | Purpose |
|---|---|
| MAJOR | Significant changes or breaking changes |
| MINOR | New features and functionality |
| PATCH | Bug fixes and minor improvements |

Application updates may introduce new features, improvements, and fixes while preserving existing personal records.

---

## License

LifeOS is open-source software distributed under the MIT License.

See the [LICENSE](LICENSE) file for details.

---

**LifeOS — Five Pillars. One System. Grow with Purpose.**