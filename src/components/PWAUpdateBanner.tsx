import { RefreshCw, X } from 'lucide-react';
import { usePwaUpdate } from '../app/pwaUpdater';

export function PWAUpdateBanner() {
  const { updateAvailable, isUpdating, applyUpdate, dismissUpdate } = usePwaUpdate();

  if (!updateAvailable) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="mb-4 print:hidden flex flex-wrap items-center justify-between gap-2 rounded-lg border border-blue-200 dark:border-blue-900/60 bg-blue-50 dark:bg-blue-950/30 px-3.5 py-2.5 text-xs font-medium text-blue-900 dark:text-blue-100"
    >
      <div className="flex items-center gap-2">
        <RefreshCw
          className={`h-3.5 w-3.5 shrink-0 ${isUpdating ? 'animate-spin' : ''}`}
          aria-hidden="true"
        />
        <span>A new version of LifeOS is ready. Your local data will stay intact.</span>
      </div>
      <div className="flex items-center gap-1.5">
        <button
          type="button"
          disabled={isUpdating}
          onClick={() => {
            void applyUpdate();
          }}
          className="rounded-md bg-blue-600 hover:bg-blue-700 disabled:opacity-60 text-white px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap"
        >
          {isUpdating ? 'Updating…' : 'Update now'}
        </button>
        <button
          type="button"
          disabled={isUpdating}
          onClick={dismissUpdate}
          aria-label="Dismiss update notification"
          className="rounded-md p-1 text-blue-700 dark:text-blue-300 hover:bg-blue-100 dark:hover:bg-blue-900/40 transition-colors"
        >
          <X className="h-3.5 w-3.5" aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}
