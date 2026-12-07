import { mergeDefaultDocCategories } from '../modules/docs/constants';
import { docCategoriesArraySchema } from '../modules/docs/schemas';
import type { StorageMeta } from '../types/storage';
import { getIsoTimestamp } from '../utils/date';
import { CURRENT_SCHEMA_VERSION, STORAGE_KEYS } from './keys';
import {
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
];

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
