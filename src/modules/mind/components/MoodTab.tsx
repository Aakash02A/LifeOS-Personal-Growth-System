import { Check, Plus, Smile } from 'lucide-react';
import { useEffect, useMemo, useState, type FormEvent } from 'react';
import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { ConfirmDeleteButton } from '../../../components/ConfirmDeleteButton';
import type { LocalDateString, ThemeMode, WeekStartDay } from '../../../types/common';
import { getLocalDateString } from '../../../utils/date';
import { buildMoodHeatmapGrid, buildMoodTrendSeries } from '../services/mindScore';
import type { UpsertMoodInput } from '../services/mindService';
import type { MoodLog, MoodScore } from '../types';

const MOOD_LEVELS: Array<{ score: MoodScore; label: string; activeClass: string; heatClass: string }> = [
  {
    score: 1,
    label: 'Low',
    activeClass: 'border-rose-600 bg-rose-600 text-white',
    heatClass: 'bg-rose-500 dark:bg-rose-600 text-white',
  },
  {
    score: 2,
    label: 'Down',
    activeClass: 'border-amber-500 bg-amber-500 text-white',
    heatClass: 'bg-amber-400 dark:bg-amber-500 text-slate-950',
  },
  {
    score: 3,
    label: 'Okay',
    activeClass: 'border-slate-500 bg-slate-600 text-white',
    heatClass: 'bg-slate-400 dark:bg-slate-500 text-white',
  },
  {
    score: 4,
    label: 'Good',
    activeClass: 'border-teal-600 bg-teal-600 text-white',
    heatClass: 'bg-teal-400 dark:bg-teal-500 text-slate-950',
  },
  {
    score: 5,
    label: 'Great',
    activeClass: 'border-emerald-600 bg-emerald-600 text-white',
    heatClass: 'bg-emerald-500 dark:bg-emerald-500 text-white',
  },
];

const PRESET_MOOD_TAGS = [
  'calm',
  'anxious',
  'tired',
  'productive',
  'focused',
  'stressed',
  'grateful',
  'energized',
];

interface MoodTabProps {
  moodLogs: MoodLog[];
  theme: ThemeMode;
  weekStartDay: WeekStartDay;
  onUpsertMood: (input: UpsertMoodInput) => void;
  onDeleteMood: (id: string) => void;
}

export function MoodTab({
  moodLogs,
  theme,
  weekStartDay,
  onUpsertMood,
  onDeleteMood,
}: MoodTabProps) {
  const today = getLocalDateString();
  const [selectedDate, setSelectedDate] = useState<LocalDateString>(today);

  const existingForDate = useMemo(
    () => moodLogs.find((m) => m.date === selectedDate) ?? null,
    [moodLogs, selectedDate],
  );

  const [score, setScore] = useState<MoodScore>(existingForDate?.score ?? 4);
  const [tags, setTags] = useState<string[]>(existingForDate?.tags ?? []);
  const [customTagInput, setCustomTagInput] = useState('');
  const [note, setNote] = useState(existingForDate?.note ?? '');
  const [savedNotice, setSavedNotice] = useState(false);

  useEffect(() => {
    if (existingForDate) {
      setScore(existingForDate.score);
      setTags(existingForDate.tags);
      setNote(existingForDate.note);
    } else {
      setScore(4);
      setTags([]);
      setNote('');
    }
  }, [existingForDate, selectedDate]);

  const heatmapGrid = useMemo(
    () => buildMoodHeatmapGrid(moodLogs, today, weekStartDay, 12),
    [moodLogs, today, weekStartDay],
  );

  const trendSeries = useMemo(
    () => buildMoodTrendSeries(moodLogs, today, 30),
    [moodLogs, today],
  );

  const toggleTag = (tag: string) => {
    const normalized = tag.trim().toLowerCase();
    setTags((prev) =>
      prev.includes(normalized)
        ? prev.filter((t) => t !== normalized)
        : prev.length < 12
          ? [...prev, normalized]
          : prev,
    );
  };

  const handleAddCustomTag = () => {
    const cleaned = customTagInput.trim().toLowerCase();
    if (!cleaned) return;
    if (!tags.includes(cleaned) && tags.length < 12) {
      setTags((prev) => [...prev, cleaned.slice(0, 32)]);
    }
    setCustomTagInput('');
  };

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    onUpsertMood({
      date: selectedDate,
      score,
      tags,
      note,
    });
    setSavedNotice(true);
    window.setTimeout(() => setSavedNotice(false), 2000);
  };

  const isDark = theme === 'dark';
  const gridColor = isDark ? '#1E293B' : '#E2E8F0';
  const axisColor = isDark ? '#94A3B8' : '#64748B';
  const lineColor = isDark ? '#34D399' : '#059669';
  const tooltipBg = isDark ? '#0F172A' : '#FFFFFF';
  const tooltipBorder = isDark ? '#334155' : '#E2E8F0';
  const tooltipText = isDark ? '#F1F5F9' : '#0F172A';

  const getHeatCellClass = (cellScore: MoodScore | null, isFuture: boolean) => {
    if (isFuture) {
      return 'bg-slate-100/50 dark:bg-slate-800/30 border-transparent opacity-40 cursor-default';
    }
    if (cellScore === null) {
      return 'bg-slate-100 dark:bg-slate-800 border-slate-200/70 dark:border-slate-700/70 hover:border-slate-400';
    }
    const found = MOOD_LEVELS.find((l) => l.score === cellScore);
    return `${found?.heatClass ?? 'bg-slate-400'} border-transparent hover:opacity-90`;
  };

  return (
    <div className="space-y-6">
      {/* Daily Mood Entry Form */}
      <form
        onSubmit={handleSubmit}
        className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-5"
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              {existingForDate ? 'Edit Mood Check-in' : 'Log Daily Mood'}
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              One editable entry per day. Select a date or click any square in the calendar heat map.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <label htmlFor="mood-date" className="sr-only">
              Mood date
            </label>
            <input
              id="mood-date"
              type="date"
              max={today}
              value={selectedDate}
              onChange={(e) => {
                if (e.target.value) setSelectedDate(e.target.value);
              }}
              className="rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-1.5 font-mono text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
        </div>

        {/* 1-5 Selection */}
        <div className="space-y-2">
          <span className="block text-xs font-medium text-slate-500 dark:text-slate-400">
            How are you feeling? (1 = Low, 5 = Great)
          </span>
          <div
            role="group"
            aria-label="Mood rating 1 to 5"
            className="grid grid-cols-5 gap-2"
          >
            {MOOD_LEVELS.map((level) => {
              const active = score === level.score;
              return (
                <button
                  key={level.score}
                  type="button"
                  onClick={() => setScore(level.score)}
                  aria-pressed={active}
                  className={`min-h-[48px] rounded-lg border px-2 py-2 flex flex-col items-center justify-center gap-0.5 transition-colors ${
                    active
                      ? level.activeClass
                      : 'border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'
                  }`}
                >
                  <span className="font-mono text-sm font-bold tabular-nums">
                    {level.score}
                  </span>
                  <span className="text-[11px] font-medium truncate max-w-full">
                    {level.label}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Tags */}
        <div className="space-y-2">
          <span className="block text-xs font-medium text-slate-500 dark:text-slate-400">
            Tags (optional)
          </span>
          <div className="flex flex-wrap gap-1.5">
            {Array.from(new Set([...PRESET_MOOD_TAGS, ...tags])).map((tag) => {
              const active = tags.includes(tag);
              return (
                <button
                  key={tag}
                  type="button"
                  onClick={() => toggleTag(tag)}
                  aria-pressed={active}
                  className={`px-2.5 py-1 rounded-md border text-xs font-medium transition-colors ${
                    active
                      ? 'border-blue-600 bg-blue-50 text-blue-700 dark:bg-blue-950/60 dark:text-blue-300 dark:border-blue-500'
                      : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'
                  }`}
                >
                  #{tag}
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-2 max-w-xs pt-1">
            <input
              type="text"
              value={customTagInput}
              onChange={(e) => setCustomTagInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  handleAddCustomTag();
                }
              }}
              maxLength={32}
              placeholder="Add custom tag..."
              aria-label="Add custom mood tag"
              className="flex-1 min-w-0 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-1.5 text-xs text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
            <button
              type="button"
              onClick={handleAddCustomTag}
              className="min-h-[32px] px-2.5 py-1 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 whitespace-nowrap"
            >
              Add tag
            </button>
          </div>
        </div>

        {/* Note */}
        <div>
          <label
            htmlFor="mood-note"
            className="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-1"
          >
            Note (optional)
          </label>
          <textarea
            id="mood-note"
            rows={2}
            maxLength={1000}
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="What influenced your mood today?"
            className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <button
              type="submit"
              className="min-h-[40px] inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 transition-colors whitespace-nowrap"
            >
              {existingForDate ? (
                <>
                  <Check className="h-4 w-4" aria-hidden="true" />
                  Update Mood
                </>
              ) : (
                <>
                  <Plus className="h-4 w-4" aria-hidden="true" />
                  Save Mood
                </>
              )}
            </button>

            {savedNotice && (
              <span className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-600 dark:text-emerald-400">
                <Check className="h-3.5 w-3.5" aria-hidden="true" />
                Saved for {selectedDate}
              </span>
            )}
          </div>

          {existingForDate && (
            <ConfirmDeleteButton
              onConfirm={() => onDeleteMood(existingForDate.id)}
              label={`Delete mood entry for ${selectedDate}`}
            />
          )}
        </div>
      </form>

      {/* Calendar Heat Map + 30-Day Trend Chart */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Calendar Heat Map (12 weeks) */}
        <div className="lg:col-span-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4">
          <div className="flex items-baseline justify-between gap-2">
            <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              Mood Calendar (12 Weeks)
            </h3>
            <span className="text-xs text-slate-500 dark:text-slate-400">
              Click day to edit
            </span>
          </div>

          <div className="overflow-x-auto pb-1">
            <div className="inline-flex gap-2">
              {/* Weekday labels column */}
              <div className="grid grid-rows-7 gap-1.5 pr-1 text-[10px] font-mono text-slate-400 dark:text-slate-500">
                {heatmapGrid.weekdayLabels.map((label) => (
                  <span key={label} className="h-5 flex items-center">
                    {label}
                  </span>
                ))}
              </div>

              {/* Week columns */}
              <div className="flex gap-1.5">
                {heatmapGrid.weeks.map((week, wIdx) => (
                  <div key={week[0]?.date ?? wIdx} className="grid grid-rows-7 gap-1.5">
                    {week.map((day) => {
                      const isSelected = day.date === selectedDate;
                      return (
                        <button
                          key={day.date}
                          type="button"
                          disabled={day.isFuture}
                          onClick={() => setSelectedDate(day.date)}
                          title={
                            day.score !== null
                              ? `${day.date}: ${day.score}/5`
                              : `${day.date}: No entry`
                          }
                          aria-label={
                            day.score !== null
                              ? `${day.date}, mood ${day.score} out of 5`
                              : `${day.date}, no mood logged`
                          }
                          className={`h-5 w-5 rounded-xs border transition-all ${getHeatCellClass(
                            day.score,
                            day.isFuture,
                          )} ${
                            isSelected
                              ? 'ring-2 ring-blue-600 ring-offset-1 dark:ring-offset-slate-900'
                              : ''
                          }`}
                        />
                      );
                    })}
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className="flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400 pt-1 border-t border-slate-100 dark:border-slate-800">
            <span>Scale:</span>
            <div className="flex items-center gap-1.5">
              <span className="inline-block h-3 w-3 rounded-xs bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700" title="None" />
              {MOOD_LEVELS.map((l) => (
                <span
                  key={l.score}
                  className={`inline-block h-3 w-3 rounded-xs ${l.heatClass}`}
                  title={`${l.score}: ${l.label}`}
                />
              ))}
              <span className="font-mono ml-1">1→5</span>
            </div>
          </div>
        </div>

        {/* 30-Day Trend Chart */}
        <div className="lg:col-span-7 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4">
          <div className="flex items-baseline justify-between gap-2">
            <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              30-Day Mood Trend
            </h3>
            <span className="font-mono text-xs text-slate-500 dark:text-slate-400 tabular-nums">
              {moodLogs.length} {moodLogs.length === 1 ? 'entry' : 'entries'} total
            </span>
          </div>

          {moodLogs.length === 0 ? (
            <div className="h-52 flex flex-col items-center justify-center text-center border border-dashed border-slate-200 dark:border-slate-800 rounded-lg p-6">
              <p className="text-sm font-medium text-slate-700 dark:text-slate-300">
                No mood entries yet
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                Log your mood above to see your 30-day trend line.
              </p>
            </div>
          ) : (
            <div className="h-52 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart
                  data={trendSeries}
                  margin={{ top: 8, right: 12, left: -20, bottom: 0 }}
                >
                  <CartesianGrid stroke={gridColor} strokeDasharray="3 3" vertical={false} />
                  <XAxis
                    dataKey="label"
                    interval={4}
                    tick={{ fill: axisColor, fontSize: 11 }}
                    axisLine={{ stroke: gridColor }}
                    tickLine={false}
                  />
                  <YAxis
                    domain={[1, 5]}
                    ticks={[1, 2, 3, 4, 5]}
                    tick={{ fill: axisColor, fontSize: 12 }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: tooltipBg,
                      borderColor: tooltipBorder,
                      borderRadius: '0.5rem',
                      color: tooltipText,
                      fontSize: '0.75rem',
                    }}
                    formatter={(value) => [
                      value !== null && value !== undefined ? `${String(value)} / 5` : 'No entry',
                      'Mood',
                    ]}
                  />
                  <Line
                    type="monotone"
                    dataKey="score"
                    stroke={lineColor}
                    strokeWidth={2.5}
                    connectNulls
                    dot={{ r: 3.5, fill: lineColor }}
                    activeDot={{ r: 5 }}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>
      </div>

      {/* Recent Mood Entries */}
      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden">
        <div className="px-5 py-3.5 border-b border-slate-100 dark:border-slate-800">
          <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
            Mood History
          </h3>
        </div>
        {moodLogs.length === 0 ? (
          <div className="p-8 text-center space-y-1">
            <p className="text-sm font-medium text-slate-700 dark:text-slate-300">
              No mood check-ins recorded yet
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Start with today&apos;s check-in above.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {moodLogs.map((entry) => {
              const level = MOOD_LEVELS.find((l) => l.score === entry.score);
              return (
                <div
                  key={entry.id}
                  className="p-4 flex items-start justify-between gap-3"
                >
                  <div className="flex items-start gap-3 min-w-0 flex-1">
                    <Smile
                      className="h-4 w-4 text-emerald-600 dark:text-emerald-400 mt-1 shrink-0"
                      aria-hidden="true"
                    />
                    <div className="min-w-0 space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono text-sm font-semibold tabular-nums text-slate-900 dark:text-slate-100">
                          {entry.date}
                        </span>
                        <span className="font-mono text-xs font-medium px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-200 tabular-nums">
                          {entry.score}/5 · {level?.label}
                        </span>
                        <button
                          type="button"
                          onClick={() => setSelectedDate(entry.date)}
                          className="text-xs font-medium text-blue-600 dark:text-blue-400 hover:underline"
                        >
                          Edit
                        </button>
                      </div>
                      {entry.tags.length > 0 && (
                        <div className="flex flex-wrap gap-1">
                          {entry.tags.map((tag) => (
                            <span
                              key={tag}
                              className="text-[11px] px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300"
                            >
                              #{tag}
                            </span>
                          ))}
                        </div>
                      )}
                      {entry.note && (
                        <p className="text-sm text-slate-600 dark:text-slate-400 break-words">
                          {entry.note}
                        </p>
                      )}
                    </div>
                  </div>
                  <ConfirmDeleteButton
                    onConfirm={() => onDeleteMood(entry.id)}
                    label={`Delete mood log on ${entry.date}`}
                  />
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
