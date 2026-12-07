export {
  CURRENT_SCHEMA_VERSION,
  KEY_LABELS,
  STORAGE_KEYS,
  STORAGE_PREFIX,
  STORAGE_QUOTA_BYTES,
  getKeyLabel,
  type KnownStorageKey,
} from './keys';
export {
  backupPayloadSchema,
  baseRecordSchema,
  collectionArraySchema,
  collectionRecordSchema,
  createDefaultMeta,
  createDefaultSettings,
  getSchemaForKey,
  isoStringSchema,
  metaSchema,
  settingsSchema,
  uuidSchema,
} from './schemas';
export {
  StorageValidationError,
  createMemoryStorageBackend,
  createStorageClient,
  storageClient,
  type StorageBackend,
  type StorageClient,
  type StorageReadResult,
} from './storageClient';
export {
  migrations,
  runMigrations,
  type MigrationRunResult,
  type StorageMigration,
} from './migrations';
export {
  applyImport,
  applyImportWithAssets,
  createBackupPayload,
  createFullBackupPayload,
  exportAll,
  exportAllWithAssets,
  importAll,
  previewImportText,
} from './backup';
export { getStorageUsage } from './usage';
export {
  clearSampleData,
  hasSampleData,
  isSampleId,
  loadSampleData,
} from './sampleData';
export {
  AssetStorageError,
  MAX_IMAGE_FILE_BYTES,
  assetStore,
  blobToBase64,
  base64ToBlob,
  computeResizedDimensions,
  createAssetStore,
  requestPersistentStorageOnce,
  resizeImageFile,
  validateImageFile,
  type AssetRecord,
  type AssetStore,
  type ResizedImageResult,
} from './assetStore';
export {
  BrowserAdapter,
  FileAdapter,
  type StorageAdapter,
  type StorageAdapterKind,
} from './adapters';
export {
  createFileStorageManager,
  isFileSystemAccessSupported,
  type FileStorageConflict,
  type FileStorageManager,
  type FileStorageState,
  type FileStorageStatus,
} from './fileStorage';
export {
  createIndexedDbHandleStore,
  createMemoryHandleStore,
  type FilePermissionState,
  type FileSystemFileHandleLike,
  type HandleStore,
} from './handleStore';

import { assetStore } from './assetStore';
import { createFileStorageManager } from './fileStorage';

export const fileStorageManager = createFileStorageManager({
  onAssetsImported: async (assets, mode) => {
    await assetStore.importAll(assets, mode);
  },
});
