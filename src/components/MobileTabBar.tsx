import { MoreHorizontal, X } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import { MOBILE_PRIMARY_PATHS, NAV_DESTINATIONS } from '../app/navigation';

const CLOSE_ANIMATION_MS = 320;

export function MobileTabBar() {
  const [moreMounted, setMoreMounted] = useState(false);
  const [moreVisible, setMoreVisible] = useState(false);
  const closeTimerRef = useRef<number | null>(null);
  const rafRef = useRef<number | null>(null);
  const hasHistoryEntryRef = useRef(false);
  const location = useLocation();

  const clearPendingTimers = useCallback(() => {
    if (closeTimerRef.current !== null) {
      window.clearTimeout(closeTimerRef.current);
      closeTimerRef.current = null;
    }
    if (rafRef.current !== null) {
      window.cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
  }, []);

  const openMore = useCallback(() => {
    clearPendingTimers();
    setMoreMounted(true);
    setMoreVisible(false);

    if (!hasHistoryEntryRef.current && typeof window !== 'undefined') {
      window.history.pushState({ lifeosMoreSheet: true }, '');
      hasHistoryEntryRef.current = true;
    }

    rafRef.current = window.requestAnimationFrame(() => {
      rafRef.current = window.requestAnimationFrame(() => {
        setMoreVisible(true);
        rafRef.current = null;
      });
    });
  }, [clearPendingTimers]);

  const closeMore = useCallback(
    (options?: { fromPopState?: boolean; fromNavigation?: boolean }) => {
      if (!moreMounted) return;
      clearPendingTimers();
      setMoreVisible(false);

      if (options?.fromNavigation) {
        hasHistoryEntryRef.current = false;
      } else if (!options?.fromPopState && hasHistoryEntryRef.current && typeof window !== 'undefined') {
        hasHistoryEntryRef.current = false;
        window.history.back();
      }

      closeTimerRef.current = window.setTimeout(() => {
        setMoreMounted(false);
        closeTimerRef.current = null;
      }, CLOSE_ANIMATION_MS);
    },
    [clearPendingTimers, moreMounted],
  );

  useEffect(() => {
    if (!moreMounted) return;

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        closeMore();
      }
    };

    const onPopState = () => {
      if (hasHistoryEntryRef.current) {
        hasHistoryEntryRef.current = false;
        closeMore({ fromPopState: true });
      }
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('popstate', onPopState);

    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('popstate', onPopState);
    };
  }, [moreMounted, closeMore]);

  useEffect(() => clearPendingTimers, [clearPendingTimers]);

  const primaryItems = NAV_DESTINATIONS.filter((item) =>
    MOBILE_PRIMARY_PATHS.includes(item.path),
  );
  const overflowItems = NAV_DESTINATIONS.filter(
    (item) => !MOBILE_PRIMARY_PATHS.includes(item.path),
  );

  const isOverflowActive = overflowItems.some((item) =>
    item.path === '/'
      ? location.pathname === '/'
      : location.pathname.startsWith(item.path),
  );

  return (
    <>
      {moreMounted && (
        <div className="md:hidden fixed inset-0 z-50 flex flex-col justify-end">
          <div
            className={`fixed inset-0 bg-slate-950/50 backdrop-blur-xs transition-opacity will-change-[opacity] ${
              moreVisible
                ? 'opacity-100 duration-300 ease-out'
                : 'opacity-0 duration-300 ease-in pointer-events-none'
            }`}
            onClick={() => closeMore()}
            aria-hidden="true"
          />
          <div
            role="dialog"
            aria-modal="true"
            aria-label="More navigation destinations"
            className={`relative z-10 max-h-[85dvh] overflow-y-auto overscroll-contain rounded-t-2xl border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-4 pt-3 pb-[calc(1.5rem+env(safe-area-inset-bottom))] transition-transform will-change-transform ${
              moreVisible
                ? 'translate-y-0 duration-[320ms] ease-[cubic-bezier(0.22,1,0.36,1)]'
                : 'translate-y-full duration-300 ease-in'
            }`}
          >
            <div className="w-10 h-1 rounded-full bg-slate-300 dark:bg-slate-700 mx-auto mb-4" />
            <div className="flex items-center justify-between mb-3">
              <span className="font-display text-sm font-semibold text-slate-900 dark:text-slate-100">
                All Modules
              </span>
              <button
                type="button"
                onClick={() => closeMore()}
                className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
                aria-label="Close menu"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>
            <div className="grid grid-cols-2 gap-2">
              {overflowItems.map((item) => {
                const Icon = item.icon;
                return (
                  <NavLink
                    key={item.path}
                    to={item.path}
                    onClick={() => closeMore({ fromNavigation: true })}
                    className={({ isActive }) =>
                      `min-h-[48px] flex items-center gap-3 px-3.5 py-2.5 rounded-xl border text-sm font-medium transition-colors whitespace-nowrap ${
                        isActive
                          ? 'border-blue-200 dark:border-blue-900 bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300'
                          : 'border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800'
                      }`
                    }
                  >
                    <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                    <span className="truncate">{item.shortLabel}</span>
                  </NavLink>
                );
              })}
            </div>
          </div>
        </div>
      )}

      <nav
        aria-label="Mobile Navigation"
        className="md:hidden print:hidden fixed bottom-0 left-0 right-0 z-40 pb-[env(safe-area-inset-bottom)] border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900"
      >
        <div className="grid grid-cols-5 h-16">
          {primaryItems.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.path}
                to={item.path}
                end={item.path === '/'}
                className={({ isActive }) =>
                  `min-h-[44px] flex flex-col items-center justify-center gap-1 px-1 text-[11px] font-medium transition-colors whitespace-nowrap ${
                    isActive
                      ? 'text-blue-600 dark:text-blue-400'
                      : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
                  }`
                }
              >
                <Icon className="h-5 w-5 shrink-0" aria-hidden="true" />
                <span className="truncate max-w-full">{item.shortLabel}</span>
              </NavLink>
            );
          })}

          <button
            type="button"
            onClick={openMore}
            aria-expanded={moreVisible}
            className={`min-h-[44px] flex flex-col items-center justify-center gap-1 px-1 text-[11px] font-medium transition-colors whitespace-nowrap ${
              isOverflowActive || moreVisible
                ? 'text-blue-600 dark:text-blue-400'
                : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
            }`}
          >
            <MoreHorizontal className="h-5 w-5 shrink-0" aria-hidden="true" />
            <span>More</span>
          </button>
        </div>
      </nav>
    </>
  );
}
