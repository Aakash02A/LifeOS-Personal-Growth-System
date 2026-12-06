import { Droplets, Smile, Wallet, Wind, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';

type QuickLogKind = 'water' | 'mood' | 'expense' | 'meditation';

interface QuickLogMeta {
  kind: QuickLogKind;
  label: string;
  title: string;
  moduleName: string;
  route: string;
  description: string;
  icon: typeof Droplets;
}

const QUICK_LOG_ACTIONS: QuickLogMeta[] = [
  {
    kind: 'water',
    label: 'Water',
    title: 'Log Water Intake',
    moduleName: 'Physical Health',
    route: '/health',
    description:
      'Hydration tracking will connect directly to the Physical Health module once it is built. You can preview the Physical Health workspace anytime.',
    icon: Droplets,
  },
  {
    kind: 'mood',
    label: 'Mood',
    title: 'Log Mood Check-in',
    moduleName: 'Mental Health',
    route: '/mind',
    description:
      'Mood check-ins will save directly to the Mental Health module once it is built. You can preview the Mental Health workspace anytime.',
    icon: Smile,
  },
  {
    kind: 'expense',
    label: 'Expense',
    title: 'Log Expense',
    moduleName: 'Financial Management',
    route: '/money',
    description:
      'Expense logging in minor units (cents) will connect directly to the Finance module once it is built. You can preview the Finance workspace anytime.',
    icon: Wallet,
  },
  {
    kind: 'meditation',
    label: 'Meditation',
    title: 'Log Meditation Session',
    moduleName: 'Mental Health',
    route: '/mind',
    description:
      'Meditation timer and session logs will connect directly to the Mental Health module once it is built. You can preview the Mental Health workspace anytime.',
    icon: Wind,
  },
];

export function QuickLogBar() {
  const [activeKind, setActiveKind] = useState<QuickLogKind | null>(null);

  const activeMeta =
    QUICK_LOG_ACTIONS.find((item) => item.kind === activeKind) ?? null;

  useEffect(() => {
    if (!activeKind) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setActiveKind(null);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activeKind]);

  return (
    <>
      <div
        role="group"
        aria-label="Quick log actions"
        className="flex flex-wrap items-center gap-2"
      >
        {QUICK_LOG_ACTIONS.map((action) => {
          const Icon = action.icon;
          return (
            <button
              key={action.kind}
              type="button"
              onClick={() => setActiveKind(action.kind)}
              className="min-h-[42px] inline-flex items-center gap-2 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-3.5 py-2 text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 hover:border-slate-300 dark:hover:border-slate-700 transition-colors whitespace-nowrap"
            >
              <Icon className="h-4 w-4 text-blue-600 dark:text-blue-400 shrink-0" aria-hidden="true" />
              <span>{action.label}</span>
            </button>
          );
        })}
      </div>

      {activeMeta && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="fixed inset-0 bg-slate-950/50 backdrop-blur-xs"
            onClick={() => setActiveKind(null)}
            aria-hidden="true"
          />
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="quick-log-modal-title"
            className="relative z-10 w-full max-w-md rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-4 shadow-lg"
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <activeMeta.icon
                  className="h-5 w-5 text-blue-600 dark:text-blue-400 shrink-0"
                  aria-hidden="true"
                />
                <h3
                  id="quick-log-modal-title"
                  className="text-base font-semibold text-slate-900 dark:text-slate-100"
                >
                  {activeMeta.title}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setActiveKind(null)}
                aria-label="Close modal"
                className="min-h-[36px] min-w-[36px] inline-flex items-center justify-center rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
              {activeMeta.description}
            </p>

            <div className="pt-2 flex items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setActiveKind(null)}
                className="min-h-[40px] px-4 py-2 rounded-lg border border-slate-300 dark:border-slate-700 text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors whitespace-nowrap"
              >
                Close
              </button>
              <Link
                to={activeMeta.route}
                onClick={() => setActiveKind(null)}
                className="min-h-[40px] inline-flex items-center px-4 py-2 rounded-lg bg-blue-600 text-sm font-medium text-white hover:bg-blue-700 transition-colors whitespace-nowrap"
              >
                Open {activeMeta.moduleName}
              </Link>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
