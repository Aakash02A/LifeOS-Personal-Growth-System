import {
  STORAGE_KEYS,
  applyImportWithAssets,
  assetStore,
  clearSampleData,
  createDefaultMeta,
  createDefaultSettings,
  exportAllWithAssets,
  fileStorageManager,
  getSchemaForKey,
  getStorageUsage,
  hasSampleData,
  importAll,
  loadSampleData,
  metaSchema,
  requestPersistentStorageOnce,
  runMigrations,
  settingsSchema,
  storageClient,
  type FileStorageState,
} from '../storage';
import type { SettingsUpdateInput, UserSettings } from '../types/settings';
import type {
  BackupPayload,
  CorruptedEntry,
  ImportMode,
  ImportPreview,
  StorageKey,
  StorageUsageReport,
} from '../types/storage';
import { getIsoTimestamp } from '../utils/date';

export const settingsService = {
  initialize(): void {
    runMigrations(storageClient);
    void requestPersistentStorageOnce();
  },

  async initializeFileStorage(): Promise<void> {
    await fileStorageManager.initialize();
  },

  getFileStorageState(): FileStorageState {
    return fileStorageManager.getState();
  },

  subscribeFileStorage(listener: (state: FileStorageState) => void): () => void {
    return fileStorageManager.subscribe(listener);
  },

  async chooseStorageFile(): Promise<void> {
    await fileStorageManager.chooseFile();
  },

  async openExistingStorageFile(): Promise<void> {
    await fileStorageManager.openExistingFile();
  },

  async resolveStorageConflictLoad(): Promise<void> {
    await fileStorageManager.resolveConflictLoad();
  },

  async resolveStorageConflictOverwrite(): Promise<void> {
    await fileStorageManager.resolveConflictOverwrite();
  },

  cancelStorageConflict(): void {
    fileStorageManager.cancelConflict();
  },

  async reconnectStorageFile(): Promise<boolean> {
    return fileStorageManager.reconnect();
  },

  async saveStorageFileNow(): Promise<void> {
    await fileStorageManager.saveNow();
  },

  async disconnectStorageFile(): Promise<void> {
    await fileStorageManager.disconnect();
  },

  getSettings(): UserSettings {
    return storageClient.get(
      STORAGE_KEYS.SETTINGS,
      settingsSchema,
      createDefaultSettings(),
    );
  },

  updateSettings(patch: SettingsUpdateInput): UserSettings {
    const now = getIsoTimestamp();
    return storageClient.update(
      STORAGE_KEYS.SETTINGS,
      settingsSchema,
      createDefaultSettings(),
      (current) => ({
        ...current,
        ...patch,
        profileName:
          patch.profileName !== undefined
            ? patch.profileName.trim() || current.profileName
            : current.profileName,
        updatedAt: now,
      }),
    );
  },

  getUsage(): StorageUsageReport {
    return getStorageUsage(storageClient);
  },

  getLastExportAt(): string | null {
    const meta = storageClient.get(STORAGE_KEYS.META, metaSchema, createDefaultMeta());
    return meta.lastExportAt ?? null;
  },

  async exportBackup(): Promise<BackupPayload> {
    return exportAllWithAssets(storageClient, assetStore);
  },

  async previewImport(file: File): Promise<ImportPreview> {
    return importAll(file, storageClient, assetStore);
  },

  async applyImportPreview(preview: ImportPreview, mode: ImportMode): Promise<UserSettings> {
    await applyImportWithAssets(preview, mode, storageClient, assetStore);
    return this.getSettings();
  },

  hasSampleData(): boolean {
    return hasSampleData(storageClient);
  },

  loadSampleData(): { recordsCreated: number } {
    return loadSampleData(storageClient);
  },

  clearSampleData(): void {
    clearSampleData(storageClient);
  },

  async resetAllData(): Promise<UserSettings> {
    storageClient.clearAllLifeosKeys();
    await assetStore.clearAll();
    runMigrations(storageClient);
    return this.getSettings();
  },

  getCorruptedEntries(): CorruptedEntry[] {
    return storageClient.getCorruptedEntries();
  },

  subscribeCorruption(listener: (entries: CorruptedEntry[]) => void): () => void {
    return storageClient.subscribeCorruption(listener);
  },

  resetCorruptedKeys(keys: StorageKey[]): void {
    for (const key of keys) {
      if (key === STORAGE_KEYS.META) {
        storageClient.resetCorruptedKey(key, metaSchema, createDefaultMeta());
        continue;
      }
      const descriptor = getSchemaForKey(key);
      if (descriptor) {
        storageClient.resetCorruptedKey(key, descriptor.schema, descriptor.fallback());
      } else {
        storageClient.remove(key);
      }
    }
    runMigrations(storageClient);
  },

  downloadRawDiagnostic(entries: CorruptedEntry[]): void {
    if (typeof document === 'undefined' || typeof URL === 'undefined') return;
    const payload = {
      exportedAt: getIsoTimestamp(),
      corruptedEntries: entries,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'lifeos-corrupted-diagnostic.json';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  },
};
