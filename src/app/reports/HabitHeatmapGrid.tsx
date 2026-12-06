import { Flame } from 'lucide-react';
import { Link } from 'react-router-dom';
import type { HabitHeatmapCellStatus, HabitHeatmapEntry } from './reportsService';

interface HabitHeatmapGridProps {
  entries: HabitHeatmapEntry[];
}

function getCellClass(status: HabitHeatmapCellStatus): string {
  switch (status) {
    case 'completed':
      return 'bg-emerald-600 dark:bg-emerald-500 border-transparent';
    case 'missed':
      return 'bg-slate-200 dark:bg-slate-700 border-slate-300/60 dark:border-slate-600/60';
    case 'unscheduled':
      return 'bg-slate-50 dark:bg-slate-800/40 border-slate-200/50 dark:border-slate-800';
    case 'future':
      return 'bg-transparent border-slate-200/30 dark:border-slate-800/30 opacity-40';
  }
}

export function HabitHeatmapGrid({ entries }: HabitHeatmapGridProps) {
  if (entries.length === 0) {
    return (
      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-8 text-center space-y-2">
        <p className="text-sm font-medium text-slate-800 dark:text-slate-200">
          No habits created yet
        </p>
        <p className="text-xs text-slate-500 dark:text-slate-400">
          Add daily or weekly habits in Discipline to see per-habit consistency heat maps here.
        </p>
        <div className="pt-1 print:hidden">
          <Link
            to="/discipline"
            className="inline-flex items-center px-3.5 py-2 rounded-lg bg-blue-600 text-xs font-medium text-white hover:bg-blue-700 transition-colors"
          >
            Go to Discipline
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
        <span>12-week daily completion grid per habit</span>
        <div className="flex items-center gap-3">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-3 w-3 rounded-xs bg-emerald-600 dark:bg-emerald-500 inline-block" />
            Completed
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-3 w-3 rounded-xs bg-slate-200 dark:bg-slate-700 inline-block" />
            Scheduled / Missed
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-3 w-3 rounded-xs border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/40 inline-block" />
            Rest day
          </span>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {entries.map((entry) => (
          <article
            key={entry.habit.id}
            className="print-avoid-break rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 print:bg-white print:border-slate-300 p-5 space-y-4"
          >
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div className="space-y-0.5 min-w-0">
                <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100 print:text-slate-900 truncate">
                  {entry.habit.name}
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 font-mono tabular-nums">
                  {entry.consistencyPercent}% consistency · {entry.completionsInWindow}/
                  {entry.scheduledInWindow}
                </p>
              </div>

              <div className="flex items-center gap-3 text-xs font-mono tabular-nums shrink-0">
                <span className="inline-flex items-center gap-1 text-slate-700 dark:text-slate-200 print:text-slate-900">
                  <Flame
                    className={`h-3.5 w-3.5 ${
                      entry.currentStreak > 0
                        ? 'text-amber-500'
                        : 'text-slate-300 dark:text-slate-600'
                    }`}
                    aria-hidden="true"
                  />
                  {entry.currentStreak}
                  {entry.habit.frequencyType === 'weekly_target' ? 'w' : 'd'}
                </span>
                <span className="text-slate-500 dark:text-slate-400">
                  Best: {entry.longestStreak}
                  {entry.habit.frequencyType === 'weekly_target' ? 'w' : 'd'}
                </span>
              </div>
            </div>

            <div className="overflow-x-auto pb-1">
              <div className="inline-flex gap-2">
                <div className="grid grid-rows-7 gap-1 pr-1 text-[10px] font-mono text-slate-400 dark:text-slate-500">
                  {entry.weekdayLabels.map((label) => (
                    <span key={label} className="h-4 flex items-center">
                      {label}
                    </span>
                  ))}
                </div>

                <div className="flex gap-1">
                  {entry.weeks.map((week, wIdx) => (
                    <div
                      key={week[0]?.date ?? wIdx}
                      className="grid grid-rows-7 gap-1"
                    >
                      {week.map((cell) => (
                        <div
                          key={cell.date}
                          title={`${cell.date}: ${cell.status}`}
                          aria-label={`${entry.habit.name} on ${cell.date}: ${cell.status}`}
                          className={`h-4 w-4 rounded-xs border ${getCellClass(cell.status)}`}
                        />
                      ))}
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}
