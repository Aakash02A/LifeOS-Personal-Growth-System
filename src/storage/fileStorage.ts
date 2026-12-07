import type { ImportPreview } from '../types/storage';
import { getIsoTimestamp, getLocalDateString } from '../utils/date';
import { BrowserAdapter, FileAdapter } from './adapters';
import { applyImport, createBackupPayload, previewImportText } from './backup';
import {
  createIndexedDbHandleStore,
  type FileSystemFileHandleLike,
  type HandleStore,
} from './handleStore';
import { STORAGE_KEYS } from './keys';
import { runMigrations } from './migrations';
import { storageClient, type StorageClient } from './storageClient';

export type FileStorageStatus = 'idle' | 'saved' | 'saving' | 'needs-permission' | 'error';

export interface FileStorageConflict {
  fileName: string;
  preview: ImportPreview;
  schemaVersion: number;
  exportedAt: string;
}

export interface FileStorageState {
  mode: 'browser' | 'file';
  supported: boolean;
  fileName: string | null;
  lastSavedAt: string | null;
  status: FileStorageStatus;
  error: string | null;
  pendingConflict: FileStorageConflict | null;
}

interface PickerWindowLike {
  showSaveFilePicker?: (options?: {
    suggestedName?: string;
    types?: Array<{ description?: string; accept: Record<string, string[]> }>;
  }) => Promise<FileSystemFileHandleLike>;
  showOpenFilePicker?: (options?: {
    multiple?: boolean;
    types?: Array<{ description?: string; accept: Record<string, string[]> }>;
  }) => Promise<FileSystemFileHandleLike[]>;
}

export function isFileSystemAccessSupported(
  win: unknown = typeof window !== 'undefined' ? window : undefined,
): boolean {
  if (!win || typeof win !== 'object') return false;
  const candidate = win as PickerWindowLike;
  return (
    typeof candidate.showSaveFilePicker === 'function' &&
    typeof candidate.showOpenFilePicker === 'function'
  );
}

function getErrorName(err: unknown): string {
  if (err && typeof err === 'object' && 'name' in err) {
    return String((err as { name: unknown }).name);
  }
  return '';
}

function getErrorMessage(err: unknown, fallback: string): string {
  if (err instanceof Error && err.message) return err.message;
  return fallback;
}

function isAbortError(err: unknown): boolean {
  return getErrorName(err) === 'AbortError';
}

function triggerSafetyBackupDownload(client: StorageClient): void {
  if (typeof document === 'undefined' || typeof URL === 'undefined') return;
  const payload = createBackupPayload(client);
  const json = JSON.stringify(payload, null, 2);
  const blob = new Blob([json], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `lifeos-safety-backup-${getLocalDateString()}.json`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export interface FileStorageManagerOptions {
  client?: StorageClient;
  handleStore?: HandleStore;
  debounceMs?: number;
  pickerWindow?: PickerWindowLike;
  onAssetsImported?: (
    assets: ImportPreview['validAssets'],
    mode: 'replace' | 'merge',
  ) => Promise<void>;
  onAfterExternalLoad?: () => void;
}

export interface FileStorageManager {
  getState(): FileStorageState;
  subscribe(listener: (state: FileStorageState) => void): () => void;
  initialize(): Promise<void>;
  chooseFile(): Promise<void>;
  openExistingFile(): Promise<void>;
  selectFileHandle(handle: FileSystemFileHandleLike): Promise<void>;
  resolveConflictLoad(): Promise<void>;
  resolveConflictOverwrite(): Promise<void>;
  cancelConflict(): void;
  reconnect(): Promise<boolean>;
  saveNow(): Promise<void>;
  disconnect(): Promise<void>;
}

const DEFAULT_FILE_PICKER_TYPES = [
  {
    description: 'LifeOS JSON Data',
    accept: { 'application/json': ['.json'] },
  },
];

export function createFileStorageManager(
  options: FileStorageManagerOptions = {},
): FileStorageManager {
  const client = options.client ?? storageClient;
  const handleStore = options.handleStore ?? createIndexedDbHandleStore();
  const debounceMs = options.debounceMs ?? 1000;
  const getPickerWindow = (): PickerWindowLike | undefined =>
    options.pickerWindow ?? (typeof window !== 'undefined' ? (window as unknown as PickerWindowLike) : undefined);

  const initialBrowserAdapter =
    client.getAdapter().kind === 'browser'
      ? client.getAdapter()
      : new BrowserAdapter(client.getAdapter());

  let activeHandle: FileSystemFileHandleLike | null = null;
  let pendingConflictHandle: FileSystemFileHandleLike | null = null;
  let debounceTimer: ReturnType<typeof setTimeout> | null = null;
  let writeVersion = 0;
  let writeQueue: Promise<void> = Promise.resolve();
  let initialized = false;

  const listeners = new Set<(state: FileStorageState) => void>();

  let state: FileStorageState = {
    mode: 'browser',
    supported: isFileSystemAccessSupported(getPickerWindow()),
    fileName: null,
    lastSavedAt: null,
    status: 'idle',
    error: null,
    pendingConflict: null,
  };

  const emit = (patch: Partial<FileStorageState>) => {
    state = { ...state, ...patch };
    listeners.forEach((listener) => listener(state));
  };

  const clearDebounce = () => {
    if (debounceTimer !== null) {
      clearTimeout(debounceTimer);
      debounceTimer = null;
    }
  };

  const writeFileAtomic = async (
    handle: FileSystemFileHandleLike,
    targetVersion: number,
  ): Promise<void> => {
    const payload = createBackupPayload(client);
    const json = JSON.stringify(payload, null, 2);

    const writable = await handle.createWritable({ keepExistingData: false });
    try {
      await writable.write(json);
      await writable.close();
    } catch (err) {
      await writable.abort?.(err).catch(() => {});
      throw err;
    }

    const now = getIsoTimestamp();
    await handleStore
      .save({
        handle,
        fileName: handle.name,
        lastSavedAt: now,
      })
      .catch(() => {});

    const hasNewerWrites = writeVersion > targetVersion;
    emit({
      lastSavedAt: now,
      status: hasNewerWrites ? 'saving' : 'saved',
      error: null,
    });
  };

  const enqueueWrite = (): Promise<void> => {
    const handle = activeHandle;
    if (!handle) return Promise.resolve();

    const targetVersion = writeVersion;
    const task = async () => {
      if (!activeHandle || activeHandle !== handle) return;
      emit({ status: 'saving', error: null });
      try {
        await writeFileAtomic(handle, targetVersion);
      } catch (err) {
        const name = getErrorName(err);
        if (name === 'NotAllowedError' || name === 'SecurityError') {
          emit({
            status: 'needs-permission',
            error:
              'File write permission was revoked. Click Reconnect to resume saving to your file.',
          });
          return;
        }
        if (name === 'NotFoundError') {
          emit({
            status: 'error',
            error:
              'The connected file was moved or deleted. Choose a new file or disconnect to keep using browser storage.',
          });
          return;
        }
        emit({
          status: 'error',
          error: getErrorMessage(
            err,
            'Could not write to the connected file. Your data remains safely cached in this browser.',
          ),
        });
      }
    };

    const next = writeQueue.then(task, task);
    writeQueue = next.catch(() => {});
    return next;
  };

  const scheduleDebouncedWrite = () => {
    if (state.mode !== 'file' || !activeHandle) return;
    if (state.status === 'needs-permission') return;

    writeVersion += 1;
    emit({ status: 'saving', error: null });
    clearDebounce();

    debounceTimer = setTimeout(() => {
      debounceTimer = null;
      void enqueueWrite();
    }, debounceMs);
  };

  const fileAdapter = new FileAdapter(initialBrowserAdapter, scheduleDebouncedWrite);

  const attachFileAdapter = () => {
    client.setAdapter(fileAdapter);
  };

  const attachBrowserAdapter = () => {
    client.setAdapter(initialBrowserAdapter);
  };

  const loadFromHandle = async (handle: FileSystemFileHandleLike): Promise<boolean> => {
    try {
      const file = await handle.getFile();
      const text = await file.text();

      if (text.trim().length === 0) {
        // Brand-new empty file -> treat local cache as initial content and write it out
        fileAdapter.setSuppressNotify(true);
        try {
          runMigrations(client);
        } finally {
          fileAdapter.setSuppressNotify(false);
        }
        await enqueueWrite();
        return true;
      }

      const preview = previewImportText(text, client);
      const invalidCount = preview.summaries.filter((s) => !s.valid).length;
      if (invalidCount > 0) {
        throw new Error('Connected file failed schema validation.');
      }

      const prevJson = JSON.stringify(createBackupPayload(client).data);
      fileAdapter.setSuppressNotify(true);
      try {
        applyImport(preview, 'replace', client);
      } finally {
        fileAdapter.setSuppressNotify(false);
      }

      if (preview.validAssets.length > 0 && options.onAssetsImported) {
        await options.onAssetsImported(preview.validAssets, 'replace');
      }

      const nextJson = JSON.stringify(createBackupPayload(client).data);
      const migrationResult = runMigrations(client);
      if (migrationResult.appliedVersions.length > 0 && prevJson !== nextJson) {
        await enqueueWrite();
      } else {
        emit({ status: 'saved', error: null });
      }
      options.onAfterExternalLoad?.();
      return true;
    } catch (err) {
      const name = getErrorName(err);
      if (name === 'NotFoundError') {
        emit({
          status: 'error',
          error:
            'The connected file could not be found (it may have been moved or deleted). Using your browser cache.',
        });
        return false;
      }
      if (name === 'NotAllowedError' || name === 'SecurityError') {
        emit({
          status: 'needs-permission',
          error: 'Permission is needed to access your LifeOS data file.',
        });
        return false;
      }
      emit({
        status: 'error',
        error: `${getErrorMessage(err, 'Unable to read connected file.')} Using your browser cache instead.`,
      });
      return false;
    }
  };

  const initialize = async (): Promise<void> => {
    if (initialized) return;
    initialized = true;

    const supported = isFileSystemAccessSupported(getPickerWindow());
    emit({ supported });

    const stored = await handleStore.load();
    if (!stored) {
      attachBrowserAdapter();
      runMigrations(client);
      return;
    }

    activeHandle = stored.handle;
    attachFileAdapter();
    emit({
      mode: 'file',
      fileName: stored.fileName || stored.handle.name,
      lastSavedAt: stored.lastSavedAt,
      status: 'saving',
      error: null,
    });

    try {
      const perm = stored.handle.queryPermission
        ? await stored.handle.queryPermission({ mode: 'readwrite' })
        : 'granted';

      if (perm !== 'granted') {
        fileAdapter.setSuppressNotify(true);
        try {
          runMigrations(client);
        } finally {
          fileAdapter.setSuppressNotify(false);
        }
        emit({
          status: 'needs-permission',
          error: null,
        });
        return;
      }

      await loadFromHandle(stored.handle);
    } catch (err) {
      fileAdapter.setSuppressNotify(true);
      try {
        runMigrations(client);
      } finally {
        fileAdapter.setSuppressNotify(false);
      }
      emit({
        status: 'needs-permission',
        error: getErrorMessage(err, 'Could not verify file permission on startup.'),
      });
    }
  };

  const connectHandleOverwrite = async (handle: FileSystemFileHandleLike): Promise<void> => {
    clearDebounce();
    activeHandle = handle;
    pendingConflictHandle = null;
    attachFileAdapter();
    emit({
      mode: 'file',
      fileName: handle.name,
      status: 'saving',
      error: null,
      pendingConflict: null,
    });
    writeVersion += 1;
    await enqueueWrite();
  };

  const selectFileHandle = async (handle: FileSystemFileHandleLike): Promise<void> => {
    if (handle.queryPermission && handle.requestPermission) {
      const currentPerm = await handle.queryPermission({ mode: 'readwrite' });
      if (currentPerm !== 'granted') {
        const requested = await handle.requestPermission({ mode: 'readwrite' });
        if (requested !== 'granted') {
          emit({
            error: 'Read/write permission is required to save LifeOS data to this file.',
          });
          return;
        }
      }
    }

    let text = '';
    try {
      const file = await handle.getFile();
      text = await file.text();
    } catch {
      text = '';
    }

    if (text.trim().length > 0) {
      let preview: ImportPreview;
      try {
        preview = previewImportText(text, client);
      } catch (err) {
        emit({
          error: getErrorMessage(
            err,
            'This file already has content that is not a valid LifeOS JSON backup. Pick an empty file or valid LifeOS backup.',
          ),
        });
        return;
      }

      const hasMeaningfulData = Object.keys(preview.validData).some(
        (k) => k !== STORAGE_KEYS.META,
      );
      if (hasMeaningfulData) {
        pendingConflictHandle = handle;
        emit({
          pendingConflict: {
            fileName: handle.name,
            preview,
            schemaVersion: preview.schemaVersion,
            exportedAt: preview.exportedAt,
          },
          error: null,
        });
        return;
      }
    }

    await connectHandleOverwrite(handle);
  };

  const chooseFile = async (): Promise<void> => {
    const win = getPickerWindow();
    if (!win?.showSaveFilePicker) {
      emit({
        supported: false,
        error: 'Not supported in this browser. Use Export and Import for backups.',
      });
      return;
    }

    try {
      const handle = await win.showSaveFilePicker({
        suggestedName: 'lifeos-data.json',
        types: DEFAULT_FILE_PICKER_TYPES,
      });
      await selectFileHandle(handle);
    } catch (err) {
      if (isAbortError(err)) return;
      emit({
        error: getErrorMessage(err, 'Could not open file picker.'),
      });
    }
  };

  const openExistingFile = async (): Promise<void> => {
    const win = getPickerWindow();
    if (!win?.showOpenFilePicker) {
      emit({
        supported: false,
        error: 'Not supported in this browser. Use Export and Import for backups.',
      });
      return;
    }

    try {
      const handles = await win.showOpenFilePicker({
        multiple: false,
        types: DEFAULT_FILE_PICKER_TYPES,
      });
      const handle = handles[0];
      if (!handle) return;
      await selectFileHandle(handle);
    } catch (err) {
      if (isAbortError(err)) return;
      emit({
        error: getErrorMessage(err, 'Could not open file picker.'),
      });
    }
  };

  const resolveConflictLoad = async (): Promise<void> => {
    const handle = pendingConflictHandle;
    const conflict = state.pendingConflict;
    if (!handle || !conflict) return;

    triggerSafetyBackupDownload(client);

    clearDebounce();
    activeHandle = handle;
    pendingConflictHandle = null;
    attachFileAdapter();

    fileAdapter.setSuppressNotify(true);
    try {
      applyImport(conflict.preview, 'replace', client);
    } finally {
      fileAdapter.setSuppressNotify(false);
    }

    if (conflict.preview.validAssets.length > 0 && options.onAssetsImported) {
      await options.onAssetsImported(conflict.preview.validAssets, 'replace');
    }

    const now = getIsoTimestamp();
    await handleStore
      .save({
        handle,
        fileName: handle.name,
        lastSavedAt: now,
      })
      .catch(() => {});

    emit({
      mode: 'file',
      fileName: handle.name,
      lastSavedAt: now,
      status: 'saved',
      error: null,
      pendingConflict: null,
    });
    options.onAfterExternalLoad?.();
  };

  const resolveConflictOverwrite = async (): Promise<void> => {
    const handle = pendingConflictHandle;
    if (!handle) return;
    await connectHandleOverwrite(handle);
  };

  const cancelConflict = (): void => {
    pendingConflictHandle = null;
    emit({ pendingConflict: null });
  };

  const reconnect = async (): Promise<boolean> => {
    const stored = activeHandle ? null : await handleStore.load();
    const handle = activeHandle ?? stored?.handle ?? null;
    if (!handle) {
      emit({
        mode: 'browser',
        status: 'idle',
        error: 'No file handle found to reconnect.',
      });
      return false;
    }

    activeHandle = handle;
    attachFileAdapter();

    try {
      const perm = handle.requestPermission
        ? await handle.requestPermission({ mode: 'readwrite' })
        : 'granted';

      if (perm !== 'granted') {
        emit({
          status: 'needs-permission',
          error: 'File permission was not granted.',
        });
        return false;
      }

      emit({ status: 'saving', error: null });
      return await loadFromHandle(handle);
    } catch (err) {
      emit({
        status: 'needs-permission',
        error: getErrorMessage(err, 'Permission request failed.'),
      });
      return false;
    }
  };

  const saveNow = async (): Promise<void> => {
    if (state.mode !== 'file' || !activeHandle) return;
    clearDebounce();
    writeVersion += 1;
    await enqueueWrite();
  };

  const disconnect = async (): Promise<void> => {
    clearDebounce();
    await writeQueue.catch(() => {});
    activeHandle = null;
    pendingConflictHandle = null;
    attachBrowserAdapter();
    await handleStore.clear();
    emit({
      mode: 'browser',
      fileName: null,
      lastSavedAt: null,
      status: 'idle',
      error: null,
      pendingConflict: null,
    });
  };

  return {
    getState: () => state,
    subscribe: (listener) => {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
    initialize,
    chooseFile,
    openExistingFile,
    selectFileHandle,
    resolveConflictLoad,
    resolveConflictOverwrite,
    cancelConflict,
    reconnect,
    saveNow,
    disconnect,
  };
}
