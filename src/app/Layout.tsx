import { Lock, Moon, Sun } from 'lucide-react';
import { Outlet } from 'react-router-dom';
import { AppLockScreen } from '../components/AppLockScreen';
import { MobileTabBar } from '../components/MobileTabBar';
import { OfflineIndicator } from '../components/OfflineIndicator';
import { OnboardingModal } from '../components/OnboardingModal';
import { PWAInstallButton } from '../components/PWAInstallButton';
import { RecoveryScreen } from '../components/RecoveryScreen';
import { Sidebar } from '../components/Sidebar';
import { useSettings } from './useSettings';

export function Layout() {
  const { settings, toggleTheme, corruptedEntries, isAppLocked, hasAppLock, lockApp } =
    useSettings();
  const isDark = settings.theme === 'dark';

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
        {/* Non-sticky mobile header keeps total fixed mobile chrome under 10% viewport height */}
        <header className="md:hidden print:hidden flex items-center justify-between px-4 h-14 border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
          <div className="min-w-0">
            <span className="font-display text-base font-bold tracking-tight text-slate-900 dark:text-slate-100 whitespace-nowrap">
              LifeOS
            </span>
            <span className="ml-2 text-xs text-slate-500 dark:text-slate-400 truncate">
              {settings.profileName}
            </span>
          </div>

          <div className="flex items-center gap-1.5">
            <PWAInstallButton variant="compact" />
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
        </header>

        <main
          id="main-content"
          tabIndex={-1}
          className="flex-1 w-full max-w-6xl print:max-w-none mx-auto px-4 sm:px-6 lg:px-8 py-6 lg:py-8 pb-24 md:pb-10 print:p-0 focus:outline-none"
        >
          <OfflineIndicator />
          <Outlet />
        </main>
      </div>

      <MobileTabBar />

      {!settings.onboardingCompleted && <OnboardingModal />}
    </div>
  );
}
