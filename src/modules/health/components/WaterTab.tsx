import { Droplets, Plus } from 'lucide-react';
import { useMemo, useState, type FormEvent } from 'react';
import { ConfirmDeleteButton } from '../../../components/ConfirmDeleteButton';
import { getLocalDateString } from '../../../utils/date';
import type { WaterLog } from '../types';

interface WaterTabProps {
  waterLogs: WaterLog[];
  waterTargetMl: number;
  onAddWater: (date: string, amountMl: number) => void;
  onDeleteWater: (id: string) => void;
}

const RING_RADIUS = 52;
const RING_CIRCUMFERENCE = 2 * Math.PI * RING_RADIUS;

export function WaterTab({
  waterLogs,
  waterTargetMl,
  onAddWater,
  onDeleteWater,
}: WaterTabProps) {
  const [selectedDate, setSelectedDate] = useState(getLocalDateString());
  const [customAmount, setCustomAmount] = useState('');
  const [formError, setFormError] = useState<string | null>(null);

  const dayLogs = useMemo(
    () => waterLogs.filter((w) => w.date === selectedDate),
    [waterLogs, selectedDate],
  );

  const totalMl = useMemo(
    () => dayLogs.reduce((sum, w) => sum + w.amountMl, 0),
    [dayLogs],
  );

  const ratio = Math.min(1, totalMl / Math.max(1, waterTargetMl));
  const percent = Math.round(ratio * 100);
  const strokeOffset = RING_CIRCUMFERENCE - ratio * RING_CIRCUMFERENCE;
  const remainingMl = Math.max(0, waterTargetMl - totalMl);

  const handleCustomSubmit = (event: FormEvent) => {
    event.preventDefault();
    const amount = Math.round(Number(customAmount));
    if (!customAmount || !Number.isFinite(amount) || amount < 1 || amount > 10000) {
      setFormError('Enter an amount between 1 and 10,000 ml.');
      return;
    }
    onAddWater(selectedDate, amount);
    setCustomAmount('');
    setFormError(null);
  };

  return (
    <div className="space-y-6">
      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
          <div>
            <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              Hydration
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 tabular-nums">
              {remainingMl > 0
                ? `${remainingMl.toLocaleString()} ml remaining to reach ${waterTargetMl.toLocaleString()} ml`
                : `Daily target of ${waterTargetMl.toLocaleString()} ml met`}
            </p>
          </div>

          <input
            type="date"
            value={selectedDate}
            onChange={(e) => setSelectedDate(e.target.value)}
            aria-label="Select hydration date"
            className="rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-1.5 font-mono text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500 self-start sm:self-auto"
          />
        </div>

        <div className="flex flex-col md:flex-row items-center gap-8">
          {/* Daily Target Ring */}
          <div className="relative h-36 w-36 flex items-center justify-center shrink-0">
            <svg
              className="h-36 w-36 -rotate-90"
              viewBox="0 0 128 128"
              aria-hidden="true"
            >
              <circle
                cx="64"
                cy="64"
                r={RING_RADIUS}
                fill="none"
                strokeWidth="10"
                className="stroke-slate-100 dark:stroke-slate-800"
              />
              <circle
                cx="64"
                cy="64"
                r={RING_RADIUS}
                fill="none"
                strokeWidth="10"
                strokeLinecap="round"
                strokeDasharray={RING_CIRCUMFERENCE}
                strokeDashoffset={strokeOffset}
                className="stroke-blue-600 dark:stroke-blue-500 transition-all duration-300"
              />
            </svg>
            <div className="absolute text-center">
              <span className="block font-mono text-xl font-bold tabular-nums text-slate-900 dark:text-slate-100">
                {percent}%
              </span>
              <span className="block font-mono text-xs tabular-nums text-slate-500 dark:text-slate-400">
                {totalMl} ml
              </span>
            </div>
          </div>

          {/* Quick Add Controls */}
          <div className="flex-1 w-full space-y-4">
            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => onAddWater(selectedDate, 250)}
                className="min-h-[44px] inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 transition-colors whitespace-nowrap"
              >
                <Droplets className="h-4 w-4" aria-hidden="true" />
                +250 ml
              </button>
              <button
                type="button"
                onClick={() => onAddWater(selectedDate, 500)}
                className="min-h-[44px] inline-flex items-center gap-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-4 py-2 text-sm font-medium text-slate-800 dark:text-slate-100 hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors whitespace-nowrap"
              >
                <Droplets className="h-4 w-4 text-blue-600 dark:text-blue-400" aria-hidden="true" />
                +500 ml
              </button>
            </div>

            <form onSubmit={handleCustomSubmit} className="space-y-1.5 max-w-xs">
              <div className="flex items-center gap-2">
                <input
                  type="number"
                  min={1}
                  max={10000}
                  value={customAmount}
                  onChange={(e) => {
                    setCustomAmount(e.target.value);
                    if (formError) setFormError(null);
                  }}
                  placeholder="Custom ml"
                  aria-label="Custom water amount in ml"
                  className="flex-1 min-w-0 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 font-mono text-sm tabular-nums text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
                <button
                  type="submit"
                  className="min-h-[40px] inline-flex items-center gap-1.5 rounded-lg border border-slate-300 dark:border-slate-700 px-3.5 py-2 text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors whitespace-nowrap"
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
          </div>
        </div>
      </div>

      {/* Day Entries */}
      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden">
        {dayLogs.length === 0 ? (
          <div className="p-8 text-center space-y-1.5">
            <p className="text-sm font-medium text-slate-800 dark:text-slate-200">
              No water logged for {selectedDate}
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Use +250 ml, +500 ml, or a custom amount above to log hydration.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {dayLogs.map((entry) => (
              <div
                key={entry.id}
                className="p-4 flex items-center justify-between gap-3"
              >
                <div className="flex items-center gap-3">
                  <Droplets
                    className="h-4 w-4 text-blue-600 dark:text-blue-400 shrink-0"
                    aria-hidden="true"
                  />
                  <span className="font-mono text-sm font-semibold tabular-nums text-slate-900 dark:text-slate-100">
                    +{entry.amountMl} ml
                  </span>
                  <span className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                    {new Date(entry.createdAt).toLocaleTimeString([], {
                      hour: '2-digit',
                      minute: '2-digit',
                    })}
                  </span>
                </div>

                <ConfirmDeleteButton
                  onConfirm={() => onDeleteWater(entry.id)}
                  label={`Delete ${entry.amountMl} ml water log`}
                />
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
