import type { ExportedAsset, ImportMode } from '../types/storage';
import { getIsoTimestamp } from '../utils/date';
import { generateId } from '../utils/id';

export const ASSET_DB_NAME = 'lifeos-assets';
export const ASSET_DB_VERSION = 1;
export const ASSET_STORE_NAME = 'assets';
export const MAX_IMAGE_FILE_BYTES = 10 * 1024 * 1024;
export const MAX_IMAGE_WIDTH_PX = 1600;
export const IMAGE_COMPRESSION_QUALITY = 0.82;
export const SMALL_GIF_MAX_BYTES = 4 * 1024 * 1024;

export const ALLOWED_IMAGE_MIME_TYPES = [
  'image/png',
  'image/jpeg',
  'image/webp',
  'image/gif',
] as const;

export interface AssetRecord {
  id: string;
  docId: string;
  blob: Blob;
  mimeType: string;
  width: number;
  height: number;
  sizeBytes: number;
  createdAt: string;
}

export interface ResizedImageResult {
  blob: Blob;
  mimeType: string;
  width: number;
  height: number;
}

export class AssetStorageError extends Error {
  readonly code: 'INVALID_TYPE' | 'FILE_TOO_LARGE' | 'QUOTA_EXCEEDED' | 'UNAVAILABLE' | 'DECODE_FAILED';

  constructor(
    code: 'INVALID_TYPE' | 'FILE_TOO_LARGE' | 'QUOTA_EXCEEDED' | 'UNAVAILABLE' | 'DECODE_FAILED',
    message: string,
  ) {
    super(message);
    this.name = 'AssetStorageError';
    this.code = code;
  }
}

let persistRequested = false;

export async function requestPersistentStorageOnce(): Promise<boolean> {
  if (persistRequested) return false;
  persistRequested = true;
  try {
    if (
      typeof navigator !== 'undefined' &&
      navigator.storage &&
      typeof navigator.storage.persist === 'function'
    ) {
      return await navigator.storage.persist();
    }
  } catch {
    // Ignore silently when storage persistence is unsupported or rejected
  }
  return false;
}

export function validateImageFile(file: { type: string; size: number }): void {
  const mime = file.type.toLowerCase();
  if (!ALLOWED_IMAGE_MIME_TYPES.includes(mime as (typeof ALLOWED_IMAGE_MIME_TYPES)[number])) {
    throw new AssetStorageError(
      'INVALID_TYPE',
      'Only PNG, JPEG, WebP, and GIF images are supported.',
    );
  }
  if (file.size > MAX_IMAGE_FILE_BYTES) {
    throw new AssetStorageError(
      'FILE_TOO_LARGE',
      'Image exceeds the 10 MB limit. Please choose a smaller image.',
    );
  }
}

export function computeResizedDimensions(
  width: number,
  height: number,
  maxWidth: number = MAX_IMAGE_WIDTH_PX,
): { width: number; height: number } {
  if (width <= 0 || height <= 0) {
    return { width: 0, height: 0 };
  }
  if (width <= maxWidth) {
    return { width: Math.round(width), height: Math.round(height) };
  }
  const scale = maxWidth / width;
  return {
    width: maxWidth,
    height: Math.max(1, Math.round(height * scale)),
  };
}

function loadHtmlImageFromBlob(blob: Blob): Promise<{
  image: HTMLImageElement;
  width: number;
  height: number;
  cleanup: () => void;
}> {
  return new Promise((resolve, reject) => {
    if (typeof Image === 'undefined' || typeof URL === 'undefined') {
      reject(new AssetStorageError('DECODE_FAILED', 'Image decoding is not available.'));
      return;
    }
    const url = URL.createObjectURL(blob);
    const img = new Image();
    img.onload = () => {
      resolve({
        image: img,
        width: img.naturalWidth || img.width,
        height: img.naturalHeight || img.height,
        cleanup: () => URL.revokeObjectURL(url),
      });
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new AssetStorageError('DECODE_FAILED', 'Could not decode image file.'));
    };
    img.src = url;
  });
}

function canvasToBlobPromise(
  canvas: HTMLCanvasElement,
  type: string,
  quality: number,
): Promise<Blob | null> {
  return new Promise((resolve) => {
    canvas.toBlob((result) => resolve(result), type, quality);
  });
}

export async function resizeImageFile(file: Blob): Promise<ResizedImageResult> {
  validateImageFile({ type: file.type, size: file.size });

  const mime = file.type.toLowerCase();

  // Keep small GIFs intact to preserve animation frames
  if (mime === 'image/gif' && file.size <= SMALL_GIF_MAX_BYTES) {
    let width = 0;
    let height = 0;
    try {
      const loaded = await loadHtmlImageFromBlob(file);
      width = loaded.width;
      height = loaded.height;
      loaded.cleanup();
    } catch {
      // Dimensions stay 0 if image element is unavailable (e.g. non-DOM test env)
    }
    return { blob: file, mimeType: 'image/gif', width, height };
  }

  if (typeof document === 'undefined') {
    throw new AssetStorageError(
      'UNAVAILABLE',
      'Canvas image processing is unavailable in this environment.',
    );
  }

  const loaded = await loadHtmlImageFromBlob(file);
  try {
    const target = computeResizedDimensions(loaded.width, loaded.height, MAX_IMAGE_WIDTH_PX);
    const canvas = document.createElement('canvas');
    canvas.width = target.width || loaded.width;
    canvas.height = target.height || loaded.height;

    const ctx = canvas.getContext('2d');
    if (!ctx) {
      throw new AssetStorageError('DECODE_FAILED', 'Canvas 2D context unavailable.');
    }

    ctx.drawImage(loaded.image, 0, 0, canvas.width, canvas.height);

    let outputBlob = await canvasToBlobPromise(
      canvas,
      'image/webp',
      IMAGE_COMPRESSION_QUALITY,
    );
    if (!outputBlob || outputBlob.type !== 'image/webp') {
      outputBlob = await canvasToBlobPromise(
        canvas,
        'image/jpeg',
        IMAGE_COMPRESSION_QUALITY,
      );
    }

    if (!outputBlob) {
      throw new AssetStorageError('DECODE_FAILED', 'Failed to encode compressed image.');
    }

    return {
      blob: outputBlob,
      mimeType: outputBlob.type || 'image/jpeg',
      width: canvas.width,
      height: canvas.height,
    };
  } finally {
    loaded.cleanup();
  }
}

export async function blobToBase64(blob: Blob): Promise<string> {
  const buffer = await blob.arrayBuffer();
  const bytes = new Uint8Array(buffer);
  const chunkSize = 0x8000;
  let binary = '';
  for (let i = 0; i < bytes.length; i += chunkSize) {
    const slice = bytes.subarray(i, i + chunkSize);
    binary += String.fromCharCode(...slice);
  }
  return btoa(binary);
}

export function base64ToBlob(base64: string, mimeType: string): Blob {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  return new Blob([bytes], { type: mimeType });
}

function mapIdbError(err: unknown, fallbackMessage: string): AssetStorageError {
  if (err instanceof AssetStorageError) return err;
  const name =
    err && typeof err === 'object' && 'name' in err
      ? String((err as { name: unknown }).name)
      : '';
  if (name === 'QuotaExceededError') {
    return new AssetStorageError(
      'QUOTA_EXCEEDED',
      'Browser image storage quota is full. Delete unused images or export a backup before adding more.',
    );
  }
  const msg = err instanceof Error && err.message ? err.message : fallbackMessage;
  return new AssetStorageError('UNAVAILABLE', msg);
}

function openAssetDb(idbFactory: IDBFactory): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = idbFactory.open(ASSET_DB_NAME, ASSET_DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(ASSET_STORE_NAME)) {
        const store = db.createObjectStore(ASSET_STORE_NAME, { keyPath: 'id' });
        store.createIndex('docId', 'docId', { unique: false });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () =>
      reject(mapIdbError(req.error, 'Could not open local image store (IndexedDB).'));
  });
}

export interface AssetStoreDeps {
  idbFactory?: IDBFactory;
  resizeFn?: (file: Blob) => Promise<ResizedImageResult>;
  createObjectURL?: (blob: Blob) => string;
}

export interface AssetStore {
  add(docId: string, file: Blob): Promise<AssetRecord>;
  getRecord(id: string): Promise<AssetRecord | null>;
  getUrl(id: string): Promise<string | null>;
  delete(id: string): Promise<void>;
  deleteByDoc(docId: string): Promise<void>;
  exportAll(): Promise<ExportedAsset[]>;
  importAll(assets: ExportedAsset[], mode: ImportMode): Promise<void>;
  count(): Promise<number>;
  clearAll(): Promise<void>;
}

export function createAssetStore(deps: AssetStoreDeps = {}): AssetStore {
  const getIdb = (): IDBFactory => {
    const factory =
      deps.idbFactory ?? (typeof indexedDB !== 'undefined' ? indexedDB : undefined);
    if (!factory) {
      throw new AssetStorageError(
        'UNAVAILABLE',
        'IndexedDB is unavailable in this browser. Images cannot be stored locally.',
      );
    }
    return factory;
  };

  const resizeFn = deps.resizeFn ?? resizeImageFile;
  const createUrl =
    deps.createObjectURL ??
    ((blob: Blob) => {
      if (typeof URL === 'undefined' || typeof URL.createObjectURL !== 'function') {
        throw new AssetStorageError('UNAVAILABLE', 'Object URL creation unavailable.');
      }
      return URL.createObjectURL(blob);
    });

  const withDb = async <T>(
    mode: IDBTransactionMode,
    run: (store: IDBObjectStore) => Promise<T>,
  ): Promise<T> => {
    let db: IDBDatabase;
    try {
      db = await openAssetDb(getIdb());
    } catch (err) {
      throw mapIdbError(err, 'IndexedDB is unavailable.');
    }

    try {
      const tx = db.transaction(ASSET_STORE_NAME, mode);
      const store = tx.objectStore(ASSET_STORE_NAME);
      const txDone = new Promise<void>((resolve, reject) => {
        tx.oncomplete = () => resolve();
        tx.onerror = () => reject(mapIdbError(tx.error, 'IndexedDB transaction failed.'));
        tx.onabort = () => reject(mapIdbError(tx.error, 'IndexedDB transaction aborted.'));
      });
      const result = await run(store);
      await txDone;
      return result;
    } catch (err) {
      throw mapIdbError(err, 'IndexedDB operation failed.');
    } finally {
      db.close();
    }
  };

  const add = async (docId: string, file: Blob): Promise<AssetRecord> => {
    validateImageFile({ type: file.type, size: file.size });
    const resized = await resizeFn(file);
    const record: AssetRecord = {
      id: generateId(),
      docId,
      blob: resized.blob,
      mimeType: resized.mimeType,
      width: resized.width,
      height: resized.height,
      sizeBytes: resized.blob.size,
      createdAt: getIsoTimestamp(),
    };

    await withDb('readwrite', (store) => {
      return new Promise<void>((resolve, reject) => {
        const req = store.put(record);
        req.onsuccess = () => resolve();
        req.onerror = () => reject(mapIdbError(req.error, 'Failed to store image.'));
      });
    });

    return record;
  };

  const getRecord = async (id: string): Promise<AssetRecord | null> => {
    try {
      return await withDb('readonly', (store) => {
        return new Promise<AssetRecord | null>((resolve, reject) => {
          const req = store.get(id);
          req.onsuccess = () => resolve((req.result as AssetRecord | undefined) ?? null);
          req.onerror = () => reject(mapIdbError(req.error, 'Failed to load image.'));
        });
      });
    } catch {
      return null;
    }
  };

  const getUrl = async (id: string): Promise<string | null> => {
    const record = await getRecord(id);
    if (!record || !record.blob) return null;
    return createUrl(record.blob);
  };

  const remove = async (id: string): Promise<void> => {
    await withDb('readwrite', (store) => {
      return new Promise<void>((resolve, reject) => {
        const req = store.delete(id);
        req.onsuccess = () => resolve();
        req.onerror = () => reject(mapIdbError(req.error, 'Failed to delete image.'));
      });
    });
  };

  const deleteByDoc = async (docId: string): Promise<void> => {
    await withDb('readwrite', (store) => {
      return new Promise<void>((resolve, reject) => {
        const index = store.index('docId');
        const req = index.getAllKeys(docId);
        req.onsuccess = () => {
          const keys = req.result as IDBValidKey[];
          if (!keys || keys.length === 0) {
            resolve();
            return;
          }
          let pending = keys.length;
          for (const key of keys) {
            const delReq = store.delete(key);
            delReq.onsuccess = () => {
              pending -= 1;
              if (pending === 0) resolve();
            };
            delReq.onerror = () =>
              reject(mapIdbError(delReq.error, 'Failed to delete document images.'));
          }
        };
        req.onerror = () => reject(mapIdbError(req.error, 'Failed to query document images.'));
      });
    });
  };

  const getAllRecords = async (): Promise<AssetRecord[]> => {
    try {
      return await withDb('readonly', (store) => {
        return new Promise<AssetRecord[]>((resolve, reject) => {
          const req = store.getAll();
          req.onsuccess = () => resolve((req.result as AssetRecord[]) ?? []);
          req.onerror = () => reject(mapIdbError(req.error, 'Failed to export images.'));
        });
      });
    } catch (err) {
      if (err instanceof AssetStorageError && err.code === 'UNAVAILABLE') {
        return [];
      }
      throw err;
    }
  };

  const exportAll = async (): Promise<ExportedAsset[]> => {
    const records = await getAllRecords();
    const exported: ExportedAsset[] = [];
    for (const rec of records) {
      const dataBase64 = await blobToBase64(rec.blob);
      exported.push({
        id: rec.id,
        docId: rec.docId,
        mimeType: rec.mimeType,
        width: rec.width,
        height: rec.height,
        sizeBytes: rec.sizeBytes,
        createdAt: rec.createdAt,
        dataBase64,
      });
    }
    return exported;
  };

  const importAll = async (assets: ExportedAsset[], mode: ImportMode): Promise<void> => {
    if (mode === 'replace') {
      await clearAll();
    }
    if (assets.length === 0) return;

    await withDb('readwrite', (store) => {
      return new Promise<void>((resolve, reject) => {
        let pending = assets.length;
        for (const item of assets) {
          const blob = base64ToBlob(item.dataBase64, item.mimeType);
          const rec: AssetRecord = {
            id: item.id,
            docId: item.docId,
            blob,
            mimeType: item.mimeType,
            width: item.width,
            height: item.height,
            sizeBytes: blob.size || item.sizeBytes,
            createdAt: item.createdAt,
          };
          const req = store.put(rec);
          req.onsuccess = () => {
            pending -= 1;
            if (pending === 0) resolve();
          };
          req.onerror = () => reject(mapIdbError(req.error, 'Failed to import image asset.'));
        }
      });
    });
  };

  const count = async (): Promise<number> => {
    try {
      return await withDb('readonly', (store) => {
        return new Promise<number>((resolve, reject) => {
          const req = store.count();
          req.onsuccess = () => resolve(req.result ?? 0);
          req.onerror = () => reject(mapIdbError(req.error, 'Failed to count images.'));
        });
      });
    } catch {
      return 0;
    }
  };

  const clearAll = async (): Promise<void> => {
    try {
      await withDb('readwrite', (store) => {
        return new Promise<void>((resolve, reject) => {
          const req = store.clear();
          req.onsuccess = () => resolve();
          req.onerror = () => reject(mapIdbError(req.error, 'Failed to clear images.'));
        });
      });
    } catch (err) {
      if (err instanceof AssetStorageError && err.code === 'UNAVAILABLE') {
        return;
      }
      throw err;
    }
  };

  return {
    add,
    getRecord,
    getUrl,
    delete: remove,
    deleteByDoc,
    exportAll,
    importAll,
    count,
    clearAll,
  };
}

export const assetStore = createAssetStore();
