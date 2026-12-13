import { z } from 'zod';
import {
  goalsArraySchema,
  habitLogsArraySchema,
  habitsArraySchema,
  routinesArraySchema,
  tasksArraySchema,
  weeklyReviewsArraySchema,
} from '../modules/discipline/schemas';
import { docCategoriesArraySchema, docsArraySchema } from '../modules/docs/schemas';
import {
  bodyMetricsArraySchema,
  mealsArraySchema,
  sleepLogsArraySchema,
  waterLogsArraySchema,
  workoutsArraySchema,
} from '../modules/health/schemas';
import {
  coursesArraySchema,
  learningGoalsArraySchema,
  readingItemsArraySchema,
  skillsArraySchema,
  studySessionsArraySchema,
} from '../modules/learn/schemas';
import {
  journalEntriesArraySchema,
  meditationsArraySchema,
  moodLogsArraySchema,
  stressActivitiesArraySchema,
} from '../modules/mind/schemas';
import {
  budgetsArraySchema,
  savingsGoalsArraySchema,
  transactionsArraySchema,
} from '../modules/money/schemas';
import {
  trackerCategoriesArraySchema,
  trackerTagsArraySchema,
  trackerTasksArraySchema,
} from '../modules/tasks/schemas';
import type { UserSettings } from '../types/settings';
import type { StorageKey, StorageMeta } from '../types/storage';
import { getIsoTimestamp } from '../utils/date';
import { DEFAULT_FINANCE_CATEGORIES, SUPPORTED_CURRENCIES } from '../utils/format';
import { generateId } from '../utils/id';
import { baseRecordSchema, isoStringSchema, uuidSchema } from './baseSchemas';
import { CURRENT_SCHEMA_VERSION, STORAGE_KEYS } from './keys';

export { baseRecordSchema, isoStringSchema, uuidSchema };

export const collectionRecordSchema = z.looseObject({
  id: uuidSchema,
  createdAt: isoStringSchema,
  updatedAt: isoStringSchema,
});

export const collectionArraySchema = z.array(collectionRecordSchema);

export const metaSchema = z.object({
  schemaVersion: z.number().int().min(1),
  updatedAt: isoStringSchema,
  lastExportAt: isoStringSchema.nullable().optional(),
});

export const settingsSchema = baseRecordSchema.extend({
  profileName: z.string().trim().min(1, 'Profile name is required').max(80),
  theme: z.enum(['light', 'dark']),
  weekStartDay: z.enum(['monday', 'sunday']),
  dailyCalorieTarget: z.number().int().min(500).max(10000).default(2200),
  dailyWaterTargetMl: z.number().int().min(250).max(10000).default(2500),
  dailySleepTargetHours: z.number().min(3).max(16).default(8),
  dailyMeditationTargetMinutes: z.number().int().min(1).max(180).default(5),
  dailyStudyTargetMinutes: z.number().int().min(5).max(720).default(30),
  defaultCurrency: z.enum(SUPPORTED_CURRENCIES).default('USD'),
  financeCategories: z
    .array(z.string().trim().min(1).max(60))
    .min(1)
    .max(40)
    .default([...DEFAULT_FINANCE_CATEGORIES]),
  appLockPinHash: z.string().min(32).max(128).nullable().default(null),
  appLockPinSalt: z.string().min(8).max(128).nullable().default(null),
  onboardingCompleted: z.boolean().default(false),
  hasSeenWelcome: z.boolean().default(false),
});

export const exportedAssetSchema = z.object({
  id: uuidSchema,
  docId: uuidSchema,
  mimeType: z.string().min(1).max(100),
  width: z.number().int().min(0).max(20000),
  height: z.number().int().min(0).max(20000),
  sizeBytes: z.number().int().min(0).max(20 * 1024 * 1024),
  createdAt: isoStringSchema,
  dataBase64: z.string().min(1),
});

export const backupPayloadSchema = z.object({
  app: z.literal('LifeOS Local Edition'),
  schemaVersion: z.number().int().min(1),
  exportedAt: isoStringSchema,
  data: z.record(z.string(), z.unknown()),
  assets: z.array(exportedAssetSchema).optional(),
});

export function createDefaultMeta(): StorageMeta {
  return {
    schemaVersion: CURRENT_SCHEMA_VERSION,
    updatedAt: getIsoTimestamp(),
    lastExportAt: null,
  };
}

export function createDefaultSettings(): UserSettings {
  const now = getIsoTimestamp();
  return {
    id: generateId(),
    profileName: 'Personal',
    theme: 'light',
    weekStartDay: 'monday',
    dailyCalorieTarget: 2200,
    dailyWaterTargetMl: 2500,
    dailySleepTargetHours: 8,
    dailyMeditationTargetMinutes: 5,
    dailyStudyTargetMinutes: 30,
    defaultCurrency: 'USD',
    financeCategories: [...DEFAULT_FINANCE_CATEGORIES],
    appLockPinHash: null,
    appLockPinSalt: null,
    onboardingCompleted: false,
    hasSeenWelcome: false,
    createdAt: now,
    updatedAt: now,
  };
}

interface KeySchemaDescriptor {
  kind: 'meta' | 'settings' | 'collection';
  schema: z.ZodType<unknown>;
  fallback: () => unknown;
}

const COLLECTION_SCHEMA_MAP: Partial<Record<StorageKey, z.ZodType<unknown>>> = {
  [STORAGE_KEYS.WORKOUTS]: workoutsArraySchema,
  [STORAGE_KEYS.MEALS]: mealsArraySchema,
  [STORAGE_KEYS.WATER_LOGS]: waterLogsArraySchema,
  [STORAGE_KEYS.SLEEP_LOGS]: sleepLogsArraySchema,
  [STORAGE_KEYS.BODY_METRICS]: bodyMetricsArraySchema,
  [STORAGE_KEYS.MOOD_LOGS]: moodLogsArraySchema,
  [STORAGE_KEYS.JOURNAL_ENTRIES]: journalEntriesArraySchema,
  [STORAGE_KEYS.MEDITATIONS]: meditationsArraySchema,
  [STORAGE_KEYS.STRESS_ACTIVITIES]: stressActivitiesArraySchema,
  [STORAGE_KEYS.LEARNING_GOALS]: learningGoalsArraySchema,
  [STORAGE_KEYS.SKILLS]: skillsArraySchema,
  [STORAGE_KEYS.COURSES]: coursesArraySchema,
  [STORAGE_KEYS.READING_ITEMS]: readingItemsArraySchema,
  [STORAGE_KEYS.STUDY_SESSIONS]: studySessionsArraySchema,
  [STORAGE_KEYS.TRANSACTIONS]: transactionsArraySchema,
  [STORAGE_KEYS.BUDGETS]: budgetsArraySchema,
  [STORAGE_KEYS.SAVINGS_GOALS]: savingsGoalsArraySchema,
  [STORAGE_KEYS.TASKS]: tasksArraySchema,
  [STORAGE_KEYS.HABITS]: habitsArraySchema,
  [STORAGE_KEYS.HABIT_LOGS]: habitLogsArraySchema,
  [STORAGE_KEYS.ROUTINES]: routinesArraySchema,
  [STORAGE_KEYS.GOALS]: goalsArraySchema,
  [STORAGE_KEYS.WEEKLY_REVIEWS]: weeklyReviewsArraySchema,
  [STORAGE_KEYS.DOC_CATEGORIES]: docCategoriesArraySchema,
  [STORAGE_KEYS.DOCS]: docsArraySchema,
  [STORAGE_KEYS.TRACKER_TASKS]: trackerTasksArraySchema,
  [STORAGE_KEYS.TRACKER_CATEGORIES]: trackerCategoriesArraySchema,
  [STORAGE_KEYS.TRACKER_TAGS]: trackerTagsArraySchema,
};

export function getSchemaForKey(key: StorageKey): KeySchemaDescriptor | null {
  if (key === STORAGE_KEYS.META) {
    return {
      kind: 'meta',
      schema: metaSchema,
      fallback: createDefaultMeta,
    };
  }
  if (key === STORAGE_KEYS.SETTINGS) {
    return {
      kind: 'settings',
      schema: settingsSchema,
      fallback: createDefaultSettings,
    };
  }

  const specificSchema = COLLECTION_SCHEMA_MAP[key];
  if (specificSchema) {
    return {
      kind: 'collection',
      schema: specificSchema,
      fallback: () => [],
    };
  }

  const knownKeys = Object.values(STORAGE_KEYS) as StorageKey[];
  if (knownKeys.includes(key)) {
    return {
      kind: 'collection',
      schema: collectionArraySchema,
      fallback: () => [],
    };
  }
  return null;
}
