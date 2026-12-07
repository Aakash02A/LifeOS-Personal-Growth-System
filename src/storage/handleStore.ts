const HANDLE_DB_NAME = 'lifeos-storage-handles';
const HANDLE_DB_VERSION = 1;
const HANDLE_STORE_NAME = 'handles';
const PRIMARY_HANDLE_KEY = 'primary-file';

export type FilePermissionState = 'granted' | 'denied' | 'prompt';

export interface FileSystemWritableStreamLike {
  write(data: string | Blob | ArrayBufferView | ArrayBuffer): Promise<void>;
  close(): Promise<void>;
  abort?(reason?: unknown): Promise<void>;
}

export interface FileSystemFileHandleLike {
  readonly kind?: 'file';
  readonly name: string;
  getFile(): Promise<File>;
  createWritable(options?: { keepExistingData?: boolean }): Promise<FileSystemWritableStreamLike>;
  queryPermission?(descriptor?: { mode?: 'read' | 'readwrite' }): Promise<FilePermissionState>;
  requestPermission?(descriptor?: { mode?: 'read' | 'readwrite' }): Promise<FilePermissionState>;
}

export interface StoredHandleRecord {
  handle: FileSystemFileHandleLike;
  fileName: string;
  lastSavedAt: string | null;
}

export interface HandleStore {
  load(): Promise<StoredHandleRecord | null>;
  save(record: StoredHandleRecord): Promise<void>;
  clear(): Promise<void>;
}

function openHandleDb(idbFactory: IDBFactory): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = idbFactory.open(HANDLE_DB_NAME, HANDLE_DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(HANDLE_STORE_NAME)) {
        db.createObjectStore(HANDLE_STORE_NAME);
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error ?? new Error('Failed to open file handle store'));
  });
}

export function createIndexedDbHandleStore(
  idbFactory: IDBFactory | undefined = typeof indexedDB !== 'undefined' ? indexedDB : undefined,
): HandleStore {
  return {
    async load(): Promise<StoredHandleRecord | null> {
      if (!idbFactory) return null;
      let db: IDBDatabase | null = null;
      try {
        db = await openHandleDb(idbFactory);
        return await new Promise((resolve, reject) => {
          const tx = db!.transaction(HANDLE_STORE_NAME, 'readonly');
          const store = tx.objectStore(HANDLE_STORE_NAME);
          const req = store.get(PRIMARY_HANDLE_KEY);
          req.onsuccess = () => {
            const val = req.result as StoredHandleRecord | undefined;
            resolve(val && val.handle ? val : null);
          };
          req.onerror = () => reject(req.error ?? new Error('Failed to read file handle'));
        });
      } catch {
        return null;
      } finally {
        db?.close();
      }
    },

    async save(record: StoredHandleRecord): Promise<void> {
      if (!idbFactory) {
        throw new Error('IndexedDB is not available to store file handle.');
      }
      const db = await openHandleDb(idbFactory);
      try {
        await new Promise<void>((resolve, reject) => {
          const tx = db.transaction(HANDLE_STORE_NAME, 'readwrite');
          const store = tx.objectStore(HANDLE_STORE_NAME);
          store.put(record, PRIMARY_HANDLE_KEY);
          tx.oncomplete = () => resolve();
          tx.onerror = () => reject(tx.error ?? new Error('Failed to save file handle'));
          tx.onabort = () => reject(tx.error ?? new Error('Saving file handle was aborted'));
        });
      } finally {
        db.close();
      }
    },

    async clear(): Promise<void> {
      if (!idbFactory) return;
      let db: IDBDatabase | null = null;
      try {
        db = await openHandleDb(idbFactory);
        await new Promise<void>((resolve, reject) => {
          const tx = db!.transaction(HANDLE_STORE_NAME, 'readwrite');
          const store = tx.objectStore(HANDLE_STORE_NAME);
          store.delete(PRIMARY_HANDLE_KEY);
          tx.oncomplete = () => resolve();
          tx.onerror = () => reject(tx.error ?? new Error('Failed to clear file handle'));
        });
      } catch {
        // Ignore cleanup failures cleanly
      } finally {
        db?.close();
      }
    },
  };
}

export function createMemoryHandleStore(): HandleStore {
  let current: StoredHandleRecord | null = null;
  return {
    async load() {
      return current;
    },
    async save(record) {
      current = record;
    },
    async clear() {
      current = null;
    },
  };
}
