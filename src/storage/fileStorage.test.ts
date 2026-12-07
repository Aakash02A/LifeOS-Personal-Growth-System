import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { tasksArraySchema } from '../modules/discipline/schemas';
import type { Task } from '../modules/discipline/types';
import { generateId } from '../utils/id';
import {
  STORAGE_KEYS,
  createFileStorageManager,
  createMemoryHandleStore,
  createMemoryStorageBackend,
  createStorageClient,
  isFileSystemAccessSupported,
  metaSchema,
  runMigrations,
  type FilePermissionState,
  type FileSystemFileHandleLike,
} from './index';

function makeValidTask(title: string, status: 'todo' | 'done' = 'todo'): Task {
  const now = '2026-12-06T10:00:00.000Z';
  return {
    id: generateId(),
    title,
    priority: 'medium',
    dueDate: '2026-12-06',
    status,
    goalId: null,
    createdAt: now,
    updatedAt: now,
  };
}

interface MockFileHandleControls {
  handle: FileSystemFileHandleLike;
  setContent: (text: string) => void;
  getContent: () => string;
  setPermission: (perm: FilePermissionState) => void;
  setRequestResult: (perm: FilePermissionState) => void;
  setNextReadError: (err: Error | null) => void;
  setNextWriteError: (err: Error | null) => void;
  writeCalls: number[];
  maxConcurrentWrites: () => number;
}

function createMockFileHandle(
  name = 'lifeos-data.json',
  initialContent = '',
  initialPermission: FilePermissionState = 'granted',
): MockFileHandleControls {
  let content = initialContent;
  let permission = initialPermission;
  let requestResult: FilePermissionState = 'granted';
  let nextReadError: Error | null = null;
  let nextWriteError: Error | null = null;
  let activeWrites = 0;
  let peakConcurrentWrites = 0;
  const writeCalls: number[] = [];

  const handle: FileSystemFileHandleLike = {
    kind: 'file',
    name,
    async queryPermission() {
      return permission;
    },
    async requestPermission() {
      permission = requestResult;
      return permission;
    },
    async getFile() {
      if (nextReadError) {
        const err = nextReadError;
        nextReadError = null;
        throw err;
      }
      return {
        name,
        async text() {
          return content;
        },
      } as unknown as File;
    },
    async createWritable() {
      if (nextWriteError) {
        const err = nextWriteError;
        nextWriteError = null;
        throw err;
      }
      activeWrites += 1;
      peakConcurrentWrites = Math.max(peakConcurrentWrites, activeWrites);
      let buffer = '';
      return {
        async write(data) {
          await Promise.resolve();
          buffer = typeof data === 'string' ? data : String(data);
        },
        async close() {
          await Promise.resolve();
          content = buffer;
          writeCalls.push(Date.now());
          activeWrites -= 1;
        },
        async abort() {
          activeWrites = Math.max(0, activeWrites - 1);
        },
      };
    },
  };

  return {
    handle,
    setContent: (text: string) => {
      content = text;
    },
    getContent: () => content,
    setPermission: (perm: FilePermissionState) => {
      permission = perm;
    },
    setRequestResult: (perm: FilePermissionState) => {
      requestResult = perm;
    },
    setNextReadError: (err: Error | null) => {
      nextReadError = err;
    },
    setNextWriteError: (err: Error | null) => {
      nextWriteError = err;
    },
    writeCalls,
    maxConcurrentWrites: () => peakConcurrentWrites,
  };
}

describe('FileAdapter & fileStorageManager', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('detects File System Access API availability cleanly', () => {
    expect(isFileSystemAccessSupported({})).toBe(false);
    expect(isFileSystemAccessSupported(undefined)).toBe(false);
    expect(
      isFileSystemAccessSupported({
        showSaveFilePicker: () => {},
        showOpenFilePicker: () => {},
      }),
    ).toBe(true);
  });

  it('switches to FileAdapter, debounces ~1s, queues writes without overlap, and disconnects preserving local cache', async () => {
    const backend = createMemoryStorageBackend();
    const client = createStorageClient(backend);
    const handleStore = createMemoryHandleStore();
    const mockFile = createMockFileHandle('lifeos-data.json');

    const manager = createFileStorageManager({
      client,
      handleStore,
      debounceMs: 1000,
      pickerWindow: {
        showSaveFilePicker: async () => mockFile.handle,
        showOpenFilePicker: async () => [mockFile.handle],
      },
    });

    await manager.initialize();
    expect(client.getAdapter().kind).toBe('browser');

    await manager.chooseFile();

    expect(manager.getState().mode).toBe('file');
    expect(manager.getState().fileName).toBe('lifeos-data.json');
    expect(manager.getState().status).toBe('saved');
    expect(client.getAdapter().kind).toBe('file');
    expect(JSON.parse(mockFile.getContent()).app).toBe('LifeOS Local Edition');

    // Mutate data -> schedules 1s debounced write
    client.set(STORAGE_KEYS.TASKS, tasksArraySchema, [makeValidTask('Task 1')]);
    expect(manager.getState().status).toBe('saving');

    // Second mutation within 1s resets debounce so only 1 debounced write fires
    await vi.advanceTimersByTimeAsync(500);
    client.set(STORAGE_KEYS.TASKS, tasksArraySchema, [
      makeValidTask('Task 1'),
      makeValidTask('Task 2', 'done'),
    ]);

    const writesBeforeFlush = mockFile.writeCalls.length;
    await vi.advanceTimersByTimeAsync(1100);
    expect(mockFile.writeCalls.length).toBe(writesBeforeFlush + 1);
    expect(manager.getState().status).toBe('saved');

    const writtenJson = JSON.parse(mockFile.getContent());
    expect(writtenJson.data[STORAGE_KEYS.TASKS]).toHaveLength(2);

    // Concurrent saveNow() calls are strictly serialized (maxConcurrentWrites === 1)
    await Promise.all([manager.saveNow(), manager.saveNow()]);
    expect(mockFile.maxConcurrentWrites()).toBe(1);

    // Disconnect restores BrowserAdapter and keeps all local data intact
    await manager.disconnect();
    expect(manager.getState().mode).toBe('browser');
    expect(client.getAdapter().kind).toBe('browser');
    expect(client.get(STORAGE_KEYS.TASKS, tasksArraySchema, [])).toHaveLength(2);
    expect(await handleStore.load()).toBeNull();
  });

  it('loads from file as source of truth on startup, validates, and migrates older schemas', async () => {
    const backend = createMemoryStorageBackend();
    const client = createStorageClient(backend);
    const handleStore = createMemoryHandleStore();
    const now = '2026-12-06T10:00:00.000Z';

    // Older v7 backup file stored on disk
    const diskPayload = JSON.stringify({
      app: 'LifeOS Local Edition',
      schemaVersion: 7,
      exportedAt: now,
      data: {
        [STORAGE_KEYS.META]: { schemaVersion: 7, updatedAt: now, lastExportAt: null },
        [STORAGE_KEYS.TASKS]: [makeValidTask('From disk file')],
      },
    });

    const mockFile = createMockFileHandle('lifeos-data.json', diskPayload, 'granted');
    await handleStore.save({
      handle: mockFile.handle,
      fileName: 'lifeos-data.json',
      lastSavedAt: now,
    });

    const manager = createFileStorageManager({
      client,
      handleStore,
      debounceMs: 1000,
    });

    await manager.initialize();

    // File data hydrated cache AND migrated v7 -> v8 (seeding docCategories)
    const tasks = client.get(STORAGE_KEYS.TASKS, tasksArraySchema, []);
    expect(tasks).toHaveLength(1);
    expect(tasks[0]?.title).toBe('From disk file');

    const meta = client.get(STORAGE_KEYS.META, metaSchema, { schemaVersion: 0, updatedAt: '' });
    expect(meta.schemaVersion).toBe(8);
    expect(client.hasKey(STORAGE_KEYS.DOC_CATEGORIES)).toBe(true);
    expect(manager.getState().status).toBe('saved');
  });

  it('sets needs-permission on startup when permission is prompt, and loads after user-triggered reconnect', async () => {
    const backend = createMemoryStorageBackend();
    const client = createStorageClient(backend);
    const handleStore = createMemoryHandleStore();
    const now = '2026-12-06T10:00:00.000Z';

    const diskPayload = JSON.stringify({
      app: 'LifeOS Local Edition',
      schemaVersion: 8,
      exportedAt: now,
      data: {
        [STORAGE_KEYS.META]: { schemaVersion: 8, updatedAt: now, lastExportAt: null },
        [STORAGE_KEYS.TASKS]: [makeValidTask('Reconnected task', 'done')],
      },
    });

    const mockFile = createMockFileHandle('lifeos-data.json', diskPayload, 'prompt');
    mockFile.setRequestResult('granted');

    await handleStore.save({
      handle: mockFile.handle,
      fileName: 'lifeos-data.json',
      lastSavedAt: now,
    });

    const manager = createFileStorageManager({ client, handleStore });
    await manager.initialize();

    expect(manager.getState().mode).toBe('file');
    expect(manager.getState().status).toBe('needs-permission');
    expect(client.get(STORAGE_KEYS.TASKS, tasksArraySchema, [])).toEqual([]);

    const reconnected = await manager.reconnect();
    expect(reconnected).toBe(true);
    expect(manager.getState().status).toBe('saved');
    expect(client.get(STORAGE_KEYS.TASKS, tasksArraySchema, [])[0]?.title).toBe(
      'Reconnected task',
    );
  });

  it('asks Load vs Overwrite when chosen file already contains LifeOS data', async () => {
    const backend = createMemoryStorageBackend();
    const client = createStorageClient(backend);
    runMigrations(client);
    const now = '2026-12-06T10:00:00.000Z';
    client.set(STORAGE_KEYS.TASKS, tasksArraySchema, [makeValidTask('Local task')]);

    const existingFileJson = JSON.stringify({
      app: 'LifeOS Local Edition',
      schemaVersion: 8,
      exportedAt: now,
      data: {
        [STORAGE_KEYS.TASKS]: [makeValidTask('Existing file task', 'done')],
      },
    });

    const mockFile = createMockFileHandle('existing.json', existingFileJson, 'granted');
    const manager = createFileStorageManager({
      client,
      handleStore: createMemoryHandleStore(),
      pickerWindow: {
        showSaveFilePicker: async () => mockFile.handle,
        showOpenFilePicker: async () => [mockFile.handle],
      },
    });

    await manager.initialize();
    await manager.openExistingFile();

    expect(manager.getState().pendingConflict?.fileName).toBe('existing.json');

    await manager.resolveConflictLoad();
    expect(manager.getState().pendingConflict).toBeNull();
    expect(manager.getState().mode).toBe('file');
    expect(client.get(STORAGE_KEYS.TASKS, tasksArraySchema, [])[0]?.title).toBe(
      'Existing file task',
    );
  });

  it('handles deleted file, revoked permission, and corrupted JSON without crashing or losing localStorage cache', async () => {
    const backend = createMemoryStorageBackend();
    const client = createStorageClient(backend);
    runMigrations(client);
    const now = '2026-12-06T10:00:00.000Z';
    client.set(STORAGE_KEYS.TASKS, tasksArraySchema, [makeValidTask('Safe cached task')]);

    const handleStore = createMemoryHandleStore();
    const mockFile = createMockFileHandle('lifeos-data.json', '{corrupted-json', 'granted');
    await handleStore.save({
      handle: mockFile.handle,
      fileName: 'lifeos-data.json',
      lastSavedAt: now,
    });

    const manager = createFileStorageManager({ client, handleStore });
    await manager.initialize();

    // Corrupted JSON keeps localStorage cache intact and enters error state
    expect(manager.getState().status).toBe('error');
    expect(client.get(STORAGE_KEYS.TASKS, tasksArraySchema, [])[0]?.title).toBe(
      'Safe cached task',
    );

    // NotFoundError on write surfaces clean error without crashing
    const notFoundErr = new Error('File moved or deleted');
    notFoundErr.name = 'NotFoundError';
    mockFile.setNextWriteError(notFoundErr);
    await manager.saveNow();
    expect(manager.getState().status).toBe('error');
    expect(manager.getState().error).toMatch(/moved or deleted/i);

    // NotAllowedError on write transitions to needs-permission
    const revokedErr = new Error('Revoked');
    revokedErr.name = 'NotAllowedError';
    mockFile.setNextWriteError(revokedErr);
    await manager.saveNow();
    expect(manager.getState().status).toBe('needs-permission');
  });
});
