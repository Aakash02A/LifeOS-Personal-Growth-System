import { AlertTriangle, Download, X } from 'lucide-react';

interface BackupReminderBannerProps {
  lastExportAt: string | null;
  onExportNow: () => void;
  onDismiss: () => void;
}

export function BackupReminderBanner({
  lastExportAt,
  onExportNow,
  onDismiss,
}: BackupReminderBannerProps) {
  return (
    <div
      role="region"
      aria-label="Backup reminder"
      className="rounded-xl border border-amber-200 dark:border-amber-900/60 bg-amber-50/80 dark:bg-amber-950/30 px-4 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
    >
      <div className="flex items-start sm:items-center gap-3 min-w-0">
        <AlertTriangle
          className="h-4 w-4 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5 sm:mt-0"
          aria-hidden="true"
        />
        <p className="text-xs sm:text-sm text-amber-900 dark:text-amber-200">
          {lastExportAt
            ? 'Your last local JSON backup is over 14 days old. Export a fresh copy to keep your data safe.'
            : 'You have not exported a local backup yet. Export a JSON copy to protect your browser data.'}
        </p>
      </div>

      <div className="flex items-center gap-2 shrink-0 self-end sm:self-auto">
        <button
          type="button"
          onClick={onExportNow}
          className="min-h-[36px] inline-flex items-center gap-1.5 rounded-lg bg-amber-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-amber-700 transition-colors whitespace-nowrap"
        >
          <Download className="h-3.5 w-3.5" aria-hidden="true" />
          Export Backup
        </button>
        <button
          type="button"
          onClick={onDismiss}
          aria-label="Dismiss backup reminder"
          className="min-h-[36px] min-w-[36px] inline-flex items-center justify-center rounded-lg text-amber-700 dark:text-amber-300 hover:bg-amber-100 dark:hover:bg-amber-900/40 transition-colors"
        >
          <X className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}
