import { AlertCircle, FolderSync, Lock, Moon, Sun } from 'lucide-react';
import { Link, Outlet } from 'react-router-dom';
import { AppLockScreen } from '../components/AppLockScreen';
import { MobileTabBar } from '../components/MobileTabBar';
import { OnboardingModal } from '../components/OnboardingModal';
import { PWAInstallButton } from '../components/PWAInstallButton';
import { PWAUpdateBanner } from '../components/PWAUpdateBanner';
import { RecoveryScreen } from '../components/RecoveryScreen';
import { Sidebar } from '../components/Sidebar';
import { WelcomeModal } from '../components/WelcomeModal';
import { useOnlineStatus } from '../utils/usePwaInstall';
import { useSettings } from './useSettings';
import { getActiveWelcomeModal } from './welcomeFlow';

export function Layout() {
  const {
    settings,
    updateSettings,
    toggleTheme,
    corruptedEntries,
    isAppLocked,
    hasAppLock,
    lockApp,
    storageLocation,
    storageRevision,
    reconnectStorageFile,
  } = useSettings();
  const isOnline = useOnlineStatus();
  const isDark = settings.theme === 'dark';
  const activeWelcomeModal = getActiveWelcomeModal(settings);

  if (corruptedEntries.length > 0) {
    return <RecoveryScreen />;
  }

  if (isAppLocked) {
    return <AppLockScreen />;
  }

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 dark:bg-slate-950 dark:text-slate-100">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:rounded-lg focus:bg-blue-600 focus:px-4 focus:py-2 focus:text-sm focus:font-medium focus:text-white focus:shadow-lg"
      >
        Skip to main content
      </a>

      <Sidebar />

      <div className="md:pl-64 print:pl-0 flex flex-col min-h-screen">
        <header className="md:hidden print:hidden fixed top-0 left-0 right-0 z-40 pt-[env(safe-area-inset-top)] border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
          <div className="flex items-center justify-between gap-2 px-4 h-14">
          <div className="flex items-center gap-2 min-w-0">
            <span className="font-display text-base font-bold tracking-tight text-slate-900 dark:text-slate-100 whitespace-nowrap shrink-0">
              LifeOS
            </span>
            <span className="text-xs text-slate-500 dark:text-slate-400 truncate">
              {settings.profileName}
            </span>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <PWAInstallButton variant="compact" />
            <span
              role="status"
              aria-live="polite"
              className="inline-flex items-center gap-1.5 text-[11px] font-medium text-slate-500 dark:text-slate-400 whitespace-nowrap shrink-0 pr-1"
            >
              <span
                className={`h-1.5 w-1.5 rounded-full shrink-0 ${
                  isOnline ? 'bg-emerald-500' : 'bg-red-500'
                }`}
                aria-hidden="true"
              />
              <span>{isOnline ? 'Online' : 'Offline'}</span>
            </span>
            {hasAppLock && (
              <button
                type="button"
                onClick={lockApp}
                className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
                aria-label="Lock screen"
              >
                <Lock className="h-4 w-4" aria-hidden="true" />
              </button>
            )}
            <button
              type="button"
              onClick={toggleTheme}
              className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
              aria-label={`Switch to ${isDark ? 'light' : 'dark'} theme`}
            >
              {isDark ? (
                <Sun className="h-5 w-5 text-amber-400" aria-hidden="true" />
              ) : (
                <Moon className="h-5 w-5" aria-hidden="true" />
              )}
            </button>
          </div>
          </div>
        </header>

        <main
          id="main-content"
          tabIndex={-1}
          className="flex-1 w-full max-w-6xl print:max-w-none mx-auto px-4 sm:px-6 lg:px-8 pt-[calc(5rem+env(safe-area-inset-top))] pb-[calc(6rem+env(safe-area-inset-bottom))] md:py-8 md:pb-10 print:p-0 focus:outline-none"
        >
          <PWAUpdateBanner />

          {storageLocation.mode === 'file' && storageLocation.status === 'needs-permission' && (
            <div
              role="region"
              aria-label="Reconnect storage file"
              className="mb-4 print:hidden flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 rounded-xl border border-amber-300 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/40 px-4 py-3 text-sm text-amber-950 dark:text-amber-100"
            >
              <div className="flex items-start gap-2.5">
                <FolderSync className="h-4 w-4 shrink-0 mt-0.5 text-amber-700 dark:text-amber-300" aria-hidden="true" />
                <div>
                  <p className="font-medium">
                    Reconnect to{' '}
                    <span className="font-mono">{storageLocation.fileName ?? 'your LifeOS file'}</span>
                  </p>
                  <p className="text-xs text-amber-800 dark:text-amber-300">
                    Your browser requires a click to grant file access again. Until reconnected, changes remain cached locally.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  void reconnectStorageFile();
                }}
                className="self-start sm:self-center shrink-0 rounded-lg bg-amber-700 hover:bg-amber-800 text-white px-3.5 py-2 text-xs font-medium transition-colors whitespace-nowrap"
              >
                Reconnect to file
              </button>
            </div>
          )}

          {storageLocation.mode === 'file' && storageLocation.status === 'error' && storageLocation.error && (
            <div
              role="alert"
              className="mb-4 print:hidden flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 rounded-xl border border-red-200 dark:border-red-900/60 bg-red-50 dark:bg-red-950/30 px-4 py-3 text-sm text-red-900 dark:text-red-200"
            >
              <div className="flex items-start gap-2.5">
                <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" aria-hidden="true" />
                <span>{storageLocation.error}</span>
              </div>
              <Link
                to="/settings"
                className="self-start sm:self-center shrink-0 rounded-lg border border-red-300 dark:border-red-800 px-3 py-1.5 text-xs font-medium hover:bg-red-100 dark:hover:bg-red-900/40 transition-colors whitespace-nowrap"
              >
                Manage in Settings
              </Link>
            </div>
          )}

          <Outlet key={storageRevision} />
        </main>
      </div>

      <MobileTabBar />

      {activeWelcomeModal === 'welcome' && (
        <WelcomeModal onGetStarted={() => updateSettings({ hasSeenWelcome: true })} />
      )}
      {activeWelcomeModal === 'setup' && <OnboardingModal />}
    </div>
  );
}
