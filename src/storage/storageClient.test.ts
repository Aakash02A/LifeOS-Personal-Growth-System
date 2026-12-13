import { describe, expect, it } from 'vitest';
import { DEFAULT_TRACKER_TAGS } from '../modules/tasks/constants';
import { trackerTagsArraySchema, trackerTasksArraySchema } from '../modules/tasks/schemas';
import {
  STORAGE_KEYS,
  STORAGE_QUOTA_BYTES,
  StorageValidationError,
  applyImport,
  collectionArraySchema,
  createBackupPayload,
  createDefaultSettings,
  createMemoryStorageBackend,
  createStorageClient,
  getStorageUsage,
  metaSchema,
  previewImportText,
  runMigrations,
  settingsSchema,
} from './index';
import { generateId } from '../utils/id';

describe('storageClient & storage module', () => {
  it('supports set, get, update, and remove with Zod validation', () => {
    const backend = createMemoryStorageBackend();
    const client = createStorageClient(backend);

    const taskId = generateId();
    const now = new Date().toISOString();

    // Missing key returns fallback without recording corruption
    const initial = client.get(STORAGE_KEYS.TASKS, collectionArraySchema, []);
    expect(initial).toEqual([]);
    expect(client.getCorruptedEntries()).toHaveLength(0);

    // Set valid collection
    client.set(STORAGE_KEYS.TASKS, collectionArraySchema, [
      { id: taskId, title: 'Morning run', done: false, createdAt: now, updatedAt: now },
    ]);
    expect(client.get(STORAGE_KEYS.TASKS, collectionArraySchema, [])).toHaveLength(1);

    // Update collection
    client.update(STORAGE_KEYS.TASKS, collectionArraySchema, [], (tasks) => [
      ...tasks,
      { id: generateId(), title: 'Read 20 pages', done: true, createdAt: now, updatedAt: now },
    ]);
    expect(client.get(STORAGE_KEYS.TASKS, collectionArraySchema, [])).toHaveLength(2);

    // Invalid write throws StorageValidationError and leaves prior data untouched
    expect(() =>
      client.set(STORAGE_KEYS.TASKS, collectionArraySchema, [
        { id: 'not-a-uuid', createdAt: now, updatedAt: now },
      ]),
    ).toThrow(StorageValidationError);
    expect(client.get(STORAGE_KEYS.TASKS, collectionArraySchema, [])).toHaveLength(2);

    // Remove key
    client.remove(STORAGE_KEYS.TASKS);
    expect(client.hasKey(STORAGE_KEYS.TASKS)).toBe(false);
    expect(client.get(STORAGE_KEYS.TASKS, collectionArraySchema, [])).toEqual([]);
  });

  it('recovers safely from malformed JSON and schema-corrupted data without crashing', () => {
    const backend = createMemoryStorageBackend();
    const client = createStorageClient(backend);

    // Corrupt JSON
    backend.setItem(STORAGE_KEYS.TASKS, '{broken-json');
    const tasksFallback = client.get(STORAGE_KEYS.TASKS, collectionArraySchema, []);
    expect(tasksFallback).toEqual([]);
    expect(client.getCorruptedEntries()).toHaveLength(1);
    expect(client.getCorruptedEntries()[0]?.key).toBe(STORAGE_KEYS.TASKS);

    // Corrupt schema shape
    backend.setItem(
      STORAGE_KEYS.SETTINGS,
      JSON.stringify({ id: 'bad-id', profileName: '', theme: 'neon' }),
    );
    const defaultSettings = createDefaultSettings();
    const settingsResult = client.readResult(
      STORAGE_KEYS.SETTINGS,
      settingsSchema,
      defaultSettings,
    );
    expect(settingsResult.corrupted).toBe(true);
    expect(settingsResult.data).toEqual(defaultSettings);
    expect(client.getCorruptedEntries()).toHaveLength(2);

    // Resetting corrupted key clears corruption entry
    client.resetCorruptedKey(STORAGE_KEYS.TASKS, collectionArraySchema, []);
    expect(client.getCorruptedEntries()).toHaveLength(1);
  });

  it('runs v1 through v11 migrations to initialize meta, settings, and defaults', () => {
    const backend = createMemoryStorageBackend();
    const client = createStorageClient(backend);

    const result = runMigrations(client);
    expect(result.corrupted).toBe(false);
    expect(result.currentVersion).toBe(11);
    expect(result.appliedVersions).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11]);

    const meta = client.get(STORAGE_KEYS.META, metaSchema, {
      schemaVersion: 0,
      updatedAt: '',
    });
    expect(meta.schemaVersion).toBe(11);

    const trackerTags = client.get(STORAGE_KEYS.TRACKER_TAGS, trackerTagsArraySchema, []);
    expect(trackerTags.map((tag) => tag.name)).toEqual([...DEFAULT_TRACKER_TAGS]);

    const settings = client.get(
      STORAGE_KEYS.SETTINGS,
      settingsSchema,
      createDefaultSettings(),
    );
    expect(settings.profileName).toBe('Personal');
    expect(settings.theme).toBe('light');
    expect(settings.weekStartDay).toBe('monday');
    expect(settings.dailyCalorieTarget).toBe(2200);
    expect(settings.dailyWaterTargetMl).toBe(2500);
    expect(settings.dailySleepTargetHours).toBe(8);
    expect(settings.dailyMeditationTargetMinutes).toBe(5);
    expect(settings.dailyStudyTargetMinutes).toBe(30);
    expect(settings.defaultCurrency).toBe('USD');
    expect(settings.financeCategories).toContain('Food');
    expect(settings.financeCategories).toContain('Salary');
    expect(settings.appLockPinHash).toBeNull();
    expect(settings.appLockPinSalt).toBeNull();
    expect(settings.onboardingCompleted).toBe(false);
    expect(settings.hasSeenWelcome).toBe(false);

    // Re-running migrations is a no-op
    const secondRun = runMigrations(client);
    expect(secondRun.appliedVersions).toEqual([]);
  });

  it('seeds default tags once while preserving custom and task tags', () => {
    const client = createStorageClient(createMemoryStorageBackend());
    const now = new Date().toISOString();
    const customTag = {
      id: generateId(),
      name: 'Custom',
      color: '#123456',
      createdAt: now,
      updatedAt: now,
    };
    client.set(STORAGE_KEYS.META, metaSchema, {
      schemaVersion: 9,
      updatedAt: now,
      lastExportAt: null,
    });
    client.set(STORAGE_KEYS.TRACKER_TAGS, trackerTagsArraySchema, [customTag]);
    client.set(STORAGE_KEYS.TRACKER_TASKS, trackerTasksArraySchema, [{
      id: generateId(),
      title: 'Legacy task',
      description: '',
      status: 'todo',
      priority: 'medium',
      categoryId: null,
      tags: ['Legacy'],
      subtasks: [],
      startDate: null,
      dueDate: null,
      dueTime: '',
      estimatedDuration: null,
      progress: 0,
      notes: '',
      reminder: null,
      recurrence: null,
      recurrenceParentId: null,
      completedAt: null,
      trashedAt: null,
      createdAt: now,
      updatedAt: now,
    }]);

    const result = runMigrations(client);
    const tags = client.get(STORAGE_KEYS.TRACKER_TAGS, trackerTagsArraySchema, []);
    expect(result.appliedVersions).toEqual([10, 11]);
    expect(tags.map((tag) => tag.name)).toEqual([
      'Custom',
      'Legacy',
      ...DEFAULT_TRACKER_TAGS,
    ]);

    client.set(STORAGE_KEYS.TRACKER_TAGS, trackerTagsArraySchema, []);
    expect(runMigrations(client).appliedVersions).toEqual([]);
    expect(client.get(STORAGE_KEYS.TRACKER_TAGS, trackerTagsArraySchema, [])).toEqual([]);
  });

  it('moves previously archived tracker tasks into Trash during migration', () => {
    const backend = createMemoryStorageBackend();
    const client = createStorageClient(backend);
    const now = new Date().toISOString();
    const taskId = generateId();
    backend.setItem(STORAGE_KEYS.META, JSON.stringify({
      schemaVersion: 10,
      updatedAt: now,
      lastExportAt: null,
    }));
    backend.setItem(STORAGE_KEYS.TRACKER_TASKS, JSON.stringify([{
      id: taskId,
      createdAt: now,
      updatedAt: now,
      title: 'Archived task',
      description: '',
      status: 'todo',
      priority: 'medium',
      categoryId: null,
      tags: [],
      subtasks: [],
      startDate: null,
      dueDate: null,
      dueTime: '',
      estimatedDuration: null,
      progress: 0,
      notes: '',
      reminder: null,
      recurrence: null,
      recurrenceParentId: null,
      completedAt: null,
      archivedAt: now,
      trashedAt: null,
    }]));

    expect(runMigrations(client).appliedVersions).toEqual([11]);
    const tasks = client.get(STORAGE_KEYS.TRACKER_TASKS, trackerTasksArraySchema, []);
    expect(tasks[0]?.trashedAt).toBe(now);
    expect(tasks[0]).not.toHaveProperty('archivedAt');
  });

  it('performs an export and import round trip with Replace and Merge modes', () => {
    const sourceBackend = createMemoryStorageBackend();
    const sourceClient = createStorageClient(sourceBackend);
    runMigrations(sourceClient);

    const now = '2026-12-06T10:00:00.000Z';
    const sharedId = generateId();
    const onlyInBackupId = generateId();

    sourceClient.update(STORAGE_KEYS.SETTINGS, settingsSchema, createDefaultSettings(), (s) => ({
      ...s,
      profileName: 'Alex',
      theme: 'dark' as const,
      weekStartDay: 'sunday' as const,
      updatedAt: now,
    }));

    sourceClient.set(STORAGE_KEYS.HABITS, collectionArraySchema, [
      {
        id: sharedId,
        name: 'Meditate (Updated)',
        frequencyType: 'daily',
        weeklyTarget: 7,
        weekdays: [],
        createdAt: now,
        updatedAt: '2026-12-06T12:00:00.000Z',
      },
      {
        id: onlyInBackupId,
        name: 'Read 30m',
        frequencyType: 'daily',
        weeklyTarget: 7,
        weekdays: [],
        createdAt: now,
        updatedAt: now,
      },
    ]);

    const backup = createBackupPayload(sourceClient);
    const jsonText = JSON.stringify(backup);

    // Target storage has existing local data
    const targetBackend = createMemoryStorageBackend();
    const targetClient = createStorageClient(targetBackend);
    runMigrations(targetClient);

    const onlyLocalId = generateId();
    targetClient.set(STORAGE_KEYS.HABITS, collectionArraySchema, [
      {
        id: sharedId,
        name: 'Meditate (Old)',
        frequencyType: 'daily',
        weeklyTarget: 7,
        weekdays: [],
        createdAt: now,
        updatedAt: '2026-12-06T08:00:00.000Z',
      },
      {
        id: onlyLocalId,
        name: 'Walk 8k steps',
        frequencyType: 'daily',
        weeklyTarget: 7,
        weekdays: [],
        createdAt: now,
        updatedAt: now,
      },
    ]);

    // Preview & Merge
    const preview = previewImportText(jsonText, targetClient);
    expect(preview.warnings).toHaveLength(0);

    applyImport(preview, 'merge', targetClient);
    const mergedHabits = targetClient.get(STORAGE_KEYS.HABITS, collectionArraySchema, []);
    expect(mergedHabits).toHaveLength(3);
    expect(mergedHabits.find((h) => h.id === sharedId)?.name).toBe('Meditate (Updated)');
    expect(mergedHabits.find((h) => h.id === onlyLocalId)?.name).toBe('Walk 8k steps');
    expect(mergedHabits.find((h) => h.id === onlyInBackupId)?.name).toBe('Read 30m');

    const mergedSettings = targetClient.get(
      STORAGE_KEYS.SETTINGS,
      settingsSchema,
      createDefaultSettings(),
    );
    expect(mergedSettings.profileName).toBe('Alex');
    expect(mergedSettings.theme).toBe('dark');

    // Replace mode removes local-only records
    applyImport(preview, 'replace', targetClient);
    const replacedHabits = targetClient.get(STORAGE_KEYS.HABITS, collectionArraySchema, []);
    expect(replacedHabits).toHaveLength(2);
    expect(replacedHabits.find((h) => h.id === onlyLocalId)).toBeUndefined();
  });

  it('rejects malformed backup payloads and reports storage usage against 5 MB', () => {
    const backend = createMemoryStorageBackend();
    const client = createStorageClient(backend);
    runMigrations(client);

    expect(() => previewImportText('{"app":"OtherApp"}', client)).toThrow(
      /Invalid backup format/i,
    );

    const usage = getStorageUsage(client);
    expect(usage.quotaBytes).toBe(STORAGE_QUOTA_BYTES);
    expect(usage.usedBytes).toBeGreaterThan(0);
    expect(usage.percentUsed).toBeGreaterThan(0);
    expect(usage.keys.some((k) => k.key === STORAGE_KEYS.META)).toBe(true);
  });

  it('rejects collection items that fail strict collection schema during preview and merge import', () => {
    const backend = createMemoryStorageBackend();
    const client = createStorageClient(backend);
    runMigrations(client);

    const invalidHabit = {
      id: generateId(),
      // missing required habit fields (name, frequencyType, etc.)
      createdAt: '2026-12-06T10:00:00.000Z',
      updatedAt: '2026-12-06T10:00:00.000Z',
    };

    const badPayload = JSON.stringify({
      app: 'LifeOS Local Edition',
      schemaVersion: 7,
      exportedAt: '2026-12-06T10:00:00.000Z',
      data: {
        [STORAGE_KEYS.HABITS]: [invalidHabit],
      },
    });

    const preview = previewImportText(badPayload, client);
    expect(preview.warnings.length).toBeGreaterThan(0);
    expect(preview.summaries.find((s) => s.key === STORAGE_KEYS.HABITS)?.valid).toBe(false);
    expect(preview.validData[STORAGE_KEYS.HABITS]).toBeUndefined();

    // Even if validData is bypassed, applyImport enforces the strict collection schema on merge
    expect(() =>
      applyImport(
        {
          ...preview,
          validData: { [STORAGE_KEYS.HABITS]: [invalidHabit] },
          validAssets: [],
          existingAssetsCount: 0,
        },
        'merge',
        client,
      ),
    ).toThrow(StorageValidationError);
  });
});
