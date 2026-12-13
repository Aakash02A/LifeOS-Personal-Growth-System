import type { StorageKey } from '../types/storage';

export const STORAGE_PREFIX = 'lifeos:' as const;

export const CURRENT_SCHEMA_VERSION = 11;

export const STORAGE_QUOTA_BYTES = 5 * 1024 * 1024; // 5 MB approximate localStorage budget

export const STORAGE_KEYS = {
  META: 'lifeos:meta',
  SETTINGS: 'lifeos:settings',

  // Physical Health
  WORKOUTS: 'lifeos:workouts',
  MEALS: 'lifeos:meals',
  WATER_LOGS: 'lifeos:waterLogs',
  SLEEP_LOGS: 'lifeos:sleepLogs',
  BODY_METRICS: 'lifeos:bodyMetrics',

  // Mental Health
  MOOD_LOGS: 'lifeos:moodLogs',
  JOURNAL_ENTRIES: 'lifeos:journalEntries',
  MEDITATIONS: 'lifeos:meditations',
  STRESS_ACTIVITIES: 'lifeos:stressActivities',

  // Knowledge & Learning
  LEARNING_GOALS: 'lifeos:learningGoals',
  SKILLS: 'lifeos:skills',
  COURSES: 'lifeos:courses',
  READING_ITEMS: 'lifeos:readingItems',
  STUDY_SESSIONS: 'lifeos:studySessions',

  // Financial Management
  TRANSACTIONS: 'lifeos:transactions',
  BUDGETS: 'lifeos:budgets',
  SAVINGS_GOALS: 'lifeos:savingsGoals',

  // Discipline & Consistency
  TASKS: 'lifeos:tasks',
  HABITS: 'lifeos:habits',
  HABIT_LOGS: 'lifeos:habitLogs',
  ROUTINES: 'lifeos:routines',
  GOALS: 'lifeos:goals',
  WEEKLY_REVIEWS: 'lifeos:weeklyReviews',

  // Docs (Personal Library)
  DOC_CATEGORIES: 'lifeos:docCategories',
  DOCS: 'lifeos:docs',

  // Independent Task Tracker
  TRACKER_TASKS: 'lifeos:trackerTasks',
  TRACKER_CATEGORIES: 'lifeos:trackerCategories',
  TRACKER_TAGS: 'lifeos:trackerTags',
} as const satisfies Record<string, StorageKey>;

export type KnownStorageKey = (typeof STORAGE_KEYS)[keyof typeof STORAGE_KEYS];

export const KEY_LABELS: Record<KnownStorageKey, string> = {
  [STORAGE_KEYS.META]: 'Metadata & Schema',
  [STORAGE_KEYS.SETTINGS]: 'App Settings',
  [STORAGE_KEYS.WORKOUTS]: 'Workouts',
  [STORAGE_KEYS.MEALS]: 'Meals & Nutrition',
  [STORAGE_KEYS.WATER_LOGS]: 'Water Intake',
  [STORAGE_KEYS.SLEEP_LOGS]: 'Sleep Logs',
  [STORAGE_KEYS.BODY_METRICS]: 'Body Progress',
  [STORAGE_KEYS.MOOD_LOGS]: 'Mood Logs',
  [STORAGE_KEYS.JOURNAL_ENTRIES]: 'Journal Entries',
  [STORAGE_KEYS.MEDITATIONS]: 'Meditations',
  [STORAGE_KEYS.STRESS_ACTIVITIES]: 'Stress Activities',
  [STORAGE_KEYS.LEARNING_GOALS]: 'Learning Goals',
  [STORAGE_KEYS.SKILLS]: 'Skills',
  [STORAGE_KEYS.COURSES]: 'Courses',
  [STORAGE_KEYS.READING_ITEMS]: 'Reading List',
  [STORAGE_KEYS.STUDY_SESSIONS]: 'Study Sessions',
  [STORAGE_KEYS.TRANSACTIONS]: 'Transactions',
  [STORAGE_KEYS.BUDGETS]: 'Budgets',
  [STORAGE_KEYS.SAVINGS_GOALS]: 'Savings Goals',
  [STORAGE_KEYS.TASKS]: 'Tasks',
  [STORAGE_KEYS.HABITS]: 'Habits',
  [STORAGE_KEYS.HABIT_LOGS]: 'Habit Check-ins',
  [STORAGE_KEYS.ROUTINES]: 'Routines',
  [STORAGE_KEYS.GOALS]: 'Goals',
  [STORAGE_KEYS.WEEKLY_REVIEWS]: 'Weekly Reviews',
  [STORAGE_KEYS.DOC_CATEGORIES]: 'Doc Categories',
  [STORAGE_KEYS.DOCS]: 'Docs',
  [STORAGE_KEYS.TRACKER_TASKS]: 'Task Tracker Tasks',
  [STORAGE_KEYS.TRACKER_CATEGORIES]: 'Task Tracker Categories',
  [STORAGE_KEYS.TRACKER_TAGS]: 'Task Tracker Tags',
};

export function getKeyLabel(key: string): string {
  if (key in KEY_LABELS) {
    return KEY_LABELS[key as KnownStorageKey];
  }
  return key.replace(/^lifeos:/, '');
}
