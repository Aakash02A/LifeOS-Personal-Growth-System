import { Plus, Scale } from 'lucide-react';
import { useMemo, useState, type FormEvent } from 'react';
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
import type { ThemeMode } from '../../../types/common';
import { getLocalDateString } from '../../../utils/date';
import type { CreateBodyMetricInput } from '../services/healthService';
import type { BodyMetric } from '../types';

interface ProgressTabProps {
  bodyMetrics: BodyMetric[];
  theme: ThemeMode;
  onAddMetric: (input: CreateBodyMetricInput) => void;
  onDeleteMetric: (id: string) => void;
}

export function ProgressTab({
  bodyMetrics,
  theme,
  onAddMetric,
  onDeleteMetric,
}: ProgressTabProps) {
  const [date, setDate] = useState(getLocalDateString());
  const [weightKg, setWeightKg] = useState('');
  const [waistCm, setWaistCm] = useState('');
  const [chestCm, setChestCm] = useState('');
  const [armsCm, setArmsCm] = useState('');
  const [notes, setNotes] = useState('');
  const [formError, setFormError] = useState<string | null>(null);

  const chronological = useMemo(
    () =>
      [...bodyMetrics].sort(
        (a, b) => a.date.localeCompare(b.date) || a.createdAt.localeCompare(b.createdAt),
      ),
    [bodyMetrics],
  );

  const latestWeight =
    chronological.length > 0
      ? chronological[chronological.length - 1].weightKg
      : null;
  const weightDelta =
    chronological.length >= 2
      ? Number(
          (
            chronological[chronological.length - 1].weightKg -
            chronological[0].weightKg
          ).toFixed(1),
        )
      : null;

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    const w = Number(weightKg);
    if (!date) {
      setFormError('Select a date.');
      return;
    }
    if (!weightKg || !Number.isFinite(w) || w < 20 || w > 400) {
      setFormError('Weight must be between 20 and 400 kg.');
      return;
    }

    const parseOptionalCm = (
      raw: string,
      min: number,
      max: number,
    ): number | null => {
      if (!raw.trim()) return null;
      const val = Number(raw);
      return Number.isFinite(val) && val >= min && val <= max ? val : NaN;
    };

    const waist = parseOptionalCm(waistCm, 20, 300);
    const chest = parseOptionalCm(chestCm, 20, 300);
    const arms = parseOptionalCm(armsCm, 10, 150);

    if (Number.isNaN(waist) || Number.isNaN(chest) || Number.isNaN(arms)) {
      setFormError('Measurements must be valid positive numbers in cm.');
      return;
    }

    onAddMetric({
      date,
      weightKg: Number(w.toFixed(1)),
      waistCm: waist,
      chestCm: chest,
      armsCm: arms,
      notes,
    });

    setWeightKg('');
    setWaistCm('');
    setChestCm('');
    setArmsCm('');
    setNotes('');
    setFormError(null);
  };

  const isDark = theme === 'dark';
  const gridColor = isDark ? '#1E293B' : '#E2E8F0';
  const axisColor = isDark ? '#94A3B8' : '#64748B';
  const lineColor = isDark ? '#60A5FA' : '#2563EB';
  const tooltipBg = isDark ? '#0F172A' : '#FFFFFF';
  const tooltipBorder = isDark ? '#334155' : '#E2E8F0';
  const tooltipText = isDark ? '#F1F5F9' : '#0F172A';

  return (
    <div className="space-y-6">
      <form
        onSubmit={handleSubmit}
        className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4"
      >
        <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
          Log Body Measurements
        </h2>

        <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
          <div>
            <label
              htmlFor="metric-date"
              className="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-1"
            >
              Date
            </label>
            <input
              id="metric-date"
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 font-mono text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          <div>
            <label
              htmlFor="metric-weight"
              className="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-1"
            >
              Weight (kg)
            </label>
            <input
              id="metric-weight"
              type="number"
              min={20}
              max={400}
              step={0.1}
              value={weightKg}
              onChange={(e) => {
                setWeightKg(e.target.value);
                if (formError) setFormError(null);
              }}
              placeholder="72.5"
              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 font-mono text-sm tabular-nums text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          <div>
            <label
              htmlFor="metric-waist"
              className="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-1"
            >
              Waist (cm, opt)
            </label>
            <input
              id="metric-waist"
              type="number"
              min={20}
              max={300}
              step={0.5}
              value={waistCm}
              onChange={(e) => setWaistCm(e.target.value)}
              placeholder="80"
              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 font-mono text-sm tabular-nums text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          <div>
            <label
              htmlFor="metric-chest"
              className="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-1"
            >
              Chest (cm, opt)
            </label>
            <input
              id="metric-chest"
              type="number"
              min={20}
              max={300}
              step={0.5}
              value={chestCm}
              onChange={(e) => setChestCm(e.target.value)}
              placeholder="98"
              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 font-mono text-sm tabular-nums text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          <div>
            <label
              htmlFor="metric-arms"
              className="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-1"
            >
              Arms (cm, opt)
            </label>
            <input
              id="metric-arms"
              type="number"
              min={10}
              max={150}
              step={0.5}
              value={armsCm}
              onChange={(e) => setArmsCm(e.target.value)}
              placeholder="35"
              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 font-mono text-sm tabular-nums text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
        </div>

        <div>
          <label
            htmlFor="metric-notes"
            className="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-1"
          >
            Notes (optional)
          </label>
          <input
            id="metric-notes"
            type="text"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Morning weigh-in..."
            maxLength={500}
            className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>

        {formError && (
          <p className="text-xs font-medium text-red-600 dark:text-red-400">
            {formError}
          </p>
        )}

        <button
          type="submit"
          className="min-h-[40px] inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 transition-colors whitespace-nowrap"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          Save Entry
        </button>
      </form>

      {/* Weight Trend Chart */}
      {chronological.length > 0 && (
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              Weight Trend
            </h3>
            <div className="flex items-center gap-3 text-xs font-mono tabular-nums">
              {latestWeight !== null && (
                <span className="text-slate-900 dark:text-slate-100 font-semibold">
                  Latest: {latestWeight} kg
                </span>
              )}
              {weightDelta !== null && (
                <span className="text-slate-500 dark:text-slate-400">
                  Change: {weightDelta > 0 ? `+${weightDelta}` : weightDelta} kg
                </span>
              )}
            </div>
          </div>

          <div className="h-56 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart
                data={chronological}
                margin={{ top: 8, right: 12, left: -12, bottom: 0 }}
              >
                <CartesianGrid stroke={gridColor} strokeDasharray="3 3" vertical={false} />
                <XAxis
                  dataKey="date"
                  tick={{ fill: axisColor, fontSize: 12 }}
                  axisLine={{ stroke: gridColor }}
                  tickLine={false}
                />
                <YAxis
                  domain={['auto', 'auto']}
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
                  formatter={(value) => [`${String(value ?? 0)} kg`, 'Weight']}
                />
                <Line
                  type="monotone"
                  dataKey="weightKg"
                  stroke={lineColor}
                  strokeWidth={2.5}
                  dot={{ r: 4, fill: lineColor, strokeWidth: 0 }}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}

      {/* Measurements Log */}
      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden">
        {bodyMetrics.length === 0 ? (
          <div className="p-8 text-center space-y-1.5">
            <p className="text-sm font-medium text-slate-800 dark:text-slate-200">
              No body progress entries yet
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Log your weight and optional body measurements above to view trends over time.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {bodyMetrics.map((entry) => (
              <div
                key={entry.id}
                className="p-4 flex items-center justify-between gap-3"
              >
                <div className="flex items-start gap-3 min-w-0">
                  <Scale
                    className="h-4 w-4 text-blue-600 dark:text-blue-400 mt-0.5 shrink-0"
                    aria-hidden="true"
                  />
                  <div className="min-w-0">
                    <p className="font-mono text-sm font-semibold tabular-nums text-slate-900 dark:text-slate-100">
                      {entry.date} · {entry.weightKg} kg
                    </p>
                    <div className="mt-0.5 flex flex-wrap items-center gap-x-2 text-xs text-slate-500 dark:text-slate-400 font-mono tabular-nums">
                      {entry.waistCm !== null && <span>Waist {entry.waistCm} cm</span>}
                      {entry.chestCm !== null && <span>Chest {entry.chestCm} cm</span>}
                      {entry.armsCm !== null && <span>Arms {entry.armsCm} cm</span>}
                      {entry.notes && (
                        <span className="font-sans text-slate-500 dark:text-slate-400">
                          {entry.notes}
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                <ConfirmDeleteButton
                  onConfirm={() => onDeleteMetric(entry.id)}
                  label={`Delete body entry on ${entry.date}`}
                />
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
