import {
  STORAGE_KEYS,
  applyImport,
  clearSampleData,
  createDefaultMeta,
  createDefaultSettings,
  exportAll,
  getSchemaForKey,
  getStorageUsage,
  hasSampleData,
  importAll,
  loadSampleData,
  metaSchema,
  runMigrations,
  settingsSchema,
  storageClient,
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

  exportBackup(): BackupPayload {
    return exportAll(storageClient);
  },

  async previewImport(file: File): Promise<ImportPreview> {
    return importAll(file, storageClient);
  },

  applyImportPreview(preview: ImportPreview, mode: ImportMode): UserSettings {
    applyImport(preview, mode, storageClient);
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

  resetAllData(): UserSettings {
    storageClient.clearAllLifeosKeys();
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
