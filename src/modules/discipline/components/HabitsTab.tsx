import { Check, Flame, Plus } from 'lucide-react';
import { useMemo, useState, type FormEvent } from 'react';
import type { WeekStartDay } from '../../../types/common';
import { getLocalDateString } from '../../../utils/date';
import type { CreateHabitInput } from '../services/disciplineService';
import { computeHabitStreaks } from '../services/streaks';
import type { Habit, HabitFrequencyType, HabitLog } from '../types';
import { ConfirmDeleteButton } from '../../../components/ConfirmDeleteButton';

interface HabitsTabProps {
  habits: Habit[];
  habitLogs: HabitLog[];
  weekStartDay: WeekStartDay;
  onAddHabit: (input: CreateHabitInput) => void;
  onToggleHabitToday: (habitId: string, date: string) => void;
  onDeleteHabit: (habitId: string) => void;
}

const WEEKDAYS = [
  { value: 1, short: 'Mon' },
  { value: 2, short: 'Tue' },
  { value: 3, short: 'Wed' },
  { value: 4, short: 'Thu' },
  { value: 5, short: 'Fri' },
  { value: 6, short: 'Sat' },
  { value: 0, short: 'Sun' },
];

function formatFrequencySummary(habit: Habit): string {
  if (habit.frequencyType === 'daily') return 'Daily';
  if (habit.frequencyType === 'weekly_target') {
    return `${habit.weeklyTarget}x per week`;
  }
  const labels = WEEKDAYS.filter((w) => habit.weekdays.includes(w.value)).map(
    (w) => w.short,
  );
  return labels.join(', ');
}

export function HabitsTab({
  habits,
  habitLogs,
  weekStartDay,
  onAddHabit,
  onToggleHabitToday,
  onDeleteHabit,
}: HabitsTabProps) {
  const today = getLocalDateString();

  const [name, setName] = useState('');
  const [frequencyType, setFrequencyType] = useState<HabitFrequencyType>('daily');
  const [weeklyTarget, setWeeklyTarget] = useState(3);
  const [weekdays, setWeekdays] = useState<number[]>([1, 3, 5]);
  const [formError, setFormError] = useState<string | null>(null);

  const logsByHabit = useMemo(() => {
    const map = new Map<string, string[]>();
    for (const log of habitLogs) {
      if (!log.completed) continue;
      const existing = map.get(log.habitId) ?? [];
      existing.push(log.date);
      map.set(log.habitId, existing);
    }
    return map;
  }, [habitLogs]);

  const toggleWeekday = (day: number) => {
    setWeekdays((prev) =>
      prev.includes(day) ? prev.filter((d) => d !== day) : [...prev, day],
    );
    if (formError) setFormError(null);
  };

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    const trimmed = name.trim();
    if (!trimmed) {
      setFormError('Habit name is required.');
      return;
    }
    if (frequencyType === 'specific_weekdays' && weekdays.length === 0) {
      setFormError('Select at least one weekday.');
      return;
    }

    onAddHabit({
      name: trimmed,
      frequencyType,
      weeklyTarget: Math.min(7, Math.max(1, weeklyTarget)),
      weekdays: frequencyType === 'specific_weekdays' ? weekdays : [],
    });

    setName('');
    setFormError(null);
  };

  return (
    <div className="space-y-6">
      <form
        onSubmit={handleSubmit}
        className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 sm:p-5 space-y-4"
      >
        <div className="flex flex-col sm:flex-row gap-3">
          <input
            type="text"
            value={name}
            onChange={(e) => {
              setName(e.target.value);
              if (formError) setFormError(null);
            }}
            placeholder="New habit (e.g., 20-minute walk, No sugar)..."
            aria-label="Habit name"
            maxLength={100}
            className="flex-1 min-w-0 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3.5 py-2.5 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
          <button
            type="submit"
            className="min-h-[42px] inline-flex items-center justify-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 transition-colors whitespace-nowrap shrink-0"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            Add Habit
          </button>
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center gap-4">
          <div
            role="group"
            aria-label="Habit frequency"
            className="inline-flex p-1 rounded-lg bg-slate-100 dark:bg-slate-800 self-start"
          >
            {(
              [
                { value: 'daily', label: 'Daily' },
                { value: 'weekly_target', label: 'Weekly Target' },
                { value: 'specific_weekdays', label: 'Weekdays' },
              ] as const
            ).map((opt) => {
              const active = frequencyType === opt.value;
              return (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => {
                    setFrequencyType(opt.value);
                    if (formError) setFormError(null);
                  }}
                  className={`min-h-[36px] px-3 py-1.5 text-xs sm:text-sm font-medium rounded-md transition-colors whitespace-nowrap ${
                    active
                      ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-xs'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>

          {frequencyType === 'weekly_target' && (
            <div className="flex items-center gap-2">
              <label
                htmlFor="habit-weekly-target"
                className="text-xs font-medium text-slate-600 dark:text-slate-400 whitespace-nowrap"
              >
                Times per week:
              </label>
              <input
                id="habit-weekly-target"
                type="number"
                min={1}
                max={7}
                value={weeklyTarget}
                onChange={(e) => setWeeklyTarget(Number(e.target.value) || 1)}
                className="w-16 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-2.5 py-1.5 font-mono text-sm text-slate-900 dark:text-slate-100 tabular-nums focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
          )}

          {frequencyType === 'specific_weekdays' && (
            <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Select weekdays">
              {WEEKDAYS.map((day) => {
                const selected = weekdays.includes(day.value);
                return (
                  <button
                    key={day.value}
                    type="button"
                    onClick={() => toggleWeekday(day.value)}
                    aria-pressed={selected}
                    className={`min-h-[36px] min-w-[42px] px-2.5 py-1 rounded-lg border text-xs font-medium transition-colors ${
                      selected
                        ? 'border-blue-600 bg-blue-50 text-blue-700 dark:border-blue-500 dark:bg-blue-950/60 dark:text-blue-300'
                        : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800'
                    }`}
                  >
                    {day.short}
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {formError && (
          <p className="text-xs font-medium text-red-600 dark:text-red-400">{formError}</p>
        )}
      </form>

      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden">
        {habits.length === 0 ? (
          <div className="p-8 text-center space-y-1.5">
            <p className="text-sm font-medium text-slate-800 dark:text-slate-200">
              No habits tracked yet
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Add a daily, weekly target, or weekday-specific habit above to start building streaks.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {habits.map((habit) => {
              const dates = logsByHabit.get(habit.id) ?? [];
              const streak = computeHabitStreaks(habit, dates, today, weekStartDay);
              const doneToday = streak.completedOnReferenceDate;

              return (
                <div
                  key={habit.id}
                  className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-slate-50/70 dark:hover:bg-slate-800/40 transition-colors"
                >
                  <div className="flex items-start sm:items-center gap-3.5 min-w-0 flex-1">
                    <button
                      type="button"
                      onClick={() => onToggleHabitToday(habit.id, today)}
                      aria-pressed={doneToday}
                      aria-label={
                        doneToday
                          ? `Undo ${habit.name} for today`
                          : `Complete ${habit.name} for today`
                      }
                      className={`min-h-[44px] min-w-[44px] rounded-xl border flex items-center justify-center transition-colors shrink-0 ${
                        doneToday
                          ? 'border-emerald-600 bg-emerald-600 text-white'
                          : 'border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-400 hover:border-blue-500 hover:text-blue-600'
                      }`}
                    >
                      <Check className="h-5 w-5" aria-hidden="true" />
                    </button>

                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-semibold text-slate-900 dark:text-slate-100 truncate">
                        {habit.name}
                      </p>
                      <div className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-slate-500 dark:text-slate-400">
                        <span>{formatFrequencySummary(habit)}</span>
                        {streak.unit === 'weeks' && streak.weekTarget !== undefined && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="font-mono tabular-nums">
                              This week: {streak.weekCompletions ?? 0}/{streak.weekTarget}
                            </span>
                          </>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center justify-between sm:justify-end gap-4 pl-14 sm:pl-0">
                    <div className="flex items-center gap-4 text-xs">
                      <div className="flex items-center gap-1.5">
                        <Flame
                          className={`h-4 w-4 ${
                            streak.current > 0
                              ? 'text-amber-500'
                              : 'text-slate-300 dark:text-slate-600'
                          }`}
                          aria-hidden="true"
                        />
                        <span className="font-mono tabular-nums font-semibold text-slate-900 dark:text-slate-100">
                          {streak.current}
                        </span>
                        <span className="text-slate-500 dark:text-slate-400">
                          {streak.unit === 'weeks' ? 'wk' : 'd'} current
                        </span>
                      </div>

                      <span aria-hidden="true" className="text-slate-300 dark:text-slate-700">
                        ·
                      </span>

                      <div className="text-slate-500 dark:text-slate-400">
                        <span className="font-mono tabular-nums font-medium text-slate-700 dark:text-slate-300">
                          {streak.longest}
                        </span>{' '}
                        best
                      </div>
                    </div>

                    <ConfirmDeleteButton
                      onConfirm={() => onDeleteHabit(habit.id)}
                      label={`Delete habit ${habit.name}`}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
