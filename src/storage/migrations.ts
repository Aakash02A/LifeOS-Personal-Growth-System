import { routinesArraySchema } from '../modules/discipline/schemas';
import { mergeDefaultDocCategories } from '../modules/docs/constants';
import { docCategoriesArraySchema } from '../modules/docs/schemas';
import { stressActivitiesArraySchema } from '../modules/mind/schemas';
import { DEFAULT_TRACKER_TAGS } from '../modules/tasks/constants';
import {
  trackerTagsArraySchema,
  trackerTasksArraySchema,
} from '../modules/tasks/schemas';
import type { TrackerTag } from '../modules/tasks/types';
import type { StorageKey, StorageMeta } from '../types/storage';
import { getIsoTimestamp } from '../utils/date';
import { generateId } from '../utils/id';
import { CURRENT_SCHEMA_VERSION, STORAGE_KEYS } from './keys';
import {
  collectionArraySchema,
  createDefaultMeta,
  createDefaultSettings,
  getSchemaForKey,
  metaSchema,
  settingsSchema,
} from './schemas';
import { storageClient, type StorageClient } from './storageClient';

export interface StorageMigration {
  version: number;
  description: string;
  migrate: (client: StorageClient) => void;
}

export const migrations: StorageMigration[] = [
  {
    version: 1,
    description: 'Initialize LifeOS schema v1 metadata and default user settings',
    migrate: (client) => {
      // Ensure settings exist (only initialize if missing; preserve valid user settings)
      if (!client.hasKey(STORAGE_KEYS.SETTINGS)) {
        client.set(STORAGE_KEYS.SETTINGS, settingsSchema, createDefaultSettings());
      } else {
        // Validate existing settings so corruption is surfaced rather than overwritten
        client.readResult(STORAGE_KEYS.SETTINGS, settingsSchema, createDefaultSettings());
      }
    },
  },
  {
    version: 2,
    description: 'Add daily health targets (calories, water, sleep) to user settings',
    migrate: (client) => {
      if (client.hasKey(STORAGE_KEYS.SETTINGS)) {
        const result = client.readResult(
          STORAGE_KEYS.SETTINGS,
          settingsSchema,
          createDefaultSettings(),
        );
        if (!result.corrupted) {
          client.set(STORAGE_KEYS.SETTINGS, settingsSchema, {
            ...result.data,
            updatedAt: getIsoTimestamp(),
          });
        }
      }
    },
  },
  {
    version: 3,
    description: 'Add optional screen-lock PIN hash and salt fields to user settings',
    migrate: (client) => {
      if (client.hasKey(STORAGE_KEYS.SETTINGS)) {
        const result = client.readResult(
          STORAGE_KEYS.SETTINGS,
          settingsSchema,
          createDefaultSettings(),
        );
        if (!result.corrupted) {
          client.set(STORAGE_KEYS.SETTINGS, settingsSchema, {
            ...result.data,
            appLockPinHash: result.data.appLockPinHash ?? null,
            appLockPinSalt: result.data.appLockPinSalt ?? null,
            updatedAt: getIsoTimestamp(),
          });
        }
      }
    },
  },
  {
    version: 4,
    description: 'Add daily study-minutes target to user settings',
    migrate: (client) => {
      if (client.hasKey(STORAGE_KEYS.SETTINGS)) {
        const result = client.readResult(
          STORAGE_KEYS.SETTINGS,
          settingsSchema,
          createDefaultSettings(),
        );
        if (!result.corrupted) {
          client.set(STORAGE_KEYS.SETTINGS, settingsSchema, {
            ...result.data,
            dailyStudyTargetMinutes: result.data.dailyStudyTargetMinutes ?? 30,
            updatedAt: getIsoTimestamp(),
          });
        }
      }
    },
  },
  {
    version: 5,
    description: 'Add default currency and finance categories to user settings',
    migrate: (client) => {
      if (client.hasKey(STORAGE_KEYS.SETTINGS)) {
        const defaults = createDefaultSettings();
        const result = client.readResult(
          STORAGE_KEYS.SETTINGS,
          settingsSchema,
          defaults,
        );
        if (!result.corrupted) {
          client.set(STORAGE_KEYS.SETTINGS, settingsSchema, {
            ...result.data,
            defaultCurrency: result.data.defaultCurrency ?? defaults.defaultCurrency,
            financeCategories:
              result.data.financeCategories?.length > 0
                ? result.data.financeCategories
                : defaults.financeCategories,
            updatedAt: getIsoTimestamp(),
          });
        }
      }
    },
  },
  {
    version: 6,
    description: 'Add daily meditation-minutes target to user settings',
    migrate: (client) => {
      if (client.hasKey(STORAGE_KEYS.SETTINGS)) {
        const result = client.readResult(
          STORAGE_KEYS.SETTINGS,
          settingsSchema,
          createDefaultSettings(),
        );
        if (!result.corrupted) {
          client.set(STORAGE_KEYS.SETTINGS, settingsSchema, {
            ...result.data,
            dailyMeditationTargetMinutes: result.data.dailyMeditationTargetMinutes ?? 5,
            updatedAt: getIsoTimestamp(),
          });
        }
      }
    },
  },
  {
    version: 7,
    description: 'Add onboardingCompleted flag to user settings',
    migrate: (client) => {
      if (client.hasKey(STORAGE_KEYS.SETTINGS)) {
        const result = client.readResult(
          STORAGE_KEYS.SETTINGS,
          settingsSchema,
          createDefaultSettings(),
        );
        if (!result.corrupted) {
          const hasExistingCollections = client
            .listKeys()
            .some((k) => k !== STORAGE_KEYS.META && k !== STORAGE_KEYS.SETTINGS);
          const customizedProfile = result.data.profileName !== 'Personal';
          client.set(STORAGE_KEYS.SETTINGS, settingsSchema, {
            ...result.data,
            onboardingCompleted:
              result.data.onboardingCompleted || hasExistingCollections || customizedProfile,
            updatedAt: getIsoTimestamp(),
          });
        }
      }
    },
  },
  {
    version: 8,
    description: 'Seed default Docs categories idempotently',
    migrate: (client) => {
      const existing = client.hasKey(STORAGE_KEYS.DOC_CATEGORIES)
        ? client.readResult(STORAGE_KEYS.DOC_CATEGORIES, docCategoriesArraySchema, [])
        : { data: [], corrupted: false };

      if (!existing.corrupted) {
        const { categories, changed } = mergeDefaultDocCategories(
          existing.data,
          getIsoTimestamp(),
        );
        if (changed || !client.hasKey(STORAGE_KEYS.DOC_CATEGORIES)) {
          client.set(STORAGE_KEYS.DOC_CATEGORIES, docCategoriesArraySchema, categories);
        }
      }
    },
  },
  {
    version: 9,
    description: 'Initialize hasSeenWelcome flag and mark existing users as seen',
    migrate: (client) => {
      if (!client.hasKey(STORAGE_KEYS.SETTINGS)) return;
      const result = client.readResult(
        STORAGE_KEYS.SETTINGS,
        settingsSchema,
        createDefaultSettings(),
      );
      if (result.corrupted) return;

      const hasExistingUserData = hasExistingUserCollections(client);
      const customizedProfile = result.data.profileName !== 'Personal';
      const hasSeenWelcome =
        result.data.hasSeenWelcome ||
        result.data.onboardingCompleted ||
        customizedProfile ||
        hasExistingUserData;

      client.set(STORAGE_KEYS.SETTINGS, settingsSchema, {
        ...result.data,
        hasSeenWelcome,
        updatedAt: getIsoTimestamp(),
      });
    },
  },
  {
    version: 10,
    description: 'Seed default Task Tracker tags and preserve task tags',
    migrate: (client) => {
      const tagsKeyExists = client.hasKey(STORAGE_KEYS.TRACKER_TAGS);
      const existingTags = tagsKeyExists
        ? client.readResult(STORAGE_KEYS.TRACKER_TAGS, trackerTagsArraySchema, [])
        : { data: [], corrupted: false };
      if (existingTags.corrupted) return;

      const taskTags = client.hasKey(STORAGE_KEYS.TRACKER_TASKS)
        ? client.readResult(STORAGE_KEYS.TRACKER_TASKS, trackerTasksArraySchema, [])
        : { data: [], corrupted: false };
      const now = getIsoTimestamp();
      const names = new Set(existingTags.data.map((tag) => tag.name.toLowerCase()));
      const tags: TrackerTag[] = [...existingTags.data];
      const namesToAdd = [
        ...(taskTags.corrupted ? [] : taskTags.data.flatMap((task) => task.tags)),
        ...DEFAULT_TRACKER_TAGS,
      ];

      for (const name of namesToAdd) {
        const normalizedName = name.trim();
        const key = normalizedName.toLowerCase();
        if (!normalizedName || names.has(key)) continue;
        names.add(key);
        tags.push({
          id: generateId(),
          name: normalizedName,
          color: '#6366f1',
          createdAt: now,
          updatedAt: now,
        });
      }

      if (tags.length !== existingTags.data.length || !tagsKeyExists) {
        client.set(STORAGE_KEYS.TRACKER_TAGS, trackerTagsArraySchema, tags);
      }
    },
  },
  {
    version: 11,
    description: 'Move archived Task Tracker tasks into Trash',
    migrate: (client) => {
      if (!client.hasKey(STORAGE_KEYS.TRACKER_TASKS)) return;
      const tasks = client.readResult(
        STORAGE_KEYS.TRACKER_TASKS,
        trackerTasksArraySchema,
        [],
      );
      if (tasks.corrupted) return;
      client.set(STORAGE_KEYS.TRACKER_TASKS, trackerTasksArraySchema, tasks.data);
    },
  },
];

function hasExistingUserCollections(client: StorageClient): boolean {
  for (const key of client.listKeys()) {
    if (key === STORAGE_KEYS.META || key === STORAGE_KEYS.SETTINGS) {
      continue;
    }
    if (key === STORAGE_KEYS.DOC_CATEGORIES) {
      const categories = client.readResult(
        STORAGE_KEYS.DOC_CATEGORIES,
        docCategoriesArraySchema,
        [],
      );
      if (!categories.corrupted && categories.data.some((cat) => !cat.isDefault)) {
        return true;
      }
      continue;
    }
    if (key === STORAGE_KEYS.ROUTINES) {
      const routines = client.readResult(STORAGE_KEYS.ROUTINES, routinesArraySchema, []);
      if (!routines.corrupted && routines.data.some((r) => r.items.length > 0)) {
        return true;
      }
      continue;
    }
    if (key === STORAGE_KEYS.STRESS_ACTIVITIES) {
      const activities = client.readResult(
        STORAGE_KEYS.STRESS_ACTIVITIES,
        stressActivitiesArraySchema,
        [],
      );
      if (
        !activities.corrupted &&
        activities.data.some((a) => a.completedDates.length > 0)
      ) {
        return true;
      }
      continue;
    }

    const descriptor = getSchemaForKey(key as StorageKey);
    const items = client.readResult(
      key as StorageKey,
      (descriptor?.schema ?? collectionArraySchema) as typeof collectionArraySchema,
      [],
    );
    if (!items.corrupted && Array.isArray(items.data) && items.data.length > 0) {
      return true;
    }
  }
  return false;
}

export interface MigrationRunResult {
  previousVersion: number;
  currentVersion: number;
  appliedVersions: number[];
  corrupted: boolean;
}

/**
 * Checks lifeos:meta and executes any pending schema migrations in order.
 * Also validates all existing known lifeos:* keys so corrupted entries trigger recovery.
 */
export function runMigrations(client: StorageClient = storageClient): MigrationRunResult {
  const defaultMeta = createDefaultMeta();
  let previousVersion = 0;
  let existingLastExportAt: string | null = null;

  if (client.hasKey(STORAGE_KEYS.META)) {
    const metaResult = client.readResult<StorageMeta>(
      STORAGE_KEYS.META,
      metaSchema,
      defaultMeta,
    );
    if (metaResult.corrupted) {
      return {
        previousVersion: 0,
        currentVersion: 0,
        appliedVersions: [],
        corrupted: true,
      };
    }
    previousVersion = metaResult.data.schemaVersion;
    existingLastExportAt = metaResult.data.lastExportAt ?? null;
  }

  const pending = [...migrations]
    .filter((m) => m.version > previousVersion)
    .sort((a, b) => a.version - b.version);

  const appliedVersions: number[] = [];

  for (const step of pending) {
    step.migrate(client);
    client.set(STORAGE_KEYS.META, metaSchema, {
      schemaVersion: step.version,
      updatedAt: getIsoTimestamp(),
      lastExportAt: existingLastExportAt,
    });
    appliedVersions.push(step.version);
  }

  // Validate all existing stored lifeos:* keys on startup to catch silent localStorage tampering
  for (const key of client.listKeys()) {
    const descriptor = getSchemaForKey(key);
    if (descriptor) {
      client.readResult(key, descriptor.schema, descriptor.fallback());
    }
  }

  const currentVersion =
    appliedVersions.length > 0
      ? appliedVersions[appliedVersions.length - 1]
      : Math.max(previousVersion, CURRENT_SCHEMA_VERSION);

  return {
    previousVersion,
    currentVersion,
    appliedVersions,
    corrupted: client.getCorruptedEntries().length > 0,
  };
}
