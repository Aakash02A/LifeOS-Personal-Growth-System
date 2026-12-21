import { Lock, Moon, Sun } from 'lucide-react';
import { NavLink } from 'react-router-dom';
import { NAV_DESTINATIONS } from '../app/navigation';
import { useSettings } from '../app/useSettings';
import { useOnlineStatus } from '../utils/usePwaInstall';
import { PWAInstallButton } from './PWAInstallButton';

export function Sidebar() {
  const { settings, toggleTheme, hasAppLock, lockApp } = useSettings();
  const isOnline = useOnlineStatus();
  const isDark = settings.theme === 'dark';

  return (
    <aside className="hidden md:flex md:w-64 md:flex-col md:fixed md:inset-y-0 print:hidden border-r border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
      <div className="px-5 py-5 border-b border-slate-200 dark:border-slate-800">
        <span className="font-display text-lg font-bold tracking-tight text-slate-900 dark:text-slate-100 whitespace-nowrap block">
          LifeOS
        </span>
        <span className="text-xs text-slate-500 dark:text-slate-400 block mt-0.5 truncate">
          Personal Growth Tracker
        </span>
      </div>

      <nav aria-label="Primary" className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
        {NAV_DESTINATIONS.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.path}
              to={item.path}
              end={item.path === '/'}
              className={({ isActive }) =>
                `flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors whitespace-nowrap ${
                  isActive
                    ? 'bg-blue-50 text-blue-700 dark:bg-blue-950/60 dark:text-blue-300'
                    : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-slate-100'
                }`
              }
            >
              <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span className="truncate">{item.label}</span>
            </NavLink>
          );
        })}
      </nav>

      <div className="p-3 border-t border-slate-200 dark:border-slate-800 space-y-1.5">
        <PWAInstallButton variant="sidebar" />

        {hasAppLock && (
          <button
            type="button"
            onClick={lockApp}
            className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 whitespace-nowrap"
          >
            <Lock className="h-4 w-4 text-slate-500 dark:text-slate-400 shrink-0" aria-hidden="true" />
            <span>Lock Screen</span>
          </button>
        )}

        <div className="flex items-center justify-between px-3 py-1.5">
          <span
            role="status"
            aria-live="polite"
            className="inline-flex items-center gap-2 text-xs font-medium text-slate-500 dark:text-slate-400"
          >
            <span
              className={`h-2 w-2 rounded-full shrink-0 ${
                isOnline ? 'bg-emerald-500' : 'bg-red-500'
              }`}
              aria-hidden="true"
            />
            <span>{isOnline ? 'Online' : 'Offline'}</span>
          </span>

          <button
            type="button"
            onClick={toggleTheme}
            className="min-h-[36px] min-w-[36px] flex items-center justify-center rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
            aria-label={`Switch to ${isDark ? 'light' : 'dark'} theme`}
            title={isDark ? 'Switch to light theme' : 'Switch to dark theme'}
          >
            {isDark ? (
              <Sun className="h-4 w-4 text-amber-400" aria-hidden="true" />
            ) : (
              <Moon className="h-4 w-4 text-slate-500" aria-hidden="true" />
            )}
          </button>
        </div>
      </div>
    </aside>
  );
}
