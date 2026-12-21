import { ArrowDown, ArrowUp, Check, Moon, Plus, Sun } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { getLocalDateString } from '../../../utils/date';
import type { Routine, RoutinePeriod } from '../types';
import { ConfirmDeleteButton } from '../../../components/ConfirmDeleteButton';

interface RoutinesTabProps {
  routines: Routine[];
  onAddItem: (period: RoutinePeriod, title: string) => void;
  onToggleItemToday: (routineId: string, itemId: string, today: string) => void;
  onMoveItem: (routineId: string, itemId: string, direction: 'up' | 'down') => void;
  onDeleteItem: (routineId: string, itemId: string) => void;
}

export function RoutinesTab({
  routines,
  onAddItem,
  onToggleItemToday,
  onMoveItem,
  onDeleteItem,
}: RoutinesTabProps) {
  const today = getLocalDateString();
  const [inputs, setInputs] = useState<Record<RoutinePeriod, string>>({
    morning: '',
    evening: '',
  });
  const [errors, setErrors] = useState<Record<RoutinePeriod, string | null>>({
    morning: null,
    evening: null,
  });

  const orderedRoutines = (['morning', 'evening'] as const)
    .map((period) => routines.find((r) => r.period === period))
    .filter((r): r is Routine => Boolean(r));

  const handleSubmit = (period: RoutinePeriod, event: FormEvent) => {
    event.preventDefault();
    const trimmed = inputs[period].trim();
    if (!trimmed) {
      setErrors((prev) => ({ ...prev, [period]: 'Enter a step before adding.' }));
      return;
    }
    onAddItem(period, trimmed);
    setInputs((prev) => ({ ...prev, [period]: '' }));
    setErrors((prev) => ({ ...prev, [period]: null }));
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
      {orderedRoutines.map((routine) => {
        const sortedItems = [...routine.items].sort((a, b) => a.order - b.order);
        const completedIds =
          routine.lastCompletedDate === today
            ? routine.completedItemIdsForDate
            : [];
        const completedCount = sortedItems.filter((item) =>
          completedIds.includes(item.id),
        ).length;

        const isMorning = routine.period === 'morning';

        return (
          <div
            key={routine.id}
            className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4"
          >
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5 min-w-0">
                {isMorning ? (
                  <Sun className="h-5 w-5 text-amber-500 shrink-0" aria-hidden="true" />
                ) : (
                  <Moon className="h-5 w-5 text-[#0E9F6E] dark:text-[#34D399] shrink-0" aria-hidden="true" />
                )}
                <div>
                  <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                    {routine.name}
                  </h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Resets automatically each day
                  </p>
                </div>
              </div>

              <span className="font-mono text-xs tabular-nums font-medium text-slate-600 dark:text-slate-300 shrink-0">
                {completedCount}/{sortedItems.length} today
              </span>
            </div>

            <form
              onSubmit={(e) => handleSubmit(routine.period, e)}
              className="space-y-1.5"
            >
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  value={inputs[routine.period]}
                  onChange={(e) => {
                    const val = e.target.value;
                    setInputs((prev) => ({ ...prev, [routine.period]: val }));
                    if (errors[routine.period]) {
                      setErrors((prev) => ({ ...prev, [routine.period]: null }));
                    }
                  }}
                  placeholder={`Add ${routine.period} step...`}
                  aria-label={`Add ${routine.period} routine step`}
                  maxLength={140}
                  className="flex-1 min-w-0 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
                <button
                  type="submit"
                  className="min-h-[38px] inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-3.5 py-2 text-sm font-medium text-white hover:bg-blue-700 transition-colors whitespace-nowrap shrink-0"
                >
                  <Plus className="h-4 w-4" aria-hidden="true" />
                  Add
                </button>
              </div>
              {errors[routine.period] && (
                <p className="text-xs font-medium text-red-600 dark:text-red-400">
                  {errors[routine.period]}
                </p>
              )}
            </form>

            {sortedItems.length === 0 ? (
              <div className="py-8 text-center border-t border-slate-100 dark:border-slate-800">
                <p className="text-sm font-medium text-slate-700 dark:text-slate-300">
                  No {routine.period} checklist steps yet
                </p>
                <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                  Add ordered steps above to build a repeatable daily flow.
                </p>
              </div>
            ) : (
              <ol className="divide-y divide-slate-100 dark:divide-slate-800 border-t border-slate-100 dark:border-slate-800">
                {sortedItems.map((item, idx) => {
                  const checked = completedIds.includes(item.id);
                  return (
                    <li
                      key={item.id}
                      className="py-3 flex items-center justify-between gap-2"
                    >
                      <div className="flex items-center gap-3 min-w-0 flex-1">
                        <button
                          type="button"
                          onClick={() =>
                            onToggleItemToday(routine.id, item.id, today)
                          }
                          aria-pressed={checked}
                          aria-label={
                            checked
                              ? `Uncheck ${item.title}`
                              : `Check off ${item.title}`
                          }
                          className={`h-6 w-6 min-h-[24px] min-w-[24px] rounded-md border flex items-center justify-center transition-colors shrink-0 ${
                            checked
                              ? 'border-blue-600 bg-blue-600 text-white'
                              : 'border-slate-300 dark:border-slate-600 hover:border-blue-500'
                          }`}
                        >
                          {checked && <Check className="h-3.5 w-3.5" aria-hidden="true" />}
                        </button>

                        <span className="font-mono text-xs text-slate-400 dark:text-slate-500 tabular-nums shrink-0">
                          {idx + 1}.
                        </span>

                        <span
                          className={`text-sm break-words ${
                            checked
                              ? 'line-through text-slate-400 dark:text-slate-500'
                              : 'text-slate-800 dark:text-slate-200'
                          }`}
                        >
                          {item.title}
                        </span>
                      </div>

                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => onMoveItem(routine.id, item.id, 'up')}
                          disabled={idx === 0}
                          aria-label={`Move ${item.title} up`}
                          className="min-h-[36px] min-w-[36px] inline-flex items-center justify-center rounded-md text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
                        >
                          <ArrowUp className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onMoveItem(routine.id, item.id, 'down')}
                          disabled={idx === sortedItems.length - 1}
                          aria-label={`Move ${item.title} down`}
                          className="min-h-[36px] min-w-[36px] inline-flex items-center justify-center rounded-md text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
                        >
                          <ArrowDown className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                        <ConfirmDeleteButton
                          onConfirm={() => onDeleteItem(routine.id, item.id)}
                          label={`Delete step ${item.title}`}
                        />
                      </div>
                    </li>
                  );
                })}
              </ol>
            )}
          </div>
        );
      })}
    </div>
  );
}
