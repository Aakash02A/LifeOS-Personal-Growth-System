import { ChevronDown, ChevronUp, SlidersHorizontal } from 'lucide-react';
import { Link } from 'react-router-dom';
import {
  getPillarFormulas,
  type ReportSettingsInputs,
} from './reportsService';

interface FormulaPanelProps {
  settings: ReportSettingsInputs;
  open: boolean;
  onToggle: () => void;
}

export function FormulaPanel({ settings, open, onToggle }: FormulaPanelProps) {
  const formulas = getPillarFormulas(settings);

  return (
    <section
      aria-label="How pillar scores are calculated"
      className="print-avoid-break rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 print:bg-white print:border-slate-300"
    >
      <button
        type="button"
        onClick={onToggle}
        aria-expanded={open}
        className="w-full px-5 py-4 flex items-center justify-between gap-3 text-left hover:bg-slate-50 dark:hover:bg-slate-800/50 rounded-xl transition-colors"
      >
        <div className="space-y-0.5">
          <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100 print:text-slate-900">
            How is this calculated?
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Daily 0–100 scoring formulas for all five pillars and your overall daily score.
          </p>
        </div>
        <span className="print:hidden text-slate-500 dark:text-slate-400 shrink-0">
          {open ? (
            <ChevronUp className="h-4 w-4" aria-hidden="true" />
          ) : (
            <ChevronDown className="h-4 w-4" aria-hidden="true" />
          )}
        </span>
      </button>

      {open && (
        <div className="px-5 pb-5 pt-2 border-t border-slate-100 dark:border-slate-800 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600 dark:text-slate-300">
            <span>
              <strong>Daily Overall Score</strong> = average of all 5 daily pillar scores (0–100).
            </span>
            <Link
              to="/settings"
              className="print:hidden inline-flex items-center gap-1.5 font-medium text-blue-600 dark:text-blue-400 hover:underline whitespace-nowrap"
            >
              <SlidersHorizontal className="h-3.5 w-3.5" aria-hidden="true" />
              Edit targets in Settings
            </Link>
          </div>

          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {formulas.map((item) => (
              <div key={item.id} className="py-3 first:pt-0 last:pb-0 space-y-1.5">
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100 print:text-slate-900">
                    {item.label}
                  </h3>
                  <span className="font-mono text-xs text-slate-500 dark:text-slate-400">
                    {item.formula}
                  </span>
                </div>
                <ul className="grid grid-cols-1 sm:grid-cols-2 gap-1 text-xs text-slate-600 dark:text-slate-300">
                  {item.components.map((line) => (
                    <li key={line}>· {line}</li>
                  ))}
                </ul>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  {item.targetSummary}
                </p>
              </div>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}
