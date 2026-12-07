import type { z } from 'zod';
import type { CorruptedEntry, StorageKey } from '../types/storage';
import { getIsoTimestamp } from '../utils/date';
import { BrowserAdapter, type StorageAdapter } from './adapters';
import { STORAGE_PREFIX } from './keys';

export interface StorageBackend {
  readonly length: number;
  key(index: number): string | null;
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

export class StorageValidationError extends Error {
  readonly key: StorageKey;

  constructor(key: StorageKey, message: string) {
    super(`Validation failed for "${key}": ${message}`);
    this.name = 'StorageValidationError';
    this.key = key;
  }
}

export function createMemoryStorageBackend(): StorageBackend {
  const store = new Map<string, string>();
  return {
    get length() {
      return store.size;
    },
    key(index: number) {
      const keys = Array.from(store.keys());
      return keys[index] ?? null;
    },
    getItem(key: string) {
      return store.has(key) ? (store.get(key) ?? null) : null;
    },
    setItem(key: string, value: string) {
      store.set(key, value);
    },
    removeItem(key: string) {
      store.delete(key);
    },
  };
}

function resolveDefaultBackend(): StorageBackend {
  if (typeof window !== 'undefined' && typeof window.localStorage !== 'undefined') {
    return window.localStorage;
  }
  return createMemoryStorageBackend();
}

export interface StorageReadResult<T> {
  data: T;
  corrupted: boolean;
  error?: string;
}

type CorruptionListener = (entries: CorruptedEntry[]) => void;

export interface StorageClient {
  get<T>(key: StorageKey, schema: z.ZodType<T>, fallback: T): T;
  readResult<T>(key: StorageKey, schema: z.ZodType<T>, fallback: T): StorageReadResult<T>;
  set<T>(key: StorageKey, schema: z.ZodType<T>, value: T): T;
  update<T>(
    key: StorageKey,
    schema: z.ZodType<T>,
    fallback: T,
    updater: (current: T) => T,
  ): T;
  remove(key: StorageKey): void;
  hasKey(key: StorageKey): boolean;
  getRaw(key: StorageKey): string | null;
  listKeys(): StorageKey[];
  getCorruptedEntries(): CorruptedEntry[];
  clearCorruption(key: StorageKey): void;
  resetCorruptedKey<T>(key: StorageKey, schema: z.ZodType<T>, fallback: T): T;
  clearAllLifeosKeys(): void;
  subscribeCorruption(listener: CorruptionListener): () => void;
  setAdapter(adapter: StorageAdapter): void;
  getAdapter(): StorageAdapter;
}

export function createStorageClient(
  backend: StorageBackend | StorageAdapter = resolveDefaultBackend(),
): StorageClient {
  let activeAdapter: StorageAdapter =
    'kind' in backend ? backend : new BrowserAdapter(backend);
  const corruptedMap = new Map<StorageKey, CorruptedEntry>();
  const listeners = new Set<CorruptionListener>();

  const notify = () => {
    const snapshot = Array.from(corruptedMap.values());
    listeners.forEach((listener) => listener(snapshot));
  };

  const recordCorruption = (key: StorageKey, rawValue: string, error: string) => {
    corruptedMap.set(key, {
      key,
      rawValue,
      error,
      detectedAt: getIsoTimestamp(),
    });
    notify();
  };

  const clearCorruption = (key: StorageKey) => {
    if (corruptedMap.delete(key)) {
      notify();
    }
  };

  const readResult = <T>(
    key: StorageKey,
    schema: z.ZodType<T>,
    fallback: T,
  ): StorageReadResult<T> => {
    let raw: string | null = null;
    try {
      raw = activeAdapter.getItem(key);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Unable to access localStorage';
      recordCorruption(key, '', message);
      return { data: fallback, corrupted: true, error: message };
    }

    if (raw === null) {
      clearCorruption(key);
      return { data: fallback, corrupted: false };
    }

    let parsed: unknown;
    try {
      parsed = JSON.parse(raw);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Malformed JSON';
      recordCorruption(key, raw, message);
      return { data: fallback, corrupted: true, error: message };
    }

    const validation = schema.safeParse(parsed);
    if (!validation.success) {
      const message = validation.error.issues
        .map((issue) => `${issue.path.join('.') || 'root'}: ${issue.message}`)
        .join('; ');
      recordCorruption(key, raw, message);
      return { data: fallback, corrupted: true, error: message };
    }

    clearCorruption(key);
    return { data: validation.data, corrupted: false };
  };

  const get = <T>(key: StorageKey, schema: z.ZodType<T>, fallback: T): T => {
    return readResult(key, schema, fallback).data;
  };

  const set = <T>(key: StorageKey, schema: z.ZodType<T>, value: T): T => {
    const validation = schema.safeParse(value);
    if (!validation.success) {
      const message = validation.error.issues
        .map((issue) => `${issue.path.join('.') || 'root'}: ${issue.message}`)
        .join('; ');
      throw new StorageValidationError(key, message);
    }

    activeAdapter.setItem(key, JSON.stringify(validation.data));
    clearCorruption(key);
    return validation.data;
  };

  const update = <T>(
    key: StorageKey,
    schema: z.ZodType<T>,
    fallback: T,
    updater: (current: T) => T,
  ): T => {
    const current = get(key, schema, fallback);
    const next = updater(current);
    return set(key, schema, next);
  };

  const remove = (key: StorageKey) => {
    activeAdapter.removeItem(key);
    clearCorruption(key);
  };

  const hasKey = (key: StorageKey): boolean => {
    return activeAdapter.getItem(key) !== null;
  };

  const getRaw = (key: StorageKey): string | null => {
    return activeAdapter.getItem(key);
  };

  const listKeys = (): StorageKey[] => {
    const keys: StorageKey[] = [];
    for (let i = 0; i < activeAdapter.length; i += 1) {
      const key = activeAdapter.key(i);
      if (key && key.startsWith(STORAGE_PREFIX)) {
        keys.push(key as StorageKey);
      }
    }
    return keys.sort();
  };

  const getCorruptedEntries = (): CorruptedEntry[] => {
    return Array.from(corruptedMap.values());
  };

  const resetCorruptedKey = <T>(key: StorageKey, schema: z.ZodType<T>, fallback: T): T => {
    return set(key, schema, fallback);
  };

  const clearAllLifeosKeys = () => {
    const keys = listKeys();
    keys.forEach((key) => {
      activeAdapter.removeItem(key);
    });
    corruptedMap.clear();
    notify();
  };

  const subscribeCorruption = (listener: CorruptionListener) => {
    listeners.add(listener);
    return () => {
      listeners.delete(listener);
    };
  };

  const setAdapter = (adapter: StorageAdapter) => {
    activeAdapter = adapter;
  };

  const getAdapter = () => activeAdapter;

  return {
    get,
    readResult,
    set,
    update,
    remove,
    hasKey,
    getRaw,
    listKeys,
    getCorruptedEntries,
    clearCorruption,
    resetCorruptedKey,
    clearAllLifeosKeys,
    subscribeCorruption,
    setAdapter,
    getAdapter,
  };
}

export const storageClient = createStorageClient();
