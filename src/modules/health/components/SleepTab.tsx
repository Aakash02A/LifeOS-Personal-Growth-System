import { format, parseISO, subDays } from 'date-fns';
import { Moon, Plus } from 'lucide-react';
import { useMemo, useState, type FormEvent } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { ConfirmDeleteButton } from '../../../components/ConfirmDeleteButton';
import type { ThemeMode } from '../../../types/common';
import { getLocalDateString } from '../../../utils/date';
import {
  computeSleepDurationMinutes,
  formatDurationMinutes,
} from '../services/healthScore';
import type { CreateSleepInput } from '../services/healthService';
import type { SleepLog } from '../types';

interface SleepTabProps {
  sleepLogs: SleepLog[];
  sleepTargetHours: number;
  theme: ThemeMode;
  onAddSleep: (input: CreateSleepInput) => void;
  onDeleteSleep: (id: string) => void;
}

export function SleepTab({
  sleepLogs,
  sleepTargetHours,
  theme,
  onAddSleep,
  onDeleteSleep,
}: SleepTabProps) {
  const today = getLocalDateString();
  const [date, setDate] = useState(today);
  const [bedtime, setBedtime] = useState('23:00');
  const [wakeTime, setWakeTime] = useState('07:00');
  const [quality, setQuality] = useState(4);
  const [formError, setFormError] = useState<string | null>(null);

  const previewDurationMinutes = useMemo(
    () => computeSleepDurationMinutes(bedtime, wakeTime),
    [bedtime, wakeTime],
  );

  const chartData = useMemo(() => {
    const refObj = parseISO(today);
    const byDate = new Map<string, number>();
    for (const log of sleepLogs) {
      byDate.set(log.date, (byDate.get(log.date) ?? 0) + log.durationMinutes);
    }

    const points: Array<{ date: string; label: string; hours: number }> = [];
    for (let offset = 6; offset >= 0; offset -= 1) {
      const d = subDays(refObj, offset);
      const dateStr = format(d, 'yyyy-MM-dd');
      const mins = byDate.get(dateStr) ?? 0;
      points.push({
        date: dateStr,
        label: format(d, 'EEE'),
        hours: Number((mins / 60).toFixed(1)),
      });
    }
    return points;
  }, [sleepLogs, today]);

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    if (!date || !bedtime || !wakeTime) {
      setFormError('Date, bedtime, and wake time are required.');
      return;
    }
    if (previewDurationMinutes <= 0 || previewDurationMinutes > 1440) {
      setFormError('Invalid sleep duration.');
      return;
    }

    onAddSleep({ date, bedtime, wakeTime, quality });
    setFormError(null);
  };

  const isDark = theme === 'dark';
  const gridColor = isDark ? '#1E293B' : '#E2E8F0';
  const axisColor = isDark ? '#94A3B8' : '#64748B';
  const barColor = isDark ? '#60A5FA' : '#2563EB';
  const targetColor = isDark ? '#34D399' : '#16A34A';
  const tooltipBg = isDark ? '#0F172A' : '#FFFFFF';
  const tooltipBorder = isDark ? '#334155' : '#E2E8F0';
  const tooltipText = isDark ? '#F1F5F9' : '#0F172A';

  return (
    <div className="space-y-6">
      {/* Log Sleep Form */}
      <form
        onSubmit={handleSubmit}
        className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
            Log Sleep
          </h2>
          <span className="font-mono text-xs tabular-nums text-slate-600 dark:text-slate-300">
            Duration: <strong>{formatDurationMinutes(previewDurationMinutes)}</strong>
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <label
              htmlFor="sleep-date"
              className="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-1"
            >
              Wake Date
            </label>
            <input
              id="sleep-date"
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 font-mono text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          <div>
            <label
              htmlFor="sleep-bedtime"
              className="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-1"
            >
              Bedtime
            </label>
            <input
              id="sleep-bedtime"
              type="time"
              value={bedtime}
              onChange={(e) => setBedtime(e.target.value)}
              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 font-mono text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          <div>
            <label
              htmlFor="sleep-waketime"
              className="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-1"
            >
              Wake Time
            </label>
            <input
              id="sleep-waketime"
              type="time"
              value={wakeTime}
              onChange={(e) => setWakeTime(e.target.value)}
              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 font-mono text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="space-y-1.5">
            <span className="block text-xs font-medium text-slate-500 dark:text-slate-400">
              Sleep Quality (1 = poor, 5 = rested)
            </span>
            <div role="group" aria-label="Sleep quality" className="inline-flex gap-1.5">
              {[1, 2, 3, 4, 5].map((score) => {
                const active = quality === score;
                return (
                  <button
                    key={score}
                    type="button"
                    onClick={() => setQuality(score)}
                    aria-pressed={active}
                    className={`min-h-[38px] min-w-[38px] rounded-lg border font-mono text-xs font-semibold tabular-nums transition-colors ${
                      active
                        ? 'border-blue-600 bg-blue-600 text-white'
                        : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
                    }`}
                  >
                    {score}
                  </button>
                );
              })}
            </div>
          </div>

          <button
            type="submit"
            className="min-h-[40px] inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 transition-colors whitespace-nowrap self-end"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            Save Sleep
          </button>
        </div>

        {formError && (
          <p className="text-xs font-medium text-red-600 dark:text-red-400">
            {formError}
          </p>
        )}
      </form>

      {/* 7-Day Sleep Chart */}
      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4">
        <div className="flex items-baseline justify-between gap-2">
          <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
            Last 7 Days Sleep
          </h3>
          <span className="text-xs text-slate-500 dark:text-slate-400 font-mono tabular-nums">
            Target: {sleepTargetHours}h
          </span>
        </div>

        <div className="h-56 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              data={chartData}
              margin={{ top: 8, right: 12, left: -16, bottom: 0 }}
            >
              <CartesianGrid stroke={gridColor} strokeDasharray="3 3" vertical={false} />
              <XAxis
                dataKey="label"
                tick={{ fill: axisColor, fontSize: 12 }}
                axisLine={{ stroke: gridColor }}
                tickLine={false}
              />
              <YAxis
                domain={[0, 12]}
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
                formatter={(value) => [`${String(value ?? 0)} hrs`, 'Sleep']}
              />
              <ReferenceLine
                y={sleepTargetHours}
                stroke={targetColor}
                strokeDasharray="4 4"
              />
              <Bar dataKey="hours" fill={barColor} radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Sleep History */}
      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden">
        {sleepLogs.length === 0 ? (
          <div className="p-8 text-center space-y-1.5">
            <p className="text-sm font-medium text-slate-800 dark:text-slate-200">
              No sleep logs recorded yet
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Log bedtime and wake time above to track sleep duration and quality.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {sleepLogs.map((log) => (
              <div
                key={log.id}
                className="p-4 flex items-center justify-between gap-3"
              >
                <div className="flex items-start gap-3 min-w-0">
                  <Moon
                    className="h-4 w-4 text-indigo-500 mt-0.5 shrink-0"
                    aria-hidden="true"
                  />
                  <div className="min-w-0">
                    <p className="font-mono text-sm font-semibold tabular-nums text-slate-900 dark:text-slate-100">
                      {log.date} · {formatDurationMinutes(log.durationMinutes)}
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400 font-mono tabular-nums mt-0.5">
                      {log.bedtime} – {log.wakeTime} · Quality {log.quality}/5
                    </p>
                  </div>
                </div>

                <ConfirmDeleteButton
                  onConfirm={() => onDeleteSleep(log.id)}
                  label={`Delete sleep log on ${log.date}`}
                />
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
