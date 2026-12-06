import { AlertTriangle, Download, RotateCcw, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { useSettings } from '../app/useSettings';

export function RecoveryScreen() {
  const {
    corruptedEntries,
    resetCorruptedKeys,
    resetAllData,
    downloadRawDiagnostic,
  } = useSettings();

  const [confirmResetAll, setConfirmResetAll] = useState(false);

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 dark:bg-slate-950 dark:text-slate-100 flex items-center justify-center p-4 sm:p-8">
      <div className="w-full max-w-2xl rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 sm:p-8">
        <div className="flex items-start gap-4">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-red-50 text-red-600 dark:bg-red-950/60 dark:text-red-400">
            <AlertTriangle className="h-5 w-5" aria-hidden="true" />
          </div>
          <div className="min-w-0 flex-1">
            <h1 className="text-xl font-semibold tracking-tight text-slate-900 dark:text-slate-100">
              Data Recovery Required
            </h1>
            <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
              One or more local storage collections failed validation. Your other valid data has not been touched. Choose a recovery action below to continue safely.
            </p>
          </div>
        </div>

        <div className="mt-6 space-y-3">
          {corruptedEntries.map((entry) => (
            <div
              key={entry.key}
              className="rounded-lg border border-red-200 dark:border-red-900/60 bg-red-50/50 dark:bg-red-950/20 p-4"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="font-mono text-xs font-medium text-red-700 dark:text-red-300">
                  {entry.key}
                </span>
                <span className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                  {new Date(entry.detectedAt).toLocaleTimeString()}
                </span>
              </div>
              <p className="mt-1.5 text-xs text-slate-700 dark:text-slate-300 break-words">
                {entry.error}
              </p>
            </div>
          ))}
        </div>

        <div className="mt-6 flex flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-center gap-3">
          <button
            type="button"
            onClick={() => resetCorruptedKeys(corruptedEntries.map((e) => e.key))}
            className="inline-flex items-center justify-center gap-2 rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-medium text-white hover:bg-blue-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 whitespace-nowrap"
          >
            <RotateCcw className="h-4 w-4" aria-hidden="true" />
            Reset Corrupted Keys Only
          </button>

          <button
            type="button"
            onClick={downloadRawDiagnostic}
            className="inline-flex items-center justify-center gap-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-4 py-2.5 text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 whitespace-nowrap"
          >
            <Download className="h-4 w-4" aria-hidden="true" />
            Download Raw Snapshot
          </button>

          {!confirmResetAll ? (
            <button
              type="button"
              onClick={() => setConfirmResetAll(true)}
              className="inline-flex items-center justify-center gap-2 rounded-lg border border-red-200 dark:border-red-900/60 px-4 py-2.5 text-sm font-medium text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-500 whitespace-nowrap sm:ml-auto"
            >
              <Trash2 className="h-4 w-4" aria-hidden="true" />
              Reset All Data
            </button>
          ) : (
            <button
              type="button"
              onClick={resetAllData}
              className="inline-flex items-center justify-center gap-2 rounded-lg bg-red-600 px-4 py-2.5 text-sm font-medium text-white hover:bg-red-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-500 whitespace-nowrap sm:ml-auto"
            >
              Confirm Full Reset
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
