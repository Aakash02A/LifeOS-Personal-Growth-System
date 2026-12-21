import { Lock, Moon, Sun } from 'lucide-react';
import { NavLink } from 'react-router-dom';
import { getPillarColor } from '../app/brandTheme';
import { NAV_DESTINATIONS } from '../app/navigation';
import { useSettings } from '../app/useSettings';
import type { PillarId } from '../dashboard/services/scores';
import { useOnlineStatus } from '../utils/usePwaInstall';
import { PWAInstallButton } from './PWAInstallButton';

const PILLAR_ORDER: PillarId[] = ['health', 'mind', 'learn', 'money', 'discipline'];

export function Sidebar() {
  const { settings, toggleTheme, hasAppLock, lockApp } = useSettings();
  const isOnline = useOnlineStatus();
  const isDark = settings.theme === 'dark';

  return (
    <aside className="hidden md:flex md:w-64 md:flex-col md:fixed md:top-0 md:bottom-0 md:left-0 md:h-screen print:hidden border-r border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
      <div className="p-5 border-b border-slate-200 dark:border-slate-800 shrink-0">
        <div className="flex items-center gap-3">
          <img
            src={isDark ? '/brand/symbol-color-dark.svg' : '/brand/symbol-color-light.svg'}
            alt="LifeOS"
            className="h-10 w-10 shrink-0 block"
          />
          <div className="flex flex-col min-w-0 font-['Manrope',system-ui,sans-serif]">
            <span className="text-[24px] leading-none tracking-[-0.03em] whitespace-nowrap">
              <span className="font-semibold text-[#0B3D2E] dark:text-white">Life</span>
              <span className="font-extrabold text-[#0E9F6E] dark:text-[#34D399]">OS</span>
            </span>
            <span className="text-[12px] font-medium tracking-[0.01em] leading-[1.3] mt-[3px] text-[#5B6B64] dark:text-[#93A69D] whitespace-nowrap">
              Grow with purpose
            </span>
          </div>
        </div>
        <div aria-hidden="true" className="mt-4 flex items-center gap-[2px] h-[3px]">
          {PILLAR_ORDER.map((pillarId) => (
            <span
              key={pillarId}
              className="h-full flex-1 rounded-full"
              style={{ backgroundColor: getPillarColor(pillarId, settings.theme) }}
            />
          ))}
        </div>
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
                `group relative flex items-center gap-3 px-3 py-2.5 text-sm font-medium transition-colors whitespace-nowrap ${
                  isActive
                    ? 'rounded-r-lg bg-[#E6F8EF] text-[#0B3D2E] dark:bg-[rgba(52,211,153,0.12)] dark:text-[#E8F3EE]'
                    : 'rounded-lg text-[#5B6B64] dark:text-[#93A69D] hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-[#0B3D2E] dark:hover:text-[#E8F3EE]'
                }`
              }
            >
              {({ isActive }) => (
                <>
                  {isActive && (
                    <span
                      aria-hidden="true"
                      className="absolute left-0 top-0 bottom-0 w-[3px] bg-[#0E9F6E] dark:bg-[#34D399]"
                    />
                  )}
                  <Icon
                    className={`h-5 w-5 shrink-0 transition-colors ${
                      isActive
                        ? 'text-[#0E9F6E] dark:text-[#34D399]'
                        : 'text-[#5B6B64] dark:text-[#93A69D] group-hover:text-[#0E9F6E] dark:group-hover:text-[#34D399]'
                    }`}
                    strokeWidth={1.75}
                    aria-hidden="true"
                  />
                  <span className="truncate">{item.label}</span>
                </>
              )}
            </NavLink>
          );
        })}
      </nav>

      <div className="mt-auto shrink-0 p-3 border-t border-slate-200 dark:border-slate-800 space-y-1.5">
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
