import {
  createContext,
  useCallback,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import type { FileStorageState } from '../storage';
import type { SettingsUpdateInput, UserSettings } from '../types/settings';
import type {
  CorruptedEntry,
  ImportMode,
  ImportPreview,
  StorageKey,
  StorageUsageReport,
} from '../types/storage';
import { generatePinSalt, hashPin, isValidPinFormat, verifyPin } from '../utils/pin';
import { settingsService } from './settingsService';

export interface SettingsContextValue {
  settings: UserSettings;
  usage: StorageUsageReport;
  lastExportAt: string | null;
  corruptedEntries: CorruptedEntry[];
  isAppLocked: boolean;
  hasAppLock: boolean;
  sampleDataLoaded: boolean;
  storageLocation: FileStorageState;
  storageRevision: number;
  updateSettings: (patch: SettingsUpdateInput) => UserSettings;
  toggleTheme: () => void;
  refreshUsage: () => void;
  exportBackup: () => Promise<void>;
  previewImport: (file: File) => Promise<ImportPreview>;
  applyImport: (preview: ImportPreview, mode: ImportMode) => Promise<void>;
  loadSampleData: () => { recordsCreated: number };
  clearSampleData: () => void;
  resetAllData: () => Promise<void>;
  resetCorruptedKeys: (keys: StorageKey[]) => void;
  downloadRawDiagnostic: () => void;
  unlockApp: (pin: string) => Promise<boolean>;
  lockApp: () => void;
  setAppLockPin: (pin: string) => Promise<void>;
  removeAppLockPin: () => void;
  chooseStorageFile: () => Promise<void>;
  openExistingStorageFile: () => Promise<void>;
  resolveStorageConflictLoad: () => Promise<void>;
  resolveStorageConflictOverwrite: () => Promise<void>;
  cancelStorageConflict: () => void;
  reconnectStorageFile: () => Promise<boolean>;
  saveStorageFileNow: () => Promise<void>;
  disconnectStorageFile: () => Promise<void>;
}

export const SettingsContext = createContext<SettingsContextValue | null>(null);

export function SettingsProvider({ children }: { children: ReactNode }) {
  const [settings, setSettings] = useState<UserSettings>(() => {
    settingsService.initialize();
    return settingsService.getSettings();
  });

  const [isAppLocked, setIsAppLocked] = useState<boolean>(() =>
    Boolean(settings.appLockPinHash),
  );

  const [usage, setUsage] = useState<StorageUsageReport>(() => settingsService.getUsage());
  const [lastExportAt, setLastExportAt] = useState<string | null>(() =>
    settingsService.getLastExportAt(),
  );
  const [corruptedEntries, setCorruptedEntries] = useState<CorruptedEntry[]>(() =>
    settingsService.getCorruptedEntries(),
  );
  const [sampleDataLoaded, setSampleDataLoaded] = useState<boolean>(() =>
    settingsService.hasSampleData(),
  );
  const [storageLocation, setStorageLocation] = useState<FileStorageState>(() =>
    settingsService.getFileStorageState(),
  );
  const [storageRevision, setStorageRevision] = useState<number>(0);

  const syncAllStateFromStorage = useCallback(() => {
    const nextSettings = settingsService.getSettings();
    setSettings(nextSettings);
    setUsage(settingsService.getUsage());
    setLastExportAt(settingsService.getLastExportAt());
    setCorruptedEntries(settingsService.getCorruptedEntries());
    setSampleDataLoaded(settingsService.hasSampleData());
    setIsAppLocked(Boolean(nextSettings.appLockPinHash));
    setStorageRevision((r) => r + 1);
  }, []);

  // Initialize file storage if not already initialized during bootstrap and subscribe to updates
  useEffect(() => {
    const unsubscribe = settingsService.subscribeFileStorage((nextState) => {
      setStorageLocation(nextState);
    });
    void settingsService.initializeFileStorage();
    return unsubscribe;
  }, []);

  // Sync Tailwind .dark class on <html> and browser theme-color meta tag
  useEffect(() => {
    const root = document.documentElement;
    if (settings.theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    const themeMeta = document.querySelector('meta[name="theme-color"]');
    if (themeMeta) {
      themeMeta.setAttribute('content', settings.theme === 'dark' ? '#0f172a' : '#f8fafc');
    }
  }, [settings.theme]);

  // Subscribe to any storage corruption detected during reads
  useEffect(() => {
    return settingsService.subscribeCorruption((entries) => {
      setCorruptedEntries(entries);
    });
  }, []);

  const refreshUsage = useCallback(() => {
    setUsage(settingsService.getUsage());
  }, []);

  const updateSettings = useCallback((patch: SettingsUpdateInput) => {
    const updated = settingsService.updateSettings(patch);
    setSettings(updated);
    setUsage(settingsService.getUsage());
    return updated;
  }, []);

  const toggleTheme = useCallback(() => {
    setSettings((prev) => {
      const nextTheme = prev.theme === 'dark' ? 'light' : 'dark';
      const updated = settingsService.updateSettings({ theme: nextTheme });
      setUsage(settingsService.getUsage());
      return updated;
    });
  }, []);

  const exportBackup = useCallback(async () => {
    await settingsService.exportBackup();
    setLastExportAt(settingsService.getLastExportAt());
    setUsage(settingsService.getUsage());
  }, []);

  const previewImport = useCallback(async (file: File) => {
    return settingsService.previewImport(file);
  }, []);

  const applyImport = useCallback(async (preview: ImportPreview, mode: ImportMode) => {
    const nextSettings = await settingsService.applyImportPreview(preview, mode);
    setSettings(nextSettings);
    setUsage(settingsService.getUsage());
    setLastExportAt(settingsService.getLastExportAt());
    setCorruptedEntries(settingsService.getCorruptedEntries());
    setSampleDataLoaded(settingsService.hasSampleData());
    if (!nextSettings.appLockPinHash) {
      setIsAppLocked(false);
    }
    setStorageRevision((r) => r + 1);
  }, []);

  const loadSampleData = useCallback(() => {
    const res = settingsService.loadSampleData();
    setSampleDataLoaded(true);
    setUsage(settingsService.getUsage());
    setStorageRevision((r) => r + 1);
    return res;
  }, []);

  const clearSampleData = useCallback(() => {
    settingsService.clearSampleData();
    setSampleDataLoaded(false);
    setUsage(settingsService.getUsage());
    setStorageRevision((r) => r + 1);
  }, []);

  const resetAllData = useCallback(async () => {
    const fresh = await settingsService.resetAllData();
    setSettings(fresh);
    setIsAppLocked(false);
    setSampleDataLoaded(false);
    setUsage(settingsService.getUsage());
    setLastExportAt(settingsService.getLastExportAt());
    setCorruptedEntries(settingsService.getCorruptedEntries());
    setStorageRevision((r) => r + 1);
  }, []);

  const resetCorruptedKeys = useCallback((keys: StorageKey[]) => {
    settingsService.resetCorruptedKeys(keys);
    const current = settingsService.getSettings();
    setSettings(current);
    setIsAppLocked(Boolean(current.appLockPinHash));
    setUsage(settingsService.getUsage());
    setLastExportAt(settingsService.getLastExportAt());
    setCorruptedEntries(settingsService.getCorruptedEntries());
  }, []);

  const downloadRawDiagnostic = useCallback(() => {
    settingsService.downloadRawDiagnostic(corruptedEntries);
  }, [corruptedEntries]);

  const unlockApp = useCallback(
    async (pin: string) => {
      const ok = await verifyPin(
        pin,
        settings.appLockPinHash,
        settings.appLockPinSalt,
      );
      if (ok) {
        setIsAppLocked(false);
      }
      return ok;
    },
    [settings.appLockPinHash, settings.appLockPinSalt],
  );

  const lockApp = useCallback(() => {
    if (settings.appLockPinHash) {
      setIsAppLocked(true);
    }
  }, [settings.appLockPinHash]);

  const setAppLockPin = useCallback(
    async (pin: string) => {
      if (!isValidPinFormat(pin)) {
        throw new Error('PIN must be 4 to 8 digits.');
      }
      const salt = generatePinSalt();
      const hash = await hashPin(pin, salt);
      updateSettings({ appLockPinHash: hash, appLockPinSalt: salt });
      setIsAppLocked(false);
    },
    [updateSettings],
  );

  const removeAppLockPin = useCallback(() => {
    updateSettings({ appLockPinHash: null, appLockPinSalt: null });
    setIsAppLocked(false);
  }, [updateSettings]);

  const chooseStorageFile = useCallback(async () => {
    await settingsService.chooseStorageFile();
  }, []);

  const openExistingStorageFile = useCallback(async () => {
    await settingsService.openExistingStorageFile();
  }, []);

  const resolveStorageConflictLoad = useCallback(async () => {
    await settingsService.resolveStorageConflictLoad();
    syncAllStateFromStorage();
  }, [syncAllStateFromStorage]);

  const resolveStorageConflictOverwrite = useCallback(async () => {
    await settingsService.resolveStorageConflictOverwrite();
  }, []);

  const cancelStorageConflict = useCallback(() => {
    settingsService.cancelStorageConflict();
  }, []);

  const reconnectStorageFile = useCallback(async () => {
    const ok = await settingsService.reconnectStorageFile();
    if (ok) {
      syncAllStateFromStorage();
    }
    return ok;
  }, [syncAllStateFromStorage]);

  const saveStorageFileNow = useCallback(async () => {
    await settingsService.saveStorageFileNow();
  }, []);

  const disconnectStorageFile = useCallback(async () => {
    await settingsService.disconnectStorageFile();
  }, []);

  const hasAppLock = Boolean(settings.appLockPinHash && settings.appLockPinSalt);

  const value = useMemo<SettingsContextValue>(
    () => ({
      settings,
      usage,
      lastExportAt,
      corruptedEntries,
      isAppLocked,
      hasAppLock,
      sampleDataLoaded,
      storageLocation,
      storageRevision,
      updateSettings,
      toggleTheme,
      refreshUsage,
      exportBackup,
      previewImport,
      applyImport,
      loadSampleData,
      clearSampleData,
      resetAllData,
      resetCorruptedKeys,
      downloadRawDiagnostic,
      unlockApp,
      lockApp,
      setAppLockPin,
      removeAppLockPin,
      chooseStorageFile,
      openExistingStorageFile,
      resolveStorageConflictLoad,
      resolveStorageConflictOverwrite,
      cancelStorageConflict,
      reconnectStorageFile,
      saveStorageFileNow,
      disconnectStorageFile,
    }),
    [
      settings,
      usage,
      lastExportAt,
      corruptedEntries,
      isAppLocked,
      hasAppLock,
      sampleDataLoaded,
      storageLocation,
      storageRevision,
      updateSettings,
      toggleTheme,
      refreshUsage,
      exportBackup,
      previewImport,
      applyImport,
      loadSampleData,
      clearSampleData,
      resetAllData,
      resetCorruptedKeys,
      downloadRawDiagnostic,
      unlockApp,
      lockApp,
      setAppLockPin,
      removeAppLockPin,
      chooseStorageFile,
      openExistingStorageFile,
      resolveStorageConflictLoad,
      resolveStorageConflictOverwrite,
      cancelStorageConflict,
      reconnectStorageFile,
      saveStorageFileNow,
      disconnectStorageFile,
    ],
  );

  return <SettingsContext.Provider value={value}>{children}</SettingsContext.Provider>;
}
