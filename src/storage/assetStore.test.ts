import { describe, expect, it } from 'vitest';
import {
  AssetStorageError,
  MAX_IMAGE_FILE_BYTES,
  STORAGE_KEYS,
  applyImportWithAssets,
  computeResizedDimensions,
  createAssetStore,
  createFullBackupPayload,
  createMemoryStorageBackend,
  createStorageClient,
  previewImportText,
  resizeImageFile,
  runMigrations,
  validateImageFile,
} from './index';
import { docsArraySchema } from '../modules/docs/schemas';
import { generateId } from '../utils/id';

/**
 * Minimal in-memory IDBFactory mock sufficient to test assetStore in Node/Vitest.
 */
function createMockIdbFactory(): IDBFactory {
  const stores = new Map<string, Map<string, unknown>>();

  const makeReq = <T>(executor: (req: { result: T; error: Error | null; onsuccess: (() => void) | null; onerror: (() => void) | null }) => void) => {
    const req = {
      result: undefined as unknown as T,
      error: null as Error | null,
      onsuccess: null as (() => void) | null,
      onerror: null as (() => void) | null,
    };
    queueMicrotask(() => executor(req));
    return req as unknown as IDBRequest<T>;
  };

  return {
    open(name: string) {
      if (!stores.has(name)) {
        stores.set(name, new Map());
      }
      const dataMap = stores.get(name)!;
      const openReq: {
        result: IDBDatabase | null;
        error: Error | null;
        onupgradeneeded: (() => void) | null;
        onsuccess: (() => void) | null;
        onerror: (() => void) | null;
      } = {
        result: null,
        error: null,
        onupgradeneeded: null,
        onsuccess: null,
        onerror: null,
      };

      const dbLike = {
        objectStoreNames: {
          contains: () => true,
        },
        createObjectStore() {
          return {
            createIndex() {},
          };
        },
        transaction() {
          const tx: {
            oncomplete: (() => void) | null;
            onerror: (() => void) | null;
            onabort: (() => void) | null;
            objectStore: () => unknown;
          } = {
            oncomplete: null,
            onerror: null,
            onabort: null,
            objectStore() {
              const finishTx = () => {
                queueMicrotask(() => {
                  tx.oncomplete?.();
                });
              };
              return {
                put(record: { id: string }) {
                  return makeReq<IDBValidKey>((req) => {
                    dataMap.set(record.id, record);
                    req.result = record.id;
                    req.onsuccess?.();
                    finishTx();
                  });
                },
                get(id: string) {
                  return makeReq<unknown>((req) => {
                    req.result = dataMap.get(id);
                    req.onsuccess?.();
                    finishTx();
                  });
                },
                delete(id: string) {
                  return makeReq<undefined>((req) => {
                    dataMap.delete(id);
                    req.result = undefined;
                    req.onsuccess?.();
                    finishTx();
                  });
                },
                getAll() {
                  return makeReq<unknown[]>((req) => {
                    req.result = Array.from(dataMap.values());
                    req.onsuccess?.();
                    finishTx();
                  });
                },
                count() {
                  return makeReq<number>((req) => {
                    req.result = dataMap.size;
                    req.onsuccess?.();
                    finishTx();
                  });
                },
                clear() {
                  return makeReq<undefined>((req) => {
                    dataMap.clear();
                    req.result = undefined;
                    req.onsuccess?.();
                    finishTx();
                  });
                },
                index(indexName: string) {
                  return {
                    getAllKeys(keyVal: string) {
                      return makeReq<IDBValidKey[]>((req) => {
                        const keys: string[] = [];
                        for (const [id, rec] of dataMap.entries()) {
                          if ((rec as Record<string, unknown>)[indexName] === keyVal) {
                            keys.push(id);
                          }
                        }
                        req.result = keys;
                        req.onsuccess?.();
                      });
                    },
                  };
                },
              };
            },
          };
          return tx;
        },
        close() {},
      } as unknown as IDBDatabase;

      queueMicrotask(() => {
        openReq.result = dbLike;
        openReq.onupgradeneeded?.();
        openReq.onsuccess?.();
      });

      return openReq as unknown as IDBOpenDBRequest;
    },
  } as unknown as IDBFactory;
}

describe('assetStore & image backup integration', () => {
  it('validates allowed image types and 10 MB size limit', () => {
    expect(() => validateImageFile({ type: 'image/png', size: 1024 })).not.toThrow();
    expect(() => validateImageFile({ type: 'image/jpeg', size: 1024 })).not.toThrow();
    expect(() => validateImageFile({ type: 'image/webp', size: 1024 })).not.toThrow();
    expect(() => validateImageFile({ type: 'image/gif', size: 1024 })).not.toThrow();

    expect(() => validateImageFile({ type: 'image/svg+xml', size: 500 })).toThrow(
      AssetStorageError,
    );
    expect(() =>
      validateImageFile({ type: 'image/png', size: MAX_IMAGE_FILE_BYTES + 1 }),
    ).toThrow(/10 MB/i);
  });

  it('computes resized dimensions capped at 1600 px width while keeping aspect ratio', () => {
    expect(computeResizedDimensions(3200, 1600, 1600)).toEqual({
      width: 1600,
      height: 800,
    });
    expect(computeResizedDimensions(800, 600, 1600)).toEqual({
      width: 800,
      height: 600,
    });
  });

  it('keeps small GIF blobs intact without re-encoding', async () => {
    const gifBlob = new Blob([new Uint8Array([71, 73, 70, 56])], { type: 'image/gif' });
    const result = await resizeImageFile(gifBlob);
    expect(result.mimeType).toBe('image/gif');
    expect(result.blob).toBe(gifBlob);
  });

  it('supports add, getUrl, delete, deleteByDoc, and backup round-trip with & without images', async () => {
    const idbFactory = createMockIdbFactory();
    const store = createAssetStore({
      idbFactory,
      createObjectURL: (blob) => `blob:mock-${blob.size}`,
      resizeFn: async (file) => ({
        blob: new Blob([await file.arrayBuffer()], { type: 'image/webp' }),
        mimeType: 'image/webp',
        width: 1200,
        height: 800,
      }),
    });

    const doc1 = generateId();
    const doc2 = generateId();
    const pngBlob = new Blob([new Uint8Array([1, 2, 3, 4])], { type: 'image/png' });

    const asset1 = await store.add(doc1, pngBlob);
    const asset2 = await store.add(doc1, pngBlob);
    const asset3 = await store.add(doc2, pngBlob);

    expect(await store.count()).toBe(3);
    expect(await store.getUrl(asset1.id)).toBe('blob:mock-4');
    expect(await store.getUrl('missing-id')).toBeNull();

    // Delete single asset
    await store.delete(asset2.id);
    expect(await store.count()).toBe(2);

    // Export full backup including base64 assets
    const sourceClient = createStorageClient(createMemoryStorageBackend());
    runMigrations(sourceClient);
    const now = '2026-12-06T12:00:00.000Z';
    sourceClient.set(STORAGE_KEYS.DOCS, docsArraySchema, [
      {
        id: doc1,
        title: 'Skincare Guide',
        categoryId: 'd0c00000-0000-4000-8000-000000000001',
        content: `![routine](asset:${asset1.id})`,
        isFavourite: true,
        createdAt: now,
        updatedAt: now,
      },
    ]);

    const backup = await createFullBackupPayload(sourceClient, store);
    expect(backup.assets).toHaveLength(2);
    expect(backup.assets?.[0]?.dataBase64.length).toBeGreaterThan(0);

    // Delete doc1 images via deleteByDoc
    await store.deleteByDoc(doc1);
    expect(await store.count()).toBe(1);
    expect(await store.getUrl(asset1.id)).toBeNull();
    expect(await store.getUrl(asset3.id)).toBe('blob:mock-4');

    // Restore backup with images into fresh target store & client
    const targetIdb = createMockIdbFactory();
    const targetStore = createAssetStore({
      idbFactory: targetIdb,
      createObjectURL: (blob) => `blob:restored-${blob.size}`,
    });
    const targetClient = createStorageClient(createMemoryStorageBackend());
    runMigrations(targetClient);

    const preview = previewImportText(JSON.stringify(backup), targetClient);
    expect(preview.validAssets).toHaveLength(2);
    await applyImportWithAssets(preview, 'replace', targetClient, targetStore);

    expect(await targetStore.count()).toBe(2);
    expect(await targetStore.getUrl(asset1.id)).toBe('blob:restored-4');

    // Legacy backup without assets field imports cleanly without error
    const legacyBackup = {
      app: 'LifeOS Local Edition',
      schemaVersion: 8,
      exportedAt: now,
      data: backup.data,
    };
    const legacyPreview = previewImportText(JSON.stringify(legacyBackup), targetClient);
    expect(legacyPreview.validAssets).toEqual([]);
    await applyImportWithAssets(legacyPreview, 'merge', targetClient, targetStore);
    expect(await targetStore.count()).toBe(2);
  });
});
