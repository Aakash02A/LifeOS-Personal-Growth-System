import {
  createContext,
  useCallback,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import type { SettingsUpdateInput, UserSettings } from '../types/settings';
import type {
  CorruptedEntry,
  ImportMode,
  ImportPreview,
  StorageKey,
  StorageUsageReport,
} from '../types/storage';
import { settingsService } from './settingsService';

export interface SettingsContextValue {
  settings: UserSettings;
  usage: StorageUsageReport;
  lastExportAt: string | null;
  corruptedEntries: CorruptedEntry[];
  updateSettings: (patch: SettingsUpdateInput) => UserSettings;
  toggleTheme: () => void;
  refreshUsage: () => void;
  exportBackup: () => void;
  previewImport: (file: File) => Promise<ImportPreview>;
  applyImport: (preview: ImportPreview, mode: ImportMode) => void;
  resetAllData: () => void;
  resetCorruptedKeys: (keys: StorageKey[]) => void;
  downloadRawDiagnostic: () => void;
}

export const SettingsContext = createContext<SettingsContextValue | null>(null);

export function SettingsProvider({ children }: { children: ReactNode }) {
  const [settings, setSettings] = useState<UserSettings>(() => {
    settingsService.initialize();
    return settingsService.getSettings();
  });

  const [usage, setUsage] = useState<StorageUsageReport>(() => settingsService.getUsage());
  const [lastExportAt, setLastExportAt] = useState<string | null>(() =>
    settingsService.getLastExportAt(),
  );
  const [corruptedEntries, setCorruptedEntries] = useState<CorruptedEntry[]>(() =>
    settingsService.getCorruptedEntries(),
  );

  // Sync Tailwind .dark class on <html>
  useEffect(() => {
    const root = document.documentElement;
    if (settings.theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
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

  const exportBackup = useCallback(() => {
    settingsService.exportBackup();
    setLastExportAt(settingsService.getLastExportAt());
    setUsage(settingsService.getUsage());
  }, []);

  const previewImport = useCallback(async (file: File) => {
    return settingsService.previewImport(file);
  }, []);

  const applyImport = useCallback((preview: ImportPreview, mode: ImportMode) => {
    const nextSettings = settingsService.applyImportPreview(preview, mode);
    setSettings(nextSettings);
    setUsage(settingsService.getUsage());
    setLastExportAt(settingsService.getLastExportAt());
    setCorruptedEntries(settingsService.getCorruptedEntries());
  }, []);

  const resetAllData = useCallback(() => {
    const fresh = settingsService.resetAllData();
    setSettings(fresh);
    setUsage(settingsService.getUsage());
    setLastExportAt(settingsService.getLastExportAt());
    setCorruptedEntries(settingsService.getCorruptedEntries());
  }, []);

  const resetCorruptedKeys = useCallback((keys: StorageKey[]) => {
    settingsService.resetCorruptedKeys(keys);
    setSettings(settingsService.getSettings());
    setUsage(settingsService.getUsage());
    setLastExportAt(settingsService.getLastExportAt());
    setCorruptedEntries(settingsService.getCorruptedEntries());
  }, []);

  const downloadRawDiagnostic = useCallback(() => {
    settingsService.downloadRawDiagnostic(corruptedEntries);
  }, [corruptedEntries]);

  const value = useMemo<SettingsContextValue>(
    () => ({
      settings,
      usage,
      lastExportAt,
      corruptedEntries,
      updateSettings,
      toggleTheme,
      refreshUsage,
      exportBackup,
      previewImport,
      applyImport,
      resetAllData,
      resetCorruptedKeys,
      downloadRawDiagnostic,
    }),
    [
      settings,
      usage,
      lastExportAt,
      corruptedEntries,
      updateSettings,
      toggleTheme,
      refreshUsage,
      exportBackup,
      previewImport,
      applyImport,
      resetAllData,
      resetCorruptedKeys,
      downloadRawDiagnostic,
    ],
  );

  return <SettingsContext.Provider value={value}>{children}</SettingsContext.Provider>;
}
