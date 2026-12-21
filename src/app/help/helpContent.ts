export interface ModuleGuide {
  id: 'physical' | 'mental' | 'knowledge' | 'finance' | 'discipline' | 'tasks';
  title: string;
  navLabel: string;
  purpose: string;
  features: string[];
  howToUse: Array<{ feature: string; instructions: string }>;
  steps: string[];
  example: string;
}

export interface WorkflowGuide {
  id: string;
  title: string;
  summary: string;
  steps: string[];
}

export interface FaqItem {
  id: string;
  question: string;
  answer: string;
}

export interface TroubleshootingItem {
  id: string;
  issue: string;
  causes: string[];
  solutions: string[];
  caution?: string;
}

export const GETTING_STARTED_CONTENT = {
  whatIsLifeOS:
    'LifeOS is a private, offline-first personal growth workspace. All your logs, tasks, notes, and settings are stored locally on your device rather than on a remote server.',
  designedToDo:
    'It brings together five core life pillars (Physical Health, Mental Health, Knowledge & Learning, Finance, and Discipline) alongside an independent Task Tracker, a Markdown Docs library, and cross-pillar Reports.',
  dashboardOverview:
    'The Dashboard (Home) summarizes your daily pillar rings, weekly performance chart, and quick-log actions so you can review your day at a glance and jump straight into logging.',
  navigationOverview:
    'On desktop and tablet, use the left sidebar to switch between Dashboard, the five pillars, Task Tracker, Docs, Reports, and Settings. On mobile, use the bottom navigation bar for primary views and tap More to open the All Modules sheet.',
  firstSteps: [
    'Open Settings to set your Profile Name, daily targets (calories, water, sleep, meditation, study), and default currency.',
    'Optionally enable a 4-digit PIN App Lock in Settings if you share your device.',
    'Visit each pillar or the Task Tracker to log your first workout, mood check-in, reading item, transaction, habit, or task.',
    'Export a JSON backup regularly from Settings -> Data Backup & Restore so you always have a portable copy of your records.',
  ],
};

export const MODULE_GUIDES: ModuleGuide[] = [
  {
    id: 'physical',
    title: 'Physical Health',
    navLabel: 'Physical Health (/health)',
    purpose:
      'Track daily movement, nutrition, hydration, sleep, and body measurements against your personal targets.',
    features: [
      'Workouts tab for logging exercise sessions and duration.',
      'Food tab for logging meals and calories.',
      'Water tab for logging daily water intake in ml.',
      'Sleep tab for logging sleep duration and quality.',
      'Progress tab for tracking body metrics over time.',
    ],
    howToUse: [
      {
        feature: 'Workouts, Food, Water & Sleep',
        instructions:
          'Open the matching tab, fill in the entry form (e.g., meal name and calories or water amount), and submit to save it to today’s log.',
      },
      {
        feature: 'Progress',
        instructions:
          'Record body metrics periodically to review trends alongside your daily targets configured in Settings.',
      },
    ],
    steps: [
      'Open Physical Health from the sidebar or bottom tab bar.',
      'Select a tab: Workouts, Food, Water, Sleep, or Progress.',
      'Enter your log details and save.',
      'Review your updated daily totals and delete any mistaken entry using the trash icon.',
    ],
    example:
      'Log a 30-minute run in Workouts, add 500 ml in Water, and record 7.5 hours in Sleep to update your Physical pillar score on the Dashboard.',
  },
  {
    id: 'mental',
    title: 'Mental Health',
    navLabel: 'Mental Health (/mind)',
    purpose:
      'Monitor emotional wellbeing, practice mindfulness, write private reflections, and track stress-relief activities.',
    features: [
      'Mood tab for rating mood and energy check-ins.',
      'Journal tab for writing dated personal reflections.',
      'Meditation tab for logging meditation sessions and minutes.',
      'Stress tab for recording stress triggers and relief activities.',
    ],
    howToUse: [
      {
        feature: 'Mood & Stress',
        instructions:
          'Select your current mood rating or log a stress-management activity with notes to spot patterns over time.',
      },
      {
        feature: 'Journal & Meditation',
        instructions:
          'Write freeform journal entries or record meditation minutes toward your daily meditation target in Settings.',
      },
    ],
    steps: [
      'Open Mental Health from the navigation menu.',
      'Choose Mood, Journal, Meditation, or Stress.',
      'Enter your check-in, reflection, or session duration and save.',
      'Review past entries below the form.',
    ],
    example:
      'Log 10 minutes of breathing in Meditation and write a short evening reflection in Journal before bed.',
  },
  {
    id: 'knowledge',
    title: 'Knowledge & Learning',
    navLabel: 'Knowledge & Learning (/learn)',
    purpose:
      'Organize learning goals, track courses and books, and log focused study sessions.',
    features: [
      'Goals tab for learning goals and skill tracking.',
      'Courses tab for tracking enrolled courses and completion progress.',
      'Reading tab for books/articles and reading status.',
      'Study tab for logging timed study sessions in minutes.',
    ],
    howToUse: [
      {
        feature: 'Goals & Courses',
        instructions:
          'Create a learning goal or course, update progress as you complete modules, and mark items completed when finished.',
      },
      {
        feature: 'Reading & Study',
        instructions:
          'Add books to your reading list and log daily study minutes toward your daily study target.',
      },
    ],
    steps: [
      'Open Knowledge & Learning.',
      'Pick Goals, Courses, Reading, or Study.',
      'Add a new item or log a study session.',
      'Update progress or mark items complete as you advance.',
    ],
    example:
      'Add "TypeScript Handbook" in Reading and log a 45-minute Study session to contribute to your Knowledge pillar score.',
  },
  {
    id: 'finance',
    title: 'Finance',
    navLabel: 'Finance (/money)',
    purpose:
      'Record income and expenses, set category budgets, track savings goals, and review spending summaries.',
    features: [
      'Transactions tab for logging income and expense entries.',
      'Budgets tab for setting monthly category spending limits.',
      'Savings tab for creating and funding savings goals.',
      'Reports tab for reviewing category breakdowns and cashflow summaries.',
    ],
    howToUse: [
      {
        feature: 'Transactions & Budgets',
        instructions:
          'Log each expense or income item with its category and amount (stored in your selected currency), then compare against Budgets.',
      },
      {
        feature: 'Savings & Reports',
        instructions:
          'Create savings targets, add contributions, and inspect the Reports tab to see where money goes.',
      },
    ],
    steps: [
      'Open Finance from the sidebar or bottom navigation.',
      'Use Transactions to record an income or expense entry.',
      'Check Budgets to see remaining room in each category.',
      'Track long-term targets in Savings and review totals in Reports.',
    ],
    example:
      'Log a grocery expense under Food in Transactions, then check Budgets to confirm you are still within your monthly Food limit.',
  },
  {
    id: 'discipline',
    title: 'Discipline',
    navLabel: 'Discipline (/discipline)',
    purpose:
      'Build daily consistency through pillar tasks, recurring habits, routines, goals, and weekly reviews.',
    features: [
      'Tasks tab for quick discipline tasks.',
      'Habits tab for daily habits with streak tracking.',
      'Routines tab for structured morning/evening or custom routines.',
      'Goals tab for personal milestones.',
      'Reviews tab for weekly reflection and review entries.',
    ],
    howToUse: [
      {
        feature: 'Habits & Routines',
        instructions:
          'Create daily habits and check them off each day to build streaks; group ordered steps inside Routines.',
      },
      {
        feature: 'Goals & Reviews',
        instructions:
          'Track milestone goals and complete a weekly review to reflect on wins and adjustments.',
      },
    ],
    steps: [
      'Open Discipline.',
      'Add habits you want to practice daily in the Habits tab.',
      'Check off completed habits each day to maintain streaks.',
      'Use Goals and Reviews to align weekly progress.',
    ],
    example:
      'Create a "No sugar after 8 PM" habit in Habits, check it off daily, and summarize your week in Reviews every Sunday.',
  },
  {
    id: 'tasks',
    title: 'Task Tracker',
    navLabel: 'Task Tracker (/tasks)',
    purpose:
      'Manage standalone, detailed tasks with subtasks, priorities, categories, tags, recurrence, and a recoverable Trash.',
    features: [
      'Overview tab with pending, in-progress, and completed task summaries.',
      'Tasks tab with status filters (All Statuses, To Do, In Progress, Completed).',
      'Subtasks with completion checks before finishing parent tasks.',
      'Optional recurrence (Daily, Weekly, Monthly, Custom) with interval and end date.',
      'Trash tab for restoring or permanently deleting removed tasks.',
      'Settings tab inside Task Tracker for managing task categories and tags.',
    ],
    howToUse: [
      {
        feature: 'Creating & Organizing Tasks',
        instructions:
          'Create a task with title, priority, due date, category, tags, subtasks, and optional recurrence.',
      },
      {
        feature: 'Trash & Categories',
        instructions:
          'Deleted tasks move to Trash where you can restore them or empty Trash permanently. Manage categories and tags in the Task Tracker Settings tab.',
      },
    ],
    steps: [
      'Open Task Tracker from the sidebar or More menu on mobile.',
      'Create a new task and optionally expand details for due date, recurrence, or subtasks.',
      'Update task status from To Do to In Progress or Completed.',
      'Use Trash to restore accidentally deleted tasks.',
    ],
    example:
      'Create a "Pay utility bill" task with a due date and Monthly recurrence; when marked Completed, the next month’s occurrence is automatically scheduled.',
  },
];

export const WORKFLOW_GUIDES: WorkflowGuide[] = [
  {
    id: 'daily-tasks',
    title: 'Creating and Managing Daily Tasks',
    summary: 'Add, prioritize, and complete tasks in the independent Task Tracker.',
    steps: [
      'Open Task Tracker from the navigation menu.',
      'Add a new task with a clear title, priority, and due date.',
      'Optionally add subtasks, a category, or tags.',
      'Move tasks to In Progress while working, and mark Completed when finished (subtasks must be completed first).',
    ],
  },
  {
    id: 'daily-progress',
    title: 'Tracking Daily Progress',
    summary: 'Log key metrics across pillars and review your Dashboard rings.',
    steps: [
      'Open the Dashboard (Home) to view your five pillar rings and weekly performance chart.',
      'Use Quick Log or open Physical Health, Mental Health, Knowledge, Finance, or Discipline to record entries.',
      'Return to the Dashboard or open Reports to view updated scores and habit heatmaps.',
    ],
  },
  {
    id: 'updating-goals',
    title: 'Updating Personal Goals',
    summary: 'Keep learning, savings, and discipline goals current.',
    steps: [
      'Open the relevant module: Discipline (Goals tab), Knowledge & Learning (Goals tab), or Finance (Savings tab).',
      'Locate the goal you want to update and edit its progress or target.',
      'Save your changes; your updated progress is stored locally immediately.',
    ],
  },
  {
    id: 'reviewing-activities',
    title: 'Reviewing Completed Activities',
    summary: 'Inspect historical logs, weekly reviews, and cross-pillar analytics.',
    steps: [
      'Open Reports from the sidebar or mobile More menu to inspect cross-pillar scores and habit heatmaps.',
      'In Task Tracker, switch to the Completed filter to review finished tasks.',
      'In Discipline -> Reviews, read or add weekly reflection summaries.',
    ],
  },
  {
    id: 'recurring-tasks',
    title: 'Managing Recurring Tasks',
    summary: 'Automate repeating tasks in Task Tracker.',
    steps: [
      'Create or edit a task in Task Tracker and set a Due Date.',
      'Expand the optional details section and choose Recurrence: Daily, Weekly, Monthly, or Custom.',
      'Set the Repeat every interval and an optional Repeat until end date, then save.',
      'When you mark that task Completed, Task Tracker automatically creates the next scheduled occurrence.',
    ],
  },
];

export const DATA_STORAGE_GUIDE = {
  howStored:
    'LifeOS stores your records, settings, and preferences locally in your browser using LocalStorage (under `lifeos:*` keys), plus IndexedDB for local file handles and Doc image attachments.',
  localFileSync:
    'In supported Chromium desktop browsers (File System Access API), Settings -> Local Storage File lets you connect a local JSON file on your computer so LifeOS reads from and writes to that file automatically. If browser permissions expire after a restart, click "Reconnect to file" in the top banner.',
  offlineSupport:
    'LifeOS is an offline-first Progressive Web App. Once loaded, its pages, scripts, and styles are cached by the service worker so you can open and use all modules without an internet connection.',
  offlineLimitations: [
    'Data lives on the specific device and browser profile you are using—there is no automatic cloud sync between devices.',
    'Clearing browser site data or uninstalling the browser without a backup will erase browser-stored records.',
    'Local JSON file sync via File System Access API is only available in browsers that support it (not all mobile browsers).',
  ],
  backupProcedures: [
    'Go to Settings -> Data Backup & Restore and click Export JSON Backup.',
    'Save the downloaded `.json` file in a safe location (such as cloud drive or external storage).',
    'To restore on the same or another device, use Import JSON Backup in Settings, review the preview counts, and choose whether to merge or replace.',
  ],
  avoidDataLoss: [
    'Export a JSON backup before clearing browser cache/site data or switching devices.',
    'Avoid using Reset All Data unless you intend to permanently erase every LifeOS record in this browser.',
    'In Task Tracker, use Trash to recover recently deleted tasks before emptying Trash.',
  ],
};

export const FAQ_ITEMS: FaqItem[] = [
  {
    id: 'faq-start',
    question: 'How do I get started?',
    answer:
      'Open Settings to set your profile name and daily targets, then head to the Dashboard or any pillar (Physical, Mental, Knowledge, Finance, Discipline) or Task Tracker to log your first entry.',
  },
  {
    id: 'faq-tasks',
    question: 'Where can I find my tasks?',
    answer:
      'LifeOS has an independent Task Tracker (/tasks) in the sidebar (and under More on mobile) for full task management with subtasks, tags, and recurrence, plus a quick Tasks tab inside Discipline.',
  },
  {
    id: 'faq-edit-delete',
    question: 'How do I edit or delete a task?',
    answer:
      'Open Task Tracker -> Tasks, select a task to edit its details or status, or click delete to move it to Trash. In Trash, you can either Restore it or delete it permanently.',
  },
  {
    id: 'faq-offline',
    question: 'What happens when I use LifeOS offline?',
    answer:
      'LifeOS continues working normally offline. The header (mobile) or sidebar footer (desktop) displays a red "Offline" dot, and all changes continue saving locally on your device.',
  },
  {
    id: 'faq-storage',
    question: 'Where is my application data stored?',
    answer:
      'Your data is stored locally in your browser (LocalStorage and IndexedDB). If you connected a Local Storage File in Settings on a supported desktop browser, a synced JSON copy is also saved to that file.',
  },
  {
    id: 'faq-backup',
    question: 'How do I back up my data?',
    answer:
      'Open Settings -> Data Backup & Restore and click Export JSON Backup to download a full `.json` snapshot of your LifeOS data.',
  },
];

export const TROUBLESHOOTING_ITEMS: TroubleshootingItem[] = [
  {
    id: 'ts-loading',
    issue: 'Application is not loading or appears stuck',
    causes: [
      'A partial network interruption occurred during a fresh load.',
      'A browser extension or strict privacy mode is blocking local storage.',
    ],
    solutions: [
      'Reload the page once while connected to the internet.',
      'Ensure site storage/cookies are enabled for LifeOS in your browser settings.',
    ],
  },
  {
    id: 'ts-updates',
    issue: 'New changes or updates are not appearing in the installed PWA',
    causes: [
      'The installed app was suspended in the background or waiting for an idle moment to reload.',
    ],
    solutions: [
      'If an "Update now" banner appears at the top of the page, tap Update now.',
      'Switch away and back to the app while online, or close and reopen the installed app.',
    ],
  },
  {
    id: 'ts-offline',
    issue: 'Offline mode is not opening when disconnected',
    causes: [
      'The app has not completed its initial service worker cache yet, or browser site data was cleared.',
    ],
    solutions: [
      'Open LifeOS once while online and wait a few seconds for assets to finish caching.',
      'Avoid clearing "Cached images and files" / site data if you rely on offline access.',
    ],
  },
  {
    id: 'ts-file-access',
    issue: 'Local Storage File shows "Reconnect to file"',
    causes: [
      'Browsers require a user click to re-grant file write permission after restarting or reopening tabs.',
    ],
    solutions: [
      'Click the "Reconnect to file" button in the amber banner or manage the connection in Settings.',
      'Until reconnected, your changes remain safely cached in browser storage.',
    ],
  },
  {
    id: 'ts-data-corrupt',
    issue: 'Data is not loading or Recovery Screen appears',
    causes: [
      'A storage entry was malformed or an interrupted import wrote invalid JSON.',
    ],
    solutions: [
      'Export a JSON backup first if possible, or use your most recent saved JSON backup via Import JSON Backup.',
    ],
    caution:
      'Only use "Reset All Data" in Settings as a last resort—it permanently deletes all LifeOS records and preferences stored in this browser.',
  },
];
