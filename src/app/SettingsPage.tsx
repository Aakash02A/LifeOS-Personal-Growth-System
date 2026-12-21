import {
  AlertCircle,
  Check,
  Database,
  Download,
  FileJson,
  FolderOpen,
  FolderSync,
  HardDrive,
  HelpCircle,
  Lock,
  Plus,
  RotateCcw,
  Save,
  Share,
  ShieldAlert,
  Smartphone,
  Trash2,
  Unplug,
  Upload,
  Wallet,
  X,
} from 'lucide-react';
import { useEffect, useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import type { ImportMode, ImportPreview } from '../types/storage';
import { getLocalDateString } from '../utils/date';
import {
  DEFAULT_FINANCE_CATEGORIES,
  SUPPORTED_CURRENCIES,
  formatBytes,
  type CurrencyCode,
} from '../utils/format';
import { isValidPinFormat, verifyPin } from '../utils/pin';
import { usePwaInstall } from '../utils/usePwaInstall';
import { AboutHelpCenter } from './help/AboutHelpCenter';
import { useSettings } from './useSettings';

export function SettingsPage() {
  const {
    settings,
    usage,
    hasAppLock,
    sampleDataLoaded,
    storageLocation,
    updateSettings,
    exportBackup,
    previewImport,
    applyImport,
    loadSampleData,
    clearSampleData,
    resetAllData,
    setAppLockPin,
    removeAppLockPin,
    lockApp,
    chooseStorageFile,
    openExistingStorageFile,
    resolveStorageConflictLoad,
    resolveStorageConflictOverwrite,
    cancelStorageConflict,
    reconnectStorageFile,
    saveStorageFileNow,
    disconnectStorageFile,
  } = useSettings();
  const { canInstall, isInstalled, isIOS, isEmbedded, install } = usePwaInstall();
  const [settingsView, setSettingsView] = useState<'preferences' | 'help'>('preferences');
  const [showInstallSteps, setShowInstallSteps] = useState(false);
  const [manifestFound, setManifestFound] = useState(false);
  const [swActive, setSwActive] = useState(false);

  useEffect(() => {
    let cancelled = false;

    const checkPwaDebugStatus = async () => {
      const link = document.querySelector<HTMLLinkElement>('link[rel="manifest"]');
      if (link?.href) {
        try {
          const res = await fetch(link.href, { cache: 'no-store' });
          if (!cancelled) setManifestFound(res.ok);
        } catch {
          if (!cancelled) setManifestFound(false);
        }
      } else if (!cancelled) {
        setManifestFound(false);
      }

      if ('serviceWorker' in navigator) {
        try {
          const reg = await navigator.serviceWorker.getRegistration();
          const active = Boolean(reg?.active || navigator.serviceWorker.controller);
          if (!cancelled) setSwActive(active);
        } catch {
          if (!cancelled) setSwActive(false);
        }
      } else if (!cancelled) {
        setSwActive(false);
      }
    };

    void checkPwaDebugStatus();

    const onControllerChange = () => {
      void checkPwaDebugStatus();
    };
    if (typeof navigator !== 'undefined' && 'serviceWorker' in navigator) {
      navigator.serviceWorker.addEventListener('controllerchange', onControllerChange);
    }
    return () => {
      cancelled = true;
      if (typeof navigator !== 'undefined' && 'serviceWorker' in navigator) {
        navigator.serviceWorker.removeEventListener('controllerchange', onControllerChange);
      }
    };
  }, []);

  const [profileInput, setProfileInput] = useState(settings.profileName);
  const [profileSaved, setProfileSaved] = useState(false);

  const [calorieTarget, setCalorieTarget] = useState(String(settings.dailyCalorieTarget));
  const [waterTarget, setWaterTarget] = useState(String(settings.dailyWaterTargetMl));
  const [sleepTarget, setSleepTarget] = useState(String(settings.dailySleepTargetHours));
  const [meditationTarget, setMeditationTarget] = useState(
    String(settings.dailyMeditationTargetMinutes),
  );
  const [studyTarget, setStudyTarget] = useState(String(settings.dailyStudyTargetMinutes));
  const [targetsError, setTargetsError] = useState<string | null>(null);
  const [targetsSaved, setTargetsSaved] = useState(false);

  const [exportMessage, setExportMessage] = useState<string | null>(null);
  const [importPreview, setImportPreview] = useState<ImportPreview | null>(null);
  const [importError, setImportError] = useState<string | null>(null);
  const [importSuccess, setImportSuccess] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [newCategoryInput, setNewCategoryInput] = useState('');
  const [categoryError, setCategoryError] = useState<string | null>(null);

  const [resetInput, setResetInput] = useState('');
  const [resetMessage, setResetMessage] = useState<string | null>(null);
  const [sampleMessage, setSampleMessage] = useState<string | null>(null);
  const [showSampleConfirm, setShowSampleConfirm] = useState(false);
  const sampleConfirmCancelRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    if (!showSampleConfirm) return;
    sampleConfirmCancelRef.current?.focus();
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setShowSampleConfirm(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [showSampleConfirm]);

  const [currentPinInput, setCurrentPinInput] = useState('');
  const [newPinInput, setNewPinInput] = useState('');
  const [confirmPinInput, setConfirmPinInput] = useState('');
  const [pinError, setPinError] = useState<string | null>(null);
  const [pinSuccess, setPinSuccess] = useState<string | null>(null);

  useEffect(() => {
    setProfileInput(settings.profileName);
    setCalorieTarget(String(settings.dailyCalorieTarget));
    setWaterTarget(String(settings.dailyWaterTargetMl));
    setSleepTarget(String(settings.dailySleepTargetHours));
    setMeditationTarget(String(settings.dailyMeditationTargetMinutes));
    setStudyTarget(String(settings.dailyStudyTargetMinutes));
  }, [
    settings.profileName,
    settings.dailyCalorieTarget,
    settings.dailyWaterTargetMl,
    settings.dailySleepTargetHours,
    settings.dailyMeditationTargetMinutes,
    settings.dailyStudyTargetMinutes,
  ]);

  const handleSaveProfile = (event: FormEvent) => {
    event.preventDefault();
    const trimmed = profileInput.trim();
    if (!trimmed) return;
    updateSettings({ profileName: trimmed });
    setProfileSaved(true);
    window.setTimeout(() => setProfileSaved(false), 2000);
  };

  const handleSaveTargets = (event: FormEvent) => {
    event.preventDefault();
    const calories = Math.round(Number(calorieTarget));
    const water = Math.round(Number(waterTarget));
    const sleep = Number(sleepTarget);
    const meditation = Math.round(Number(meditationTarget));
    const study = Math.round(Number(studyTarget));

    if (!Number.isFinite(calories) || calories < 500 || calories > 10000) {
      setTargetsError('Calorie target must be between 500 and 10,000 kcal.');
      return;
    }
    if (!Number.isFinite(water) || water < 250 || water > 10000) {
      setTargetsError('Water target must be between 250 and 10,000 ml.');
      return;
    }
    if (!Number.isFinite(sleep) || sleep < 3 || sleep > 16) {
      setTargetsError('Sleep target must be between 3 and 16 hours.');
      return;
    }
    if (!Number.isFinite(meditation) || meditation < 1 || meditation > 180) {
      setTargetsError('Daily meditation target must be between 1 and 180 minutes.');
      return;
    }
    if (!Number.isFinite(study) || study < 5 || study > 720) {
      setTargetsError('Daily study target must be between 5 and 720 minutes.');
      return;
    }

    setTargetsError(null);
    updateSettings({
      dailyCalorieTarget: calories,
      dailyWaterTargetMl: water,
      dailySleepTargetHours: Number(sleep.toFixed(1)),
      dailyMeditationTargetMinutes: meditation,
      dailyStudyTargetMinutes: study,
    });
    setTargetsSaved(true);
    window.setTimeout(() => setTargetsSaved(false), 2000);
  };

  const handleExport = async () => {
    await exportBackup();
    setExportMessage(`Downloaded lifeos-backup-${getLocalDateString()}.json`);
  };

  const handleFileChange = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    setImportError(null);
    setImportSuccess(null);
    setImportPreview(null);

    if (!file) return;

    try {
      const preview = await previewImport(file);
      setImportPreview(preview);
    } catch (err) {
      setImportError(err instanceof Error ? err.message : 'Could not read backup file.');
    } finally {
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
  };

  const handleApplyImport = async (mode: ImportMode) => {
    if (!importPreview) return;
    try {
      await applyImport(importPreview, mode);
      setImportSuccess(
        mode === 'replace'
          ? 'Backup restored and replaced all existing local data.'
          : 'Backup records merged with your existing local data.',
      );
      setImportPreview(null);
      setImportError(null);
    } catch (err) {
      setImportError(err instanceof Error ? err.message : 'Failed to apply backup.');
    }
  };

  const handleLoadSampleData = () => {
    const result = loadSampleData();
    setSampleMessage(
      `Loaded ${result.recordsCreated.toLocaleString()} sample records spanning 1 year across all five pillars.`,
    );
  };

  const handleClearSampleData = () => {
    clearSampleData();
    setSampleMessage('Cleared generated sample data while keeping your own records.');
  };

  const handleResetAll = async (event: FormEvent) => {
    event.preventDefault();
    if (resetInput !== 'RESET') return;
    await resetAllData();
    setResetInput('');
    setImportPreview(null);
    setImportSuccess(null);
    setImportError(null);
    setSampleMessage(null);
    setResetMessage('All LifeOS local data has been reset to defaults.');
  };

  const handleSavePin = async (event: FormEvent) => {
    event.preventDefault();
    setPinError(null);
    setPinSuccess(null);

    if (hasAppLock) {
      const validCurrent = await verifyPin(
        currentPinInput,
        settings.appLockPinHash,
        settings.appLockPinSalt,
      );
      if (!validCurrent) {
        setPinError('Current PIN is incorrect.');
        return;
      }
    }

    if (!isValidPinFormat(newPinInput)) {
      setPinError('New PIN must be 4 to 8 digits (numbers only).');
      return;
    }

    if (newPinInput !== confirmPinInput) {
      setPinError('New PIN and confirmation do not match.');
      return;
    }

    await setAppLockPin(newPinInput);
    setCurrentPinInput('');
    setNewPinInput('');
    setConfirmPinInput('');
    setPinSuccess(hasAppLock ? 'Screen lock PIN updated.' : 'Screen lock PIN enabled.');
  };

  const handleDisablePin = async () => {
    setPinError(null);
    setPinSuccess(null);

    const validCurrent = await verifyPin(
      currentPinInput,
      settings.appLockPinHash,
      settings.appLockPinSalt,
    );
    if (!validCurrent) {
      setPinError('Enter your current PIN above to disable the screen lock.');
      return;
    }

    removeAppLockPin();
    setCurrentPinInput('');
    setNewPinInput('');
    setConfirmPinInput('');
    setPinSuccess('Screen lock disabled.');
  };

  const handleAddCategory = (event: FormEvent) => {
    event.preventDefault();
    const cleaned = newCategoryInput.trim();
    if (!cleaned) {
      setCategoryError('Enter a category name.');
      return;
    }
    if (
      settings.financeCategories.some(
        (c) => c.toLowerCase() === cleaned.toLowerCase(),
      )
    ) {
      setCategoryError('This category already exists.');
      return;
    }
    if (settings.financeCategories.length >= 40) {
      setCategoryError('Maximum of 40 categories reached.');
      return;
    }

    updateSettings({
      financeCategories: [...settings.financeCategories, cleaned.slice(0, 60)],
    });
    setNewCategoryInput('');
    setCategoryError(null);
  };

  const handleRemoveCategory = (category: string) => {
    if (settings.financeCategories.length <= 1) {
      setCategoryError('At least one category must remain.');
      return;
    }
    setCategoryError(null);
    updateSettings({
      financeCategories: settings.financeCategories.filter((c) => c !== category),
    });
  };

  const handleRestoreDefaultCategories = () => {
    setCategoryError(null);
    updateSettings({ financeCategories: [...DEFAULT_FINANCE_CATEGORIES] });
  };

  const canReset = resetInput === 'RESET';

  return (
    <section className="space-y-8">
      <header className="space-y-1.5">
        <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-slate-900 dark:text-slate-100">
          Settings
        </h1>
        <p className="text-sm text-slate-600 dark:text-slate-400">
          Manage your local profile, appearance preferences, JSON backups, browser storage, and help documentation.
        </p>
      </header>

      <div
        role="tablist"
        aria-label="Settings sections"
        className="inline-flex rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-100 dark:bg-slate-900 p-1"
      >
        <button
          type="button"
          role="tab"
          aria-selected={settingsView === 'preferences'}
          onClick={() => setSettingsView('preferences')}
          className={`rounded-lg px-3.5 py-2 text-xs font-medium transition-colors ${
            settingsView === 'preferences'
              ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-800 dark:text-slate-100'
              : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
          }`}
        >
          Preferences & Data
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={settingsView === 'help'}
          onClick={() => setSettingsView('help')}
          className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-medium transition-colors ${
            settingsView === 'help'
              ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-800 dark:text-slate-100'
              : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
          }`}
        >
          <HelpCircle className="h-3.5 w-3.5" aria-hidden="true" />
          <span>About & Help</span>
        </button>
      </div>

      {settingsView === 'help' ? (
        <AboutHelpCenter />
      ) : (
        <>

      {/* Profile & Preferences */}
      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-6">
        <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
          Profile & Preferences
        </h2>

        <form onSubmit={handleSaveProfile} className="space-y-2 max-w-md">
          <label
            htmlFor="profile-name"
            className="block text-sm font-medium text-slate-700 dark:text-slate-300"
          >
            Profile Name
          </label>
          <div className="flex items-center gap-3">
            <input
              id="profile-name"
              type="text"
              value={profileInput}
              onChange={(e) => setProfileInput(e.target.value)}
              maxLength={80}
              required
              className="flex-1 min-w-0 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3.5 py-2 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
              placeholder="Your name"
            />
            <button
              type="submit"
              disabled={!profileInput.trim()}
              className="px-4 py-2 rounded-lg bg-blue-600 text-white text-sm font-medium hover:bg-blue-700 disabled:opacity-50 transition-colors whitespace-nowrap shrink-0"
            >
              Save
            </button>
          </div>
          {profileSaved && (
            <p className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-600 dark:text-emerald-400">
              <Check className="h-3.5 w-3.5" aria-hidden="true" />
              Saved
            </p>
          )}
        </form>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 pt-2 border-t border-slate-100 dark:border-slate-800">
          <div className="space-y-2">
            <span className="block text-sm font-medium text-slate-700 dark:text-slate-300">
              Theme
            </span>
            <div
              role="group"
              aria-label="Theme selection"
              className="inline-flex p-1 rounded-lg bg-slate-100 dark:bg-slate-800"
            >
              {(['light', 'dark'] as const).map((mode) => {
                const active = settings.theme === mode;
                return (
                  <button
                    key={mode}
                    type="button"
                    onClick={() => updateSettings({ theme: mode })}
                    aria-pressed={active}
                    className={`px-4 py-1.5 text-sm font-medium rounded-md transition-colors whitespace-nowrap ${
                      active
                        ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-xs'
                        : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
                    }`}
                  >
                    {mode === 'light' ? 'Light' : 'Dark'}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="space-y-2">
            <span className="block text-sm font-medium text-slate-700 dark:text-slate-300">
              Week Starts On
            </span>
            <div
              role="group"
              aria-label="Week start day selection"
              className="inline-flex p-1 rounded-lg bg-slate-100 dark:bg-slate-800"
            >
              {(['monday', 'sunday'] as const).map((day) => {
                const active = settings.weekStartDay === day;
                return (
                  <button
                    key={day}
                    type="button"
                    onClick={() => updateSettings({ weekStartDay: day })}
                    aria-pressed={active}
                    className={`px-4 py-1.5 text-sm font-medium rounded-md transition-colors whitespace-nowrap ${
                      active
                        ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-xs'
                        : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
                    }`}
                  >
                    {day === 'monday' ? 'Monday' : 'Sunday'}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        <div className="pt-2 border-t border-slate-100 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3">
          <div className="space-y-0.5">
            <span className="text-sm font-medium text-slate-700 dark:text-slate-300 block">
              Welcome Walkthrough
            </span>
            <span className="text-xs text-slate-500 dark:text-slate-400 block">
              Re-open the 3-step profile, targets, and local backup introduction.
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => updateSettings({ hasSeenWelcome: false })}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 dark:border-slate-700 px-3.5 py-2 text-xs sm:text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors whitespace-nowrap"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              Replay welcome tour
            </button>
            <button
              type="button"
              onClick={() => updateSettings({ onboardingCompleted: false })}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 dark:border-slate-700 px-3.5 py-2 text-xs sm:text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors whitespace-nowrap"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              Replay Welcome Setup
            </button>
          </div>
        </div>
      </div>

      {/* Daily Pillar & Health Targets */}
      <form
        onSubmit={handleSaveTargets}
        className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-5"
      >
        <div className="space-y-1">
          <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
            Daily Pillar &amp; Health Targets
          </h2>
          <p className="text-sm text-slate-600 dark:text-slate-400">
            Used for nutrition progress, hydration rings, sleep charts, meditation check-ins, study goals, and your daily pillar scores.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
          <div>
            <label
              htmlFor="target-calories"
              className="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-1"
            >
              Daily Calories (kcal)
            </label>
            <input
              id="target-calories"
              type="number"
              min={500}
              max={10000}
              step={50}
              value={calorieTarget}
              onChange={(e) => {
                setCalorieTarget(e.target.value);
                if (targetsError) setTargetsError(null);
              }}
              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3.5 py-2 font-mono text-sm tabular-nums text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          <div>
            <label
              htmlFor="target-water"
              className="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-1"
            >
              Daily Water (ml)
            </label>
            <input
              id="target-water"
              type="number"
              min={250}
              max={10000}
              step={100}
              value={waterTarget}
              onChange={(e) => {
                setWaterTarget(e.target.value);
                if (targetsError) setTargetsError(null);
              }}
              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3.5 py-2 font-mono text-sm tabular-nums text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          <div>
            <label
              htmlFor="target-sleep"
              className="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-1"
            >
              Daily Sleep (hours)
            </label>
            <input
              id="target-sleep"
              type="number"
              min={3}
              max={16}
              step={0.5}
              value={sleepTarget}
              onChange={(e) => {
                setSleepTarget(e.target.value);
                if (targetsError) setTargetsError(null);
              }}
              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3.5 py-2 font-mono text-sm tabular-nums text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          <div>
            <label
              htmlFor="target-meditation"
              className="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-1"
            >
              Daily Meditation (min)
            </label>
            <input
              id="target-meditation"
              type="number"
              min={1}
              max={180}
              step={1}
              value={meditationTarget}
              onChange={(e) => {
                setMeditationTarget(e.target.value);
                if (targetsError) setTargetsError(null);
              }}
              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3.5 py-2 font-mono text-sm tabular-nums text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          <div>
            <label
              htmlFor="target-study"
              className="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-1"
            >
              Daily Study (minutes)
            </label>
            <input
              id="target-study"
              type="number"
              min={5}
              max={720}
              step={5}
              value={studyTarget}
              onChange={(e) => {
                setStudyTarget(e.target.value);
                if (targetsError) setTargetsError(null);
              }}
              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3.5 py-2 font-mono text-sm tabular-nums text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
        </div>

        {targetsError && (
          <p className="text-xs font-medium text-red-600 dark:text-red-400">
            {targetsError}
          </p>
        )}

        <div className="flex items-center gap-3">
          <button
            type="submit"
            className="px-4 py-2 rounded-lg bg-blue-600 text-white text-sm font-medium hover:bg-blue-700 transition-colors whitespace-nowrap"
          >
            Save Targets
          </button>
          {targetsSaved && (
            <span className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-600 dark:text-emerald-400">
              <Check className="h-3.5 w-3.5" aria-hidden="true" />
              Saved
            </span>
          )}
        </div>
      </form>

      {/* Financial Preferences */}
      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-5">
        <div className="flex items-start gap-2.5">
          <Wallet className="h-4 w-4 text-slate-500 dark:text-slate-400 mt-1 shrink-0" aria-hidden="true" />
          <div className="space-y-1">
            <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              Financial Preferences
            </h2>
            <p className="text-sm text-slate-600 dark:text-slate-400">
              Choose your display currency and customize transaction/budget categories.
            </p>
          </div>
        </div>

        <div className="max-w-xs">
          <label
            htmlFor="default-currency"
            className="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-1"
          >
            Default Currency
          </label>
          <select
            id="default-currency"
            value={settings.defaultCurrency}
            onChange={(e) =>
              updateSettings({ defaultCurrency: e.target.value as CurrencyCode })
            }
            className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3.5 py-2 font-mono text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
          >
            {SUPPORTED_CURRENCIES.map((code) => (
              <option key={code} value={code}>
                {code}
              </option>
            ))}
          </select>
        </div>

        <div className="space-y-3 pt-2 border-t border-slate-100 dark:border-slate-800">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-sm font-medium text-slate-700 dark:text-slate-300">
              Categories
            </span>
            <button
              type="button"
              onClick={handleRestoreDefaultCategories}
              className="text-xs font-medium text-blue-600 dark:text-blue-400 hover:underline"
            >
              Restore defaults
            </button>
          </div>

          <div className="flex flex-wrap gap-2">
            {settings.financeCategories.map((category) => (
              <span
                key={category}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-1.5 text-xs font-medium text-slate-800 dark:text-slate-200"
              >
                <span>{category}</span>
                <button
                  type="button"
                  onClick={() => handleRemoveCategory(category)}
                  aria-label={`Remove category ${category}`}
                  className="text-slate-400 hover:text-red-600 dark:hover:text-red-400"
                >
                  <X className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </span>
            ))}
          </div>

          <form onSubmit={handleAddCategory} className="space-y-1.5 max-w-sm">
            <div className="flex items-center gap-2">
              <input
                type="text"
                maxLength={60}
                value={newCategoryInput}
                onChange={(e) => {
                  setNewCategoryInput(e.target.value);
                  if (categoryError) setCategoryError(null);
                }}
                placeholder="New category (e.g. Subscriptions)"
                aria-label="New finance category"
                className="flex-1 min-w-0 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
              <button
                type="submit"
                className="min-h-[38px] inline-flex items-center gap-1.5 rounded-lg border border-slate-300 dark:border-slate-700 px-3.5 py-2 text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors whitespace-nowrap"
              >
                <Plus className="h-4 w-4" aria-hidden="true" />
                Add
              </button>
            </div>
            {categoryError && (
              <p className="text-xs font-medium text-red-600 dark:text-red-400">
                {categoryError}
              </p>
            )}
          </form>
        </div>
      </div>

      {/* Screen Lock (PIN) */}
      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <Lock className="h-4 w-4 text-slate-500 dark:text-slate-400 shrink-0" aria-hidden="true" />
              <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                Screen Lock (Optional PIN)
              </h2>
            </div>
            <p className="text-sm text-slate-600 dark:text-slate-400">
              Shows a lock screen on app load and hides journal content until unlocked.
            </p>
          </div>
          <span className="inline-flex items-center self-start rounded-md px-2.5 py-1 text-xs font-medium border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 whitespace-nowrap">
            {hasAppLock ? 'Enabled' : 'Disabled'}
          </span>
        </div>

        <div className="rounded-lg border border-amber-200 dark:border-amber-900/60 bg-amber-50/70 dark:bg-amber-950/30 p-3.5 flex items-start gap-2.5 text-xs text-amber-900 dark:text-amber-200">
          <ShieldAlert className="h-4 w-4 shrink-0 mt-0.5" aria-hidden="true" />
          <p>
            <span className="font-semibold">Screen lock only — not encryption.</span>{' '}
            Your PIN is stored as a salted hash in settings to gate the UI on load, while localStorage data remains readable JSON on this device.
          </p>
        </div>

        <form onSubmit={handleSavePin} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            {hasAppLock && (
              <div>
                <label
                  htmlFor="current-pin"
                  className="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-1"
                >
                  Current PIN
                </label>
                <input
                  id="current-pin"
                  type="password"
                  inputMode="numeric"
                  autoComplete="off"
                  maxLength={8}
                  value={currentPinInput}
                  onChange={(e) => {
                    setCurrentPinInput(e.target.value.replace(/\D/g, ''));
                    if (pinError) setPinError(null);
                  }}
                  placeholder="Current PIN"
                  className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3.5 py-2 font-mono text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
            )}

            <div>
              <label
                htmlFor="new-pin"
                className="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-1"
              >
                {hasAppLock ? 'New PIN (4–8 digits)' : 'Set PIN (4–8 digits)'}
              </label>
              <input
                id="new-pin"
                type="password"
                inputMode="numeric"
                autoComplete="off"
                maxLength={8}
                value={newPinInput}
                onChange={(e) => {
                  setNewPinInput(e.target.value.replace(/\D/g, ''));
                  if (pinError) setPinError(null);
                }}
                placeholder="4–8 digits"
                className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3.5 py-2 font-mono text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>

            <div>
              <label
                htmlFor="confirm-pin"
                className="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-1"
              >
                Confirm PIN
              </label>
              <input
                id="confirm-pin"
                type="password"
                inputMode="numeric"
                autoComplete="off"
                maxLength={8}
                value={confirmPinInput}
                onChange={(e) => {
                  setConfirmPinInput(e.target.value.replace(/\D/g, ''));
                  if (pinError) setPinError(null);
                }}
                placeholder="Re-enter PIN"
                className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3.5 py-2 font-mono text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
          </div>

          {pinError && (
            <p className="text-xs font-medium text-red-600 dark:text-red-400">
              {pinError}
            </p>
          )}
          {pinSuccess && (
            <p className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-600 dark:text-emerald-400">
              <Check className="h-3.5 w-3.5" aria-hidden="true" />
              {pinSuccess}
            </p>
          )}

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="submit"
              className="px-4 py-2 rounded-lg bg-blue-600 text-white text-sm font-medium hover:bg-blue-700 transition-colors whitespace-nowrap"
            >
              {hasAppLock ? 'Update PIN' : 'Enable Screen Lock'}
            </button>
            {hasAppLock && (
              <>
                <button
                  type="button"
                  onClick={lockApp}
                  className="px-4 py-2 rounded-lg border border-slate-300 dark:border-slate-700 text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors whitespace-nowrap"
                >
                  Lock Screen Now
                </button>
                <button
                  type="button"
                  onClick={handleDisablePin}
                  className="px-4 py-2 rounded-lg border border-red-300 dark:border-red-800 text-sm font-medium text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/40 transition-colors whitespace-nowrap"
                >
                  Disable Lock
                </button>
              </>
            )}
          </div>
        </form>
      </div>

      {/* Storage Location */}
      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-2">
          <div className="flex items-start gap-2.5">
            <FileJson className="h-4 w-4 text-slate-500 dark:text-slate-400 mt-1 shrink-0" aria-hidden="true" />
            <div className="space-y-1">
              <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                Storage Location
              </h2>
              <p className="text-sm text-slate-600 dark:text-slate-400">
                Choose whether LifeOS saves only in this browser or mirrors changes continuously to a JSON file on your device.
              </p>
            </div>
          </div>

          {storageLocation.mode === 'file' && (
            <span
              className={`inline-flex items-center self-start rounded-md px-2.5 py-1 text-xs font-medium border whitespace-nowrap ${
                storageLocation.status === 'saved'
                  ? 'border-emerald-200 dark:border-emerald-900/60 bg-emerald-50/70 dark:bg-emerald-950/30 text-emerald-700 dark:text-emerald-300'
                  : storageLocation.status === 'saving'
                    ? 'border-blue-200 dark:border-blue-900/60 bg-blue-50/70 dark:bg-blue-950/30 text-blue-700 dark:text-blue-300'
                    : storageLocation.status === 'needs-permission'
                      ? 'border-amber-200 dark:border-amber-900/60 bg-amber-50/70 dark:bg-amber-950/30 text-amber-800 dark:text-amber-300'
                      : 'border-red-200 dark:border-red-900/60 bg-red-50/70 dark:bg-red-950/30 text-red-700 dark:text-red-300'
              }`}
            >
              {storageLocation.status === 'saved'
                ? 'Saved'
                : storageLocation.status === 'saving'
                  ? 'Saving...'
                  : storageLocation.status === 'needs-permission'
                    ? 'Needs permission'
                    : 'Error'}
            </span>
          )}
        </div>

        <fieldset className="space-y-3">
          <legend className="sr-only">Choose storage location</legend>

          <label className="flex items-start gap-3 rounded-lg border border-slate-200 dark:border-slate-800 p-3.5 cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-950/50 transition-colors">
            <input
              type="radio"
              name="storage-location-mode"
              checked={storageLocation.mode === 'browser'}
              onChange={() => {
                if (storageLocation.mode === 'file') {
                  void disconnectStorageFile();
                }
              }}
              className="mt-0.5 h-4 w-4 text-blue-600 focus:ring-blue-500"
            />
            <div className="space-y-0.5">
              <span className="block text-sm font-medium text-slate-900 dark:text-slate-100">
                Browser storage
              </span>
              <span className="block text-xs text-slate-500 dark:text-slate-400">
                Default local storage inside this browser profile. Fast and works in all browsers.
              </span>
            </div>
          </label>

          <label
            className={`flex items-start gap-3 rounded-lg border border-slate-200 dark:border-slate-800 p-3.5 transition-colors ${
              storageLocation.supported
                ? 'cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-950/50'
                : 'opacity-60 cursor-not-allowed bg-slate-50/60 dark:bg-slate-950/40'
            }`}
          >
            <input
              type="radio"
              name="storage-location-mode"
              disabled={!storageLocation.supported}
              checked={storageLocation.mode === 'file'}
              onChange={() => {
                if (storageLocation.mode !== 'file' && storageLocation.supported) {
                  void chooseStorageFile();
                }
              }}
              className="mt-0.5 h-4 w-4 text-blue-600 focus:ring-blue-500"
            />
            <div className="space-y-0.5">
              <span className="block text-sm font-medium text-slate-900 dark:text-slate-100">
                File on my device
              </span>
              <span className="block text-xs text-slate-500 dark:text-slate-400">
                {storageLocation.supported
                  ? 'Save LifeOS data to a .json file (default lifeos-data.json) while keeping browser storage as a local cache.'
                  : 'Not supported in this browser. Use Export and Import for backups.'}
              </span>
            </div>
          </label>
        </fieldset>

        {storageLocation.supported && (
          <>
            <div className="rounded-lg border border-amber-200 dark:border-amber-900/60 bg-amber-50/70 dark:bg-amber-950/30 p-3.5 flex items-start gap-2.5 text-xs text-amber-900 dark:text-amber-200">
              <ShieldAlert className="h-4 w-4 shrink-0 mt-0.5" aria-hidden="true" />
              <p>
                <span className="font-semibold">Use on one device at a time.</span>{' '}
                If you sync this file via cloud drive across two devices open simultaneously, the latest write will overwrite earlier changes.
              </p>
            </div>

            {storageLocation.mode === 'file' && (
              <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/60 p-4 grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                <div>
                  <span className="block text-slate-500 dark:text-slate-400">File name</span>
                  <span className="font-mono font-medium text-slate-900 dark:text-slate-100 break-all">
                    {storageLocation.fileName ?? 'lifeos-data.json'}
                  </span>
                </div>
                <div>
                  <span className="block text-slate-500 dark:text-slate-400">Last saved</span>
                  <span className="font-mono font-medium text-slate-900 dark:text-slate-100 tabular-nums">
                    {storageLocation.lastSavedAt
                      ? new Date(storageLocation.lastSavedAt).toLocaleString()
                      : 'Not saved yet'}
                  </span>
                </div>
                <div>
                  <span className="block text-slate-500 dark:text-slate-400">Status</span>
                  <span className="font-medium text-slate-900 dark:text-slate-100">
                    {storageLocation.status === 'saved'
                      ? 'Saved'
                      : storageLocation.status === 'saving'
                        ? 'Saving'
                        : storageLocation.status === 'needs-permission'
                          ? 'Needs permission'
                          : 'Error'}
                  </span>
                </div>
              </div>
            )}

            {storageLocation.error && (
              <div
                role="alert"
                className="flex items-start gap-2.5 rounded-lg border border-red-200 dark:border-red-900/60 bg-red-50/70 dark:bg-red-950/30 p-3.5 text-xs sm:text-sm text-red-700 dark:text-red-300"
              >
                <AlertCircle className="h-4 w-4 mt-0.5 shrink-0" aria-hidden="true" />
                <span>{storageLocation.error}</span>
              </div>
            )}

            {storageLocation.pendingConflict && (
              <div className="rounded-lg border border-blue-200 dark:border-blue-900/60 bg-blue-50/70 dark:bg-blue-950/30 p-4 space-y-3">
                <div className="space-y-1">
                  <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                    Existing LifeOS data found in{' '}
                    <span className="font-mono">{storageLocation.pendingConflict.fileName}</span>
                  </p>
                  <p className="text-xs text-slate-600 dark:text-slate-300">
                    Schema v{storageLocation.pendingConflict.schemaVersion} · Exported{' '}
                    {new Date(storageLocation.pendingConflict.exportedAt).toLocaleString()}. Choose whether to load that file (we will download a safety backup of your current browser data first) or overwrite the file with your current data.
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2.5">
                  <button
                    type="button"
                    onClick={() => {
                      void resolveStorageConflictLoad();
                    }}
                    className="px-3.5 py-2 rounded-lg bg-blue-600 text-white text-xs sm:text-sm font-medium hover:bg-blue-700 transition-colors whitespace-nowrap"
                  >
                    Load from file
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      void resolveStorageConflictOverwrite();
                    }}
                    className="px-3.5 py-2 rounded-lg border border-amber-300 dark:border-amber-800 bg-white dark:bg-slate-900 text-amber-800 dark:text-amber-300 text-xs sm:text-sm font-medium hover:bg-amber-50 dark:hover:bg-amber-950/40 transition-colors whitespace-nowrap"
                  >
                    Overwrite file with current data
                  </button>
                  <button
                    type="button"
                    onClick={cancelStorageConflict}
                    className="px-3 py-2 rounded-lg text-xs sm:text-sm font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                  >
                    Cancel
                  </button>
                </div>
              </div>
            )}

            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={() => {
                  void chooseStorageFile();
                }}
                className="inline-flex items-center gap-2 rounded-lg bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 px-3.5 py-2 text-xs sm:text-sm font-medium hover:bg-slate-800 dark:hover:bg-slate-200 transition-colors whitespace-nowrap"
              >
                <FileJson className="h-4 w-4" aria-hidden="true" />
                {storageLocation.mode === 'file' ? 'Change file' : 'Choose file'}
              </button>

              <button
                type="button"
                onClick={() => {
                  void openExistingStorageFile();
                }}
                className="inline-flex items-center gap-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3.5 py-2 text-xs sm:text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors whitespace-nowrap"
              >
                <FolderOpen className="h-4 w-4" aria-hidden="true" />
                Open existing file
              </button>

              {storageLocation.mode === 'file' && storageLocation.status === 'needs-permission' && (
                <button
                  type="button"
                  onClick={() => {
                    void reconnectStorageFile();
                  }}
                  className="inline-flex items-center gap-2 rounded-lg bg-amber-700 text-white px-3.5 py-2 text-xs sm:text-sm font-medium hover:bg-amber-800 transition-colors whitespace-nowrap"
                >
                  <FolderSync className="h-4 w-4" aria-hidden="true" />
                  Reconnect to file
                </button>
              )}

              {storageLocation.mode === 'file' && (
                <>
                  <button
                    type="button"
                    onClick={() => {
                      void saveStorageFileNow();
                    }}
                    disabled={storageLocation.status === 'needs-permission'}
                    className="inline-flex items-center gap-2 rounded-lg border border-slate-300 dark:border-slate-700 px-3.5 py-2 text-xs sm:text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-40 disabled:cursor-not-allowed transition-colors whitespace-nowrap"
                  >
                    <Save className="h-4 w-4" aria-hidden="true" />
                    Save now
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      void disconnectStorageFile();
                    }}
                    className="inline-flex items-center gap-2 rounded-lg border border-red-300 dark:border-red-800 px-3.5 py-2 text-xs sm:text-sm font-medium text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/40 transition-colors whitespace-nowrap"
                  >
                    <Unplug className="h-4 w-4" aria-hidden="true" />
                    Disconnect
                  </button>
                </>
              )}
            </div>
          </>
        )}
      </div>

      {/* Storage Usage Meter */}
      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <HardDrive className="h-4 w-4 text-slate-500 dark:text-slate-400 shrink-0" aria-hidden="true" />
            <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              Local Storage Usage
            </h2>
          </div>
          <span className="font-mono text-xs sm:text-sm text-slate-600 dark:text-slate-300 tabular-nums">
            {formatBytes(usage.usedBytes)} / {formatBytes(usage.quotaBytes)} ({usage.percentUsed.toFixed(2)}%)
          </span>
        </div>

        <div
          role="progressbar"
          aria-valuenow={Math.round(usage.percentUsed)}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-label="Browser local storage usage"
          className="h-2.5 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800"
        >
          <div
            className={`h-full transition-all duration-200 ${
              usage.percentUsed > 85
                ? 'bg-red-600'
                : usage.percentUsed > 60
                  ? 'bg-amber-500'
                  : 'bg-blue-600'
            }`}
            style={{ width: `${Math.max(usage.usedBytes > 0 ? 1 : 0, usage.percentUsed)}%` }}
          />
        </div>

        {usage.keys.length > 0 && (
          <div className="pt-2 border-t border-slate-100 dark:border-slate-800">
            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {usage.keys.map((item) => (
                <div
                  key={item.key}
                  className="py-2 flex items-center justify-between gap-4 text-xs sm:text-sm"
                >
                  <div className="min-w-0">
                    <span className="font-medium text-slate-800 dark:text-slate-200">
                      {item.label}
                    </span>
                    <span className="ml-2 font-mono text-xs text-slate-400 dark:text-slate-500">
                      {item.key}
                    </span>
                  </div>
                  <span className="font-mono text-xs text-slate-600 dark:text-slate-400 tabular-nums shrink-0">
                    {formatBytes(item.bytes)}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Export & Import Backup */}
      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-6">
        <div className="space-y-1">
          <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
            Backup & Restore
          </h2>
          <p className="text-sm text-slate-600 dark:text-slate-400">
            Export all LifeOS collections as a portable JSON file, or import a previous backup.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={handleExport}
            className="inline-flex items-center gap-2 rounded-lg bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 px-4 py-2.5 text-sm font-medium hover:bg-slate-800 dark:hover:bg-slate-200 transition-colors whitespace-nowrap"
          >
            <Download className="h-4 w-4" aria-hidden="true" />
            Export All Data
          </button>

          <label className="inline-flex items-center gap-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-4 py-2.5 text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700 cursor-pointer transition-colors whitespace-nowrap">
            <Upload className="h-4 w-4" aria-hidden="true" />
            <span>Import Backup File</span>
            <input
              ref={fileInputRef}
              type="file"
              accept="application/json,.json"
              onChange={handleFileChange}
              className="sr-only"
            />
          </label>
        </div>

        {exportMessage && (
          <p className="text-xs font-medium text-emerald-600 dark:text-emerald-400">
            {exportMessage}
          </p>
        )}

        {importError && (
          <div className="flex items-start gap-2.5 rounded-lg border border-red-200 dark:border-red-900/60 bg-red-50/70 dark:bg-red-950/30 p-3.5 text-sm text-red-700 dark:text-red-300">
            <AlertCircle className="h-4 w-4 mt-0.5 shrink-0" aria-hidden="true" />
            <span>{importError}</span>
          </div>
        )}

        {importSuccess && (
          <div className="flex items-start gap-2.5 rounded-lg border border-emerald-200 dark:border-emerald-900/60 bg-emerald-50/70 dark:bg-emerald-950/30 p-3.5 text-sm text-emerald-700 dark:text-emerald-300">
            <Check className="h-4 w-4 mt-0.5 shrink-0" aria-hidden="true" />
            <span>{importSuccess}</span>
          </div>
        )}

        {importPreview && (
          <div className="pt-4 border-t border-slate-200 dark:border-slate-800 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
              <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                Import Preview
              </h3>
              <span className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                Schema v{importPreview.schemaVersion} · Exported{' '}
                {new Date(importPreview.exportedAt).toLocaleString()}
              </span>
            </div>

            {importPreview.warnings.length > 0 && (
              <ul className="space-y-1 text-xs text-amber-700 dark:text-amber-300">
                {importPreview.warnings.map((warning) => (
                  <li key={warning}>{warning}</li>
                ))}
              </ul>
            )}

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs sm:text-sm">
                <thead>
                  <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400">
                    <th className="py-2 pr-4 font-medium">Collection</th>
                    <th className="py-2 px-4 font-medium text-right">Existing</th>
                    <th className="py-2 px-4 font-medium text-right">Incoming</th>
                    <th className="py-2 pl-4 font-medium text-right">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {importPreview.summaries.map((item) => (
                    <tr key={item.key}>
                      <td className="py-2 pr-4 font-medium text-slate-800 dark:text-slate-200">
                        {item.label}
                      </td>
                      <td className="py-2 px-4 text-right font-mono tabular-nums text-slate-600 dark:text-slate-400">
                        {item.existingCount}
                      </td>
                      <td className="py-2 px-4 text-right font-mono tabular-nums text-slate-900 dark:text-slate-100">
                        {item.incomingCount}
                      </td>
                      <td className="py-2 pl-4 text-right">
                        {item.valid ? (
                          <span className="text-emerald-600 dark:text-emerald-400 font-medium">
                            Valid
                          </span>
                        ) : (
                          <span className="text-red-600 dark:text-red-400 font-medium">
                            Skipped
                          </span>
                        )}
                      </td>
                    </tr>
                  ))}
                  {(importPreview.validAssets.length > 0 || importPreview.existingAssetsCount > 0) && (
                    <tr>
                      <td className="py-2 pr-4 font-medium text-slate-800 dark:text-slate-200">
                        Doc Images (IndexedDB)
                      </td>
                      <td className="py-2 px-4 text-right font-mono tabular-nums text-slate-600 dark:text-slate-400">
                        {importPreview.existingAssetsCount}
                      </td>
                      <td className="py-2 px-4 text-right font-mono tabular-nums text-slate-900 dark:text-slate-100">
                        {importPreview.validAssets.length}
                      </td>
                      <td className="py-2 pl-4 text-right">
                        <span className="text-emerald-600 dark:text-emerald-400 font-medium">
                          Valid
                        </span>
                      </td>
                    </tr>
                  )}
                  {importPreview.summaries.length === 0 && importPreview.validAssets.length === 0 && (
                    <tr>
                      <td
                        colSpan={4}
                        className="py-4 text-center text-slate-500 dark:text-slate-400"
                      >
                        No collections found in this backup file.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>

            <div className="flex flex-wrap items-center gap-3 pt-2">
              <button
                type="button"
                onClick={() => handleApplyImport('merge')}
                className="px-4 py-2 rounded-lg bg-blue-600 text-white text-sm font-medium hover:bg-blue-700 transition-colors whitespace-nowrap"
              >
                Merge with Existing
              </button>
              <button
                type="button"
                onClick={() => handleApplyImport('replace')}
                className="px-4 py-2 rounded-lg border border-red-300 dark:border-red-800 text-red-600 dark:text-red-400 text-sm font-medium hover:bg-red-50 dark:hover:bg-red-950/40 transition-colors whitespace-nowrap"
              >
                Replace All Data
              </button>
              <button
                type="button"
                onClick={() => setImportPreview(null)}
                className="px-4 py-2 rounded-lg text-slate-600 dark:text-slate-400 text-sm font-medium hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors whitespace-nowrap"
              >
                Cancel
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Offline App (PWA) */}
      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-4">
        <div className="flex items-center gap-2.5">
          <Smartphone className="h-4 w-4 text-slate-500 dark:text-slate-400 shrink-0" aria-hidden="true" />
          <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
            Offline App Installation
          </h2>
        </div>
        <p className="text-sm text-slate-600 dark:text-slate-400">
          Install LifeOS Local Edition on your desktop or mobile home screen to launch directly and work offline.
        </p>

        <div>
          {isInstalled ? (
            <button
              type="button"
              disabled
              className="inline-flex items-center gap-2 rounded-lg border border-emerald-200 dark:border-emerald-900/60 bg-emerald-50/70 dark:bg-emerald-950/30 px-4 py-2.5 text-sm font-medium text-emerald-700 dark:text-emerald-300 opacity-90 cursor-not-allowed whitespace-nowrap"
            >
              <Check className="h-4 w-4 shrink-0" aria-hidden="true" />
              Installed
            </button>
          ) : (
            <button
              type="button"
              onClick={() => {
                if (canInstall) {
                  void install();
                } else {
                  setShowInstallSteps((prev) => !prev);
                }
              }}
              className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-medium text-white hover:bg-blue-700 transition-colors whitespace-nowrap"
            >
              <Download className="h-4 w-4 shrink-0" aria-hidden="true" />
              Install LifeOS
            </button>
          )}
        </div>

        {!isInstalled && !canInstall && isEmbedded && (
          <p className="rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/60 px-3.5 py-2.5 text-xs sm:text-sm text-slate-600 dark:text-slate-400">
            Open the app in its own browser tab to install it.
          </p>
        )}

        {!isInstalled && !canInstall && !isEmbedded && showInstallSteps && (
          isIOS ? (
            <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/60 p-4 space-y-2">
              <div className="flex items-center gap-2 text-sm font-medium text-slate-900 dark:text-slate-100">
                <Share className="h-4 w-4 text-slate-500 dark:text-slate-400 shrink-0" aria-hidden="true" />
                <span>How to install</span>
              </div>
              <ol className="list-decimal list-inside space-y-1 text-xs sm:text-sm text-slate-600 dark:text-slate-400">
                <li>
                  Tap <strong className="font-medium text-slate-900 dark:text-slate-100">Share</strong> in Safari.
                </li>
                <li>
                  Choose <strong className="font-medium text-slate-900 dark:text-slate-100">Add to Home Screen</strong>.
                </li>
                <li>
                  Tap <strong className="font-medium text-slate-900 dark:text-slate-100">Add</strong>.
                </li>
              </ol>
            </div>
          ) : (
            <p className="rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/60 px-3.5 py-2.5 text-xs sm:text-sm text-slate-600 dark:text-slate-400">
              Open the browser menu and choose Install app (Chrome and Edge) or Add to Home Screen (Android).
            </p>
          )
        )}

        <p className="text-xs font-mono text-slate-500 dark:text-slate-400">
          Manifest found: {manifestFound ? 'yes' : 'no'} · Service worker active: {swActive ? 'yes' : 'no'} · Install prompt available: {canInstall ? 'yes' : 'no'}
        </p>
      </div>

      {/* Sample Data (1-Year Benchmark) */}
      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <Database className="h-4 w-4 text-slate-500 dark:text-slate-400 shrink-0" aria-hidden="true" />
            <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              Sample Data (1-Year Testing)
            </h2>
          </div>
          <span className="font-mono text-xs text-slate-600 dark:text-slate-400">
            {sampleDataLoaded ? 'Sample records present' : 'No sample records loaded'}
          </span>
        </div>

        <p className="text-sm text-slate-600 dark:text-slate-400">
          Populate 365 days of realistic sample logs across all five pillars to preview charts, heat maps, and performance. Clearing sample data preserves records you added manually.
        </p>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={() => setShowSampleConfirm(true)}
            className="inline-flex items-center gap-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-4 py-2 text-sm font-medium text-slate-800 dark:text-slate-100 hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors whitespace-nowrap"
          >
            <Database className="h-4 w-4" aria-hidden="true" />
            Load Sample Data
          </button>

          <button
            type="button"
            onClick={handleClearSampleData}
            disabled={!sampleDataLoaded}
            className="inline-flex items-center gap-2 rounded-lg border border-slate-300 dark:border-slate-700 px-4 py-2 text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-40 disabled:cursor-not-allowed transition-colors whitespace-nowrap"
          >
            <Trash2 className="h-4 w-4" aria-hidden="true" />
            Clear Sample Data
          </button>
        </div>

        {sampleMessage && (
          <p role="status" aria-live="polite" className="text-xs font-medium text-emerald-600 dark:text-emerald-400">
            {sampleMessage}
          </p>
        )}

        {showSampleConfirm && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <div
              className="fixed inset-0 bg-slate-950/60 backdrop-blur-xs"
              aria-hidden="true"
              onClick={() => setShowSampleConfirm(false)}
            />
            <div
              role="dialog"
              aria-modal="true"
              aria-labelledby="sample-confirm-title"
              aria-describedby="sample-confirm-description"
              className="relative z-10 w-full max-w-md rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 shadow-xl space-y-4"
            >
              <div className="space-y-1.5">
                <h3
                  id="sample-confirm-title"
                  className="text-base font-semibold text-slate-900 dark:text-slate-100"
                >
                  Load sample data?
                </h3>
                <p
                  id="sample-confirm-description"
                  className="text-sm text-slate-600 dark:text-slate-300"
                >
                  This adds 365 days of fake logs for testing. You can remove them later with Clear Sample Data.
                </p>
              </div>
              <div className="flex flex-wrap items-center justify-end gap-2.5 pt-2">
                <button
                  ref={sampleConfirmCancelRef}
                  type="button"
                  onClick={() => setShowSampleConfirm(false)}
                  className="min-h-[40px] rounded-lg border border-slate-300 dark:border-slate-700 px-4 py-2 text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setShowSampleConfirm(false);
                    handleLoadSampleData();
                  }}
                  className="min-h-[40px] rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
                >
                  Load
                </button>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Danger Zone: Reset All Data */}
      <div className="rounded-xl border border-red-200 dark:border-red-900/60 bg-white dark:bg-slate-900 p-6 space-y-4">
        <div className="space-y-1">
          <h2 className="text-base font-semibold text-red-700 dark:text-red-400">
            Reset All Data
          </h2>
          <p className="text-sm text-slate-600 dark:text-slate-400">
            Permanently delete every record and preference stored in this browser under LifeOS. Type{' '}
            <code className="font-mono font-semibold text-slate-900 dark:text-slate-100">
              RESET
            </code>{' '}
            to confirm.
          </p>
        </div>

        <form onSubmit={handleResetAll} className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 max-w-md">
          <input
            type="text"
            value={resetInput}
            onChange={(e) => {
              setResetInput(e.target.value);
              setResetMessage(null);
            }}
            placeholder="Type RESET to confirm"
            aria-label="Type RESET to confirm deleting all data"
            className="flex-1 min-w-0 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3.5 py-2 font-mono text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-red-500"
          />
          <button
            type="submit"
            disabled={!canReset}
            className="inline-flex items-center justify-center gap-2 px-4 py-2 rounded-lg bg-red-600 text-white text-sm font-medium hover:bg-red-700 disabled:opacity-40 disabled:cursor-not-allowed transition-colors whitespace-nowrap shrink-0"
          >
            <Trash2 className="h-4 w-4" aria-hidden="true" />
            Reset All Data
          </button>
        </form>

        {resetMessage && (
          <p role="status" aria-live="polite" className="text-xs font-medium text-emerald-600 dark:text-emerald-400">
            {resetMessage}
          </p>
        )}
      </div>
        </>
      )}
    </section>
  );
}
