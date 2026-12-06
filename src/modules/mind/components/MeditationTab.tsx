import { Check, Pause, Play, Plus, RotateCcw, Wind } from 'lucide-react';
import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import { ConfirmDeleteButton } from '../../../components/ConfirmDeleteButton';
import type { WeekStartDay } from '../../../types/common';
import { getLocalDateString } from '../../../utils/date';
import { computeWeeklyMeditationStats } from '../services/mindScore';
import type { CreateMeditationInput } from '../services/mindService';
import type { MeditationSession } from '../types';

const PRESET_MINUTES = [5, 10, 15, 20] as const;

interface MeditationTabProps {
  meditations: MeditationSession[];
  weekStartDay: WeekStartDay;
  onAddMeditation: (input: CreateMeditationInput) => void;
  onDeleteMeditation: (id: string) => void;
}

function formatSeconds(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function MeditationTab({
  meditations,
  weekStartDay,
  onAddMeditation,
  onDeleteMeditation,
}: MeditationTabProps) {
  const today = getLocalDateString();

  // Timer state
  const [presetMinutes, setPresetMinutes] = useState<number>(10);
  const [remainingSeconds, setRemainingSeconds] = useState<number>(10 * 60);
  const [isRunning, setIsRunning] = useState(false);
  const [timerNotes, setTimerNotes] = useState('');
  const [timerCompletionMessage, setTimerCompletionMessage] = useState<string | null>(null);
  const targetEndTimestampRef = useRef<number | null>(null);

  // Manual log state
  const [manualDate, setManualDate] = useState(today);
  const [manualMinutes, setManualMinutes] = useState('10');
  const [manualNotes, setManualNotes] = useState('');
  const [manualError, setManualError] = useState<string | null>(null);

  const weeklyStats = useMemo(
    () => computeWeeklyMeditationStats(meditations, today, weekStartDay),
    [meditations, today, weekStartDay],
  );

  useEffect(() => {
    if (!isRunning) {
      targetEndTimestampRef.current = null;
      return;
    }

    targetEndTimestampRef.current = Date.now() + remainingSeconds * 1000;

    const interval = window.setInterval(() => {
      if (targetEndTimestampRef.current === null) return;
      const diffSeconds = Math.ceil((targetEndTimestampRef.current - Date.now()) / 1000);
      if (diffSeconds <= 0) {
        window.clearInterval(interval);
        setIsRunning(false);
        setRemainingSeconds(0);
        targetEndTimestampRef.current = null;
        onAddMeditation({
          date: getLocalDateString(),
          durationMinutes: presetMinutes,
          mode: 'timer',
          notes: timerNotes,
        });
        setTimerNotes('');
        setTimerCompletionMessage(`Completed and logged ${presetMinutes} minutes.`);
      } else {
        setRemainingSeconds(diffSeconds);
      }
    }, 250);

    return () => window.clearInterval(interval);
  }, [isRunning, presetMinutes, timerNotes, onAddMeditation]);

  const handleSelectPreset = (minutes: number) => {
    setIsRunning(false);
    setPresetMinutes(minutes);
    setRemainingSeconds(minutes * 60);
    setTimerCompletionMessage(null);
  };

  const handleResetTimer = () => {
    setIsRunning(false);
    setRemainingSeconds(presetMinutes * 60);
    setTimerCompletionMessage(null);
  };

  const handleFinishEarlyAndLog = () => {
    const totalSeconds = presetMinutes * 60;
    const elapsedSeconds = Math.max(0, totalSeconds - remainingSeconds);
    const loggedMinutes =
      elapsedSeconds >= 60 ? Math.round(elapsedSeconds / 60) : presetMinutes;

    setIsRunning(false);
    setRemainingSeconds(presetMinutes * 60);
    onAddMeditation({
      date: today,
      durationMinutes: loggedMinutes,
      mode: 'timer',
      notes: timerNotes,
    });
    setTimerNotes('');
    setTimerCompletionMessage(`Logged ${loggedMinutes} minute${loggedMinutes === 1 ? '' : 's'}.`);
  };

  const handleManualSubmit = (event: FormEvent) => {
    event.preventDefault();
    const mins = Math.round(Number(manualMinutes));
    if (!manualDate) {
      setManualError('Select a date.');
      return;
    }
    if (!Number.isFinite(mins) || mins < 1 || mins > 600) {
      setManualError('Enter a duration between 1 and 600 minutes.');
      return;
    }

    onAddMeditation({
      date: manualDate,
      durationMinutes: mins,
      mode: 'manual',
      notes: manualNotes,
    });
    setManualMinutes('10');
    setManualNotes('');
    setManualError(null);
  };

  const totalDurationSeconds = presetMinutes * 60;
  const progressPercent =
    totalDurationSeconds > 0
      ? Math.min(
          100,
          Math.max(
            0,
            ((totalDurationSeconds - remainingSeconds) / totalDurationSeconds) * 100,
          ),
        )
      : 0;

  return (
    <div className="space-y-6">
      {/* Weekly Total Summary */}
      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="h-11 w-11 rounded-xl bg-teal-50 dark:bg-teal-950/50 border border-teal-200 dark:border-teal-900/60 flex items-center justify-center text-teal-600 dark:text-teal-400 shrink-0">
            <Wind className="h-5 w-5" aria-hidden="true" />
          </div>
          <div>
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
              Total Meditation This Week ({weeklyStats.weekStart} – {weeklyStats.weekEnd})
            </p>
            <p className="font-mono text-2xl font-bold tabular-nums text-slate-900 dark:text-slate-100">
              {weeklyStats.totalMinutes} min
            </p>
          </div>
        </div>
        <div className="font-mono text-xs tabular-nums text-slate-600 dark:text-slate-300">
          {weeklyStats.sessionCount}{' '}
          {weeklyStats.sessionCount === 1 ? 'session' : 'sessions'} this week
        </div>
      </div>

      {/* Timer + Manual Log Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Interactive Meditation Timer */}
        <div className="lg:col-span-7 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              Meditation Timer
            </h2>
            <div role="group" aria-label="Meditation timer presets" className="flex flex-wrap gap-1.5">
              {PRESET_MINUTES.map((mins) => {
                const active = presetMinutes === mins;
                return (
                  <button
                    key={mins}
                    type="button"
                    onClick={() => handleSelectPreset(mins)}
                    aria-pressed={active}
                    className={`min-h-[34px] px-3 py-1 rounded-md border font-mono text-xs font-medium tabular-nums transition-colors ${
                      active
                        ? 'border-blue-600 bg-blue-600 text-white'
                        : 'border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'
                    }`}
                  >
                    {mins} min
                  </button>
                );
              })}
            </div>
          </div>

          <div className="py-4 text-center space-y-3">
            <div className="font-mono text-5xl sm:text-6xl font-bold tabular-nums tracking-tight text-slate-900 dark:text-slate-100">
              {formatSeconds(remainingSeconds)}
            </div>
            <div className="h-2 w-full max-w-md mx-auto overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
              <div
                className="h-full bg-teal-600 dark:bg-teal-500 transition-all duration-200"
                style={{ width: `${progressPercent}%` }}
              />
            </div>
          </div>

          <div>
            <label htmlFor="timer-note" className="sr-only">
              Session note (optional)
            </label>
            <input
              id="timer-note"
              type="text"
              maxLength={500}
              value={timerNotes}
              onChange={(e) => setTimerNotes(e.target.value)}
              placeholder="Optional session focus or note (e.g. Box breathing)"
              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          <div className="flex flex-wrap items-center justify-center gap-2.5">
            {!isRunning ? (
              <button
                type="button"
                onClick={() => {
                  if (remainingSeconds === 0) {
                    setRemainingSeconds(presetMinutes * 60);
                  }
                  setTimerCompletionMessage(null);
                  setIsRunning(true);
                }}
                className="min-h-[42px] inline-flex items-center gap-2 rounded-lg bg-blue-600 px-5 py-2 text-sm font-medium text-white hover:bg-blue-700 transition-colors"
              >
                <Play className="h-4 w-4" aria-hidden="true" />
                {remainingSeconds < presetMinutes * 60 && remainingSeconds > 0
                  ? 'Resume'
                  : 'Start'}
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setIsRunning(false)}
                className="min-h-[42px] inline-flex items-center gap-2 rounded-lg bg-amber-500 px-5 py-2 text-sm font-medium text-white hover:bg-amber-600 transition-colors"
              >
                <Pause className="h-4 w-4" aria-hidden="true" />
                Pause
              </button>
            )}

            <button
              type="button"
              onClick={handleResetTimer}
              className="min-h-[42px] inline-flex items-center gap-2 rounded-lg border border-slate-300 dark:border-slate-700 px-4 py-2 text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
            >
              <RotateCcw className="h-4 w-4" aria-hidden="true" />
              Reset
            </button>

            <button
              type="button"
              onClick={handleFinishEarlyAndLog}
              className="min-h-[42px] inline-flex items-center gap-2 rounded-lg border border-teal-300 dark:border-teal-800 bg-teal-50/70 dark:bg-teal-950/30 px-4 py-2 text-sm font-medium text-teal-800 dark:text-teal-300 hover:bg-teal-100 dark:hover:bg-teal-950/60 transition-colors"
            >
              <Check className="h-4 w-4" aria-hidden="true" />
              Log Session
            </button>
          </div>

          {timerCompletionMessage && (
            <p className="text-center text-xs font-medium text-emerald-600 dark:text-emerald-400">
              {timerCompletionMessage}
            </p>
          )}
        </div>

        {/* Manual Meditation Log */}
        <form
          onSubmit={handleManualSubmit}
          className="lg:col-span-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4"
        >
          <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
            Manual Log
          </h2>

          <div>
            <label
              htmlFor="med-date"
              className="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-1"
            >
              Date
            </label>
            <input
              id="med-date"
              type="date"
              value={manualDate}
              onChange={(e) => setManualDate(e.target.value)}
              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 font-mono text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          <div>
            <label
              htmlFor="med-minutes"
              className="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-1"
            >
              Duration (minutes)
            </label>
            <input
              id="med-minutes"
              type="number"
              min={1}
              max={600}
              value={manualMinutes}
              onChange={(e) => {
                setManualMinutes(e.target.value);
                if (manualError) setManualError(null);
              }}
              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 font-mono text-sm tabular-nums text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          <div>
            <label
              htmlFor="med-notes"
              className="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-1"
            >
              Notes (optional)
            </label>
            <input
              id="med-notes"
              type="text"
              maxLength={500}
              value={manualNotes}
              onChange={(e) => setManualNotes(e.target.value)}
              placeholder="e.g. Guided body scan"
              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          {manualError && (
            <p className="text-xs font-medium text-red-600 dark:text-red-400">
              {manualError}
            </p>
          )}

          <button
            type="submit"
            className="w-full min-h-[40px] inline-flex items-center justify-center gap-2 rounded-lg bg-slate-900 dark:bg-slate-100 px-4 py-2 text-sm font-medium text-white dark:text-slate-900 hover:bg-slate-800 dark:hover:bg-slate-200 transition-colors"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            Add Session
          </button>
        </form>
      </div>

      {/* Meditation History */}
      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden">
        <div className="px-5 py-3.5 border-b border-slate-100 dark:border-slate-800">
          <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
            Session History
          </h3>
        </div>
        {meditations.length === 0 ? (
          <div className="p-8 text-center space-y-1">
            <p className="text-sm font-medium text-slate-700 dark:text-slate-300">
              No meditation sessions logged yet
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Start the timer or add a manual session above.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {meditations.map((session) => (
              <div
                key={session.id}
                className="p-4 flex items-center justify-between gap-3"
              >
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-sm font-semibold tabular-nums text-slate-900 dark:text-slate-100">
                      {session.date} · {session.durationMinutes} min
                    </span>
                    <span className="text-[11px] font-medium px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 capitalize">
                      {session.mode}
                    </span>
                  </div>
                  {session.notes && (
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 break-words">
                      {session.notes}
                    </p>
                  )}
                </div>

                <ConfirmDeleteButton
                  onConfirm={() => onDeleteMeditation(session.id)}
                  label={`Delete ${session.durationMinutes} min meditation on ${session.date}`}
                />
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
