import { Check, Pencil, Plus, Sparkles, X } from 'lucide-react';
import { useMemo, useState, type FormEvent } from 'react';
import { ConfirmDeleteButton } from '../../../components/ConfirmDeleteButton';
import type { LocalDateString } from '../../../types/common';
import { getLocalDateString } from '../../../utils/date';
import type { StressActivity } from '../types';

interface StressTabProps {
  activities: StressActivity[];
  onAddActivity: (title: string) => void;
  onUpdateTitle: (id: string, title: string) => void;
  onToggleDate: (id: string, date: LocalDateString) => void;
  onDeleteActivity: (id: string) => void;
}

export function StressTab({
  activities,
  onAddActivity,
  onUpdateTitle,
  onToggleDate,
  onDeleteActivity,
}: StressTabProps) {
  const today = getLocalDateString();
  const [newTitle, setNewTitle] = useState('');
  const [formError, setFormError] = useState<string | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editingTitle, setEditingTitle] = useState('');

  const handleAddSubmit = (event: FormEvent) => {
    event.preventDefault();
    const trimmed = newTitle.trim();
    if (!trimmed) {
      setFormError('Enter a coping activity name.');
      return;
    }
    onAddActivity(trimmed);
    setNewTitle('');
    setFormError(null);
  };

  const handleSaveEdit = (id: string) => {
    const trimmed = editingTitle.trim();
    if (!trimmed) return;
    onUpdateTitle(id, trimmed);
    setEditingId(null);
    setEditingTitle('');
  };

  // Group all completed dates across activities, newest date first
  const historyByDate = useMemo(() => {
    const map = new Map<LocalDateString, string[]>();
    for (const activity of activities) {
      for (const date of activity.completedDates) {
        const list = map.get(date) ?? [];
        list.push(activity.title);
        map.set(date, list);
      }
    }
    return Array.from(map.entries())
      .sort((a, b) => b[0].localeCompare(a[0]))
      .slice(0, 14);
  }, [activities]);

  const completedTodayCount = useMemo(
    () => activities.filter((a) => a.completedDates.includes(today)).length,
    [activities, today],
  );

  return (
    <div className="space-y-6">
      {/* Editable Coping Activities List */}
      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <div>
            <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              Coping Activities
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Check off activities used today ({today}). Edit, add, or remove items to fit what helps you decompress.
            </p>
          </div>
          <span className="font-mono text-xs font-medium tabular-nums text-slate-600 dark:text-slate-300">
            {completedTodayCount}/{activities.length} used today
          </span>
        </div>

        <form onSubmit={handleAddSubmit} className="space-y-1.5">
          <div className="flex items-center gap-2">
            <input
              type="text"
              maxLength={120}
              value={newTitle}
              onChange={(e) => {
                setNewTitle(e.target.value);
                if (formError) setFormError(null);
              }}
              placeholder="Add coping activity (e.g. Cold splash, Journaling)..."
              aria-label="New coping activity"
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
          {formError && (
            <p className="text-xs font-medium text-red-600 dark:text-red-400">
              {formError}
            </p>
          )}
        </form>

        {activities.length === 0 ? (
          <div className="py-8 text-center border-t border-slate-100 dark:border-slate-800 space-y-1">
            <p className="text-sm font-medium text-slate-700 dark:text-slate-300">
              No coping activities listed
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Add healthy reset activities above (like breathing, walking, or stretching).
            </p>
          </div>
        ) : (
          <ul className="divide-y divide-slate-100 dark:divide-slate-800 border-t border-slate-100 dark:border-slate-800">
            {activities.map((activity) => {
              const usedToday = activity.completedDates.includes(today);
              const isEditing = editingId === activity.id;

              return (
                <li
                  key={activity.id}
                  className="py-3 flex items-center justify-between gap-3"
                >
                  <div className="flex items-center gap-3 min-w-0 flex-1">
                    <button
                      type="button"
                      onClick={() => onToggleDate(activity.id, today)}
                      aria-pressed={usedToday}
                      aria-label={
                        usedToday
                          ? `Unmark "${activity.title}" as used today`
                          : `Mark "${activity.title}" as used today`
                      }
                      className={`min-h-[40px] min-w-[40px] rounded-lg border flex items-center justify-center transition-colors shrink-0 ${
                        usedToday
                          ? 'border-emerald-600 bg-emerald-600 text-white'
                          : 'border-slate-300 dark:border-slate-700 text-slate-400 hover:border-blue-500 hover:text-blue-600'
                      }`}
                    >
                      <Check className="h-4 w-4" aria-hidden="true" />
                    </button>

                    {isEditing ? (
                      <div className="flex items-center gap-2 flex-1 min-w-0">
                        <input
                          type="text"
                          value={editingTitle}
                          maxLength={120}
                          onChange={(e) => setEditingTitle(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') {
                              e.preventDefault();
                              handleSaveEdit(activity.id);
                            } else if (e.key === 'Escape') {
                              setEditingId(null);
                            }
                          }}
                          aria-label="Edit activity title"
                          className="flex-1 min-w-0 rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-2.5 py-1 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
                        />
                        <button
                          type="button"
                          onClick={() => handleSaveEdit(activity.id)}
                          className="px-2.5 py-1 rounded-md bg-blue-600 text-white text-xs font-medium hover:bg-blue-700"
                        >
                          Save
                        </button>
                        <button
                          type="button"
                          onClick={() => setEditingId(null)}
                          aria-label="Cancel rename"
                          className="p-1 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
                        >
                          <X className="h-4 w-4" aria-hidden="true" />
                        </button>
                      </div>
                    ) : (
                      <div className="min-w-0">
                        <span className="text-sm font-medium text-slate-900 dark:text-slate-100 block truncate">
                          {activity.title}
                        </span>
                        <span className="font-mono text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
                          {usedToday ? 'Used today · ' : ''}
                          {activity.completedDates.length}{' '}
                          {activity.completedDates.length === 1 ? 'total use' : 'total uses'}
                        </span>
                      </div>
                    )}
                  </div>

                  {!isEditing && (
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => {
                          setEditingId(activity.id);
                          setEditingTitle(activity.title);
                        }}
                        aria-label={`Edit "${activity.title}"`}
                        className="min-h-[36px] min-w-[36px] inline-flex items-center justify-center rounded-md text-slate-400 hover:text-blue-600 dark:hover:text-blue-400 hover:bg-blue-50 dark:hover:bg-blue-950/30 transition-colors"
                      >
                        <Pencil className="h-4 w-4" aria-hidden="true" />
                      </button>
                      <ConfirmDeleteButton
                        onConfirm={() => onDeleteActivity(activity.id)}
                        label={`Delete coping activity "${activity.title}"`}
                      />
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </div>

      {/* Coping History */}
      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden">
        <div className="px-5 py-3.5 border-b border-slate-100 dark:border-slate-800 flex items-center gap-2">
          <Sparkles className="h-4 w-4 text-teal-600 dark:text-teal-400" aria-hidden="true" />
          <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
            Recent Coping History
          </h3>
        </div>

        {historyByDate.length === 0 ? (
          <div className="p-8 text-center space-y-1">
            <p className="text-sm font-medium text-slate-700 dark:text-slate-300">
              No coping activity history yet
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Check off any activity above when you use it today to build your log.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {historyByDate.map(([date, titles]) => (
              <div
                key={date}
                className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
              >
                <span className="font-mono text-sm font-semibold tabular-nums text-slate-900 dark:text-slate-100">
                  {date}
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {titles.map((title) => (
                    <span
                      key={`${date}-${title}`}
                      className="text-xs px-2.5 py-0.5 rounded-md bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-900/60"
                    >
                      {title}
                    </span>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
