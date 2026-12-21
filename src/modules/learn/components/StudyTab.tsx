import { BookOpen, Play, Plus, RotateCcw, Square } from 'lucide-react';
import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { ConfirmDeleteButton } from '../../../components/ConfirmDeleteButton';
import type { ThemeMode, WeekStartDay } from '../../../types/common';
import { getLocalDateString } from '../../../utils/date';
import { computeWeeklyStudyHours } from '../services/learnScore';
import type { CreateStudySessionInput } from '../services/learnService';
import type { Course, Skill, StudySession } from '../types';

interface StudyTabProps {
  studySessions: StudySession[];
  skills: Skill[];
  courses: Course[];
  dailyStudyTargetMinutes: number;
  theme: ThemeMode;
  weekStartDay: WeekStartDay;
  onAddStudySession: (input: CreateStudySessionInput) => void;
  onDeleteStudySession: (id: string) => void;
}

function formatStopwatch(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const hrs = Math.floor(safe / 3600);
  const mins = Math.floor((safe % 3600) / 60);
  const secs = safe % 60;
  if (hrs > 0) {
    return `${String(hrs).padStart(2, '0')}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  }
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

function parseTagSelection(value: string): {
  skillId: string | null;
  courseId: string | null;
} {
  if (value.startsWith('skill:')) {
    return { skillId: value.slice(6), courseId: null };
  }
  if (value.startsWith('course:')) {
    return { skillId: null, courseId: value.slice(7) };
  }
  return { skillId: null, courseId: null };
}

export function StudyTab({
  studySessions,
  skills,
  courses,
  dailyStudyTargetMinutes,
  theme,
  weekStartDay,
  onAddStudySession,
  onDeleteStudySession,
}: StudyTabProps) {
  const today = getLocalDateString();

  // Stopwatch timer state
  const [isRunning, setIsRunning] = useState(false);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [timerTagValue, setTimerTagValue] = useState('');
  const [timerNotes, setTimerNotes] = useState('');
  const [timerNotice, setTimerNotice] = useState<string | null>(null);
  const startTimestampRef = useRef<number | null>(null);
  const baseElapsedRef = useRef<number>(0);

  // Manual log state
  const [manualDate, setManualDate] = useState(today);
  const [manualMinutes, setManualMinutes] = useState('30');
  const [manualTagValue, setManualTagValue] = useState('');
  const [manualNotes, setManualNotes] = useState('');
  const [manualError, setManualError] = useState<string | null>(null);

  useEffect(() => {
    if (!isRunning) {
      startTimestampRef.current = null;
      return;
    }

    startTimestampRef.current = Date.now();
    baseElapsedRef.current = elapsedSeconds;

    const interval = window.setInterval(() => {
      if (startTimestampRef.current === null) return;
      const diff = Math.floor((Date.now() - startTimestampRef.current) / 1000);
      setElapsedSeconds(baseElapsedRef.current + Math.max(0, diff));
    }, 250);

    return () => window.clearInterval(interval);
  }, [isRunning]);

  const handleStopAndLog = () => {
    const minutes = Math.max(1, Math.round(elapsedSeconds / 60));
    const { skillId, courseId } = parseTagSelection(timerTagValue);
    onAddStudySession({
      date: getLocalDateString(),
      durationMinutes: minutes,
      mode: 'timer',
      skillId,
      courseId,
      notes: timerNotes,
    });

    setIsRunning(false);
    setElapsedSeconds(0);
    baseElapsedRef.current = 0;
    setTimerNotes('');
    setTimerNotice(`Logged ${minutes} minute${minutes === 1 ? '' : 's'} of study.`);
  };

  const handleResetTimer = () => {
    setIsRunning(false);
    setElapsedSeconds(0);
    baseElapsedRef.current = 0;
    setTimerNotice(null);
  };

  const handleManualSubmit = (event: FormEvent) => {
    event.preventDefault();
    const mins = Math.round(Number(manualMinutes));
    if (!manualDate) {
      setManualError('Select a date.');
      return;
    }
    if (!Number.isFinite(mins) || mins < 1 || mins > 720) {
      setManualError('Enter a duration between 1 and 720 minutes.');
      return;
    }

    const { skillId, courseId } = parseTagSelection(manualTagValue);
    onAddStudySession({
      date: manualDate,
      durationMinutes: mins,
      mode: 'manual',
      skillId,
      courseId,
      notes: manualNotes,
    });
    setManualMinutes('30');
    setManualNotes('');
    setManualError(null);
  };

  const todayMinutes = useMemo(
    () =>
      studySessions
        .filter((s) => s.date === today)
        .reduce((sum, s) => sum + s.durationMinutes, 0),
    [studySessions, today],
  );

  const todayPercent = Math.min(
    100,
    Math.round((todayMinutes / Math.max(1, dailyStudyTargetMinutes)) * 100),
  );

  const weeklyStudy = useMemo(
    () => computeWeeklyStudyHours(studySessions, today, weekStartDay),
    [studySessions, today, weekStartDay],
  );

  const skillById = useMemo(() => new Map(skills.map((s) => [s.id, s])), [skills]);
  const courseById = useMemo(() => new Map(courses.map((c) => [c.id, c])), [courses]);

  const isDark = theme === 'dark';
  const gridColor = isDark ? '#22332B' : '#D9E2DD';
  const axisColor = isDark ? '#93A69D' : '#5B6B64';
  const barColor = isDark ? '#34D399' : '#0E9F6E';
  const tooltipBg = isDark ? '#111C17' : '#FFFFFF';
  const tooltipBorder = isDark ? '#22332B' : '#D9E2DD';
  const tooltipText = isDark ? '#E8F3EE' : '#14201B';

  return (
    <div className="space-y-6">
      {/* Daily Target Progress */}
      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-3">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <div className="flex items-center gap-2">
            <BookOpen className="h-4 w-4 text-blue-600 dark:text-blue-400" aria-hidden="true" />
            <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              Today&apos;s Study Goal
            </h2>
          </div>
          <span className="font-mono text-xs tabular-nums text-slate-600 dark:text-slate-300">
            <strong>{todayMinutes}</strong> / {dailyStudyTargetMinutes} min ({todayPercent}%)
          </span>
        </div>
        <div
          role="progressbar"
          aria-valuenow={todayPercent}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-label="Daily study minutes progress"
          className="h-2.5 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800"
        >
          <div
            className={`h-full transition-all duration-200 ${
              todayMinutes >= dailyStudyTargetMinutes
                ? 'bg-emerald-600 dark:bg-emerald-500'
                : 'bg-blue-600 dark:bg-blue-500'
            }`}
            style={{ width: `${todayPercent}%` }}
          />
        </div>
      </div>

      {/* Timer + Manual Log */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Start/Stop Study Timer */}
        <div className="lg:col-span-6 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-4">
          <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
            Study Timer
          </h2>

          <div className="py-3 text-center">
            <div className="font-mono text-5xl font-bold tabular-nums tracking-tight text-slate-900 dark:text-slate-100">
              {formatStopwatch(elapsedSeconds)}
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
              {isRunning
                ? 'Timer running — stop when finished to save session'
                : elapsedSeconds > 0
                  ? 'Paused — resume or stop to log session'
                  : 'Press Start to track focused study time'}
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label
                htmlFor="timer-tag"
                className="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-1"
              >
                Skill or Course (optional)
              </label>
              <select
                id="timer-tag"
                value={timerTagValue}
                onChange={(e) => setTimerTagValue(e.target.value)}
                className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value="">General study</option>
                {skills.length > 0 && (
                  <optgroup label="Skills">
                    {skills.map((s) => (
                      <option key={s.id} value={`skill:${s.id}`}>
                        Skill: {s.name}
                      </option>
                    ))}
                  </optgroup>
                )}
                {courses.length > 0 && (
                  <optgroup label="Courses">
                    {courses.map((c) => (
                      <option key={c.id} value={`course:${c.id}`}>
                        Course: {c.name}
                      </option>
                    ))}
                  </optgroup>
                )}
              </select>
            </div>

            <div>
              <label
                htmlFor="timer-study-notes"
                className="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-1"
              >
                Session Note (optional)
              </label>
              <input
                id="timer-study-notes"
                type="text"
                maxLength={500}
                value={timerNotes}
                onChange={(e) => setTimerNotes(e.target.value)}
                placeholder="Topic or chapter..."
                className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-2.5 pt-1">
            {!isRunning ? (
              <button
                type="button"
                onClick={() => {
                  setTimerNotice(null);
                  setIsRunning(true);
                }}
                className="min-h-[42px] inline-flex items-center gap-2 rounded-lg bg-blue-600 px-5 py-2 text-sm font-medium text-white hover:bg-blue-700 transition-colors"
              >
                <Play className="h-4 w-4" aria-hidden="true" />
                {elapsedSeconds > 0 ? 'Resume' : 'Start'}
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setIsRunning(false)}
                className="min-h-[42px] inline-flex items-center gap-2 rounded-lg bg-amber-500 px-5 py-2 text-sm font-medium text-white hover:bg-amber-600 transition-colors"
              >
                Pause
              </button>
            )}

            <button
              type="button"
              disabled={!isRunning && elapsedSeconds === 0}
              onClick={handleStopAndLog}
              className="min-h-[42px] inline-flex items-center gap-2 rounded-lg border border-emerald-300 dark:border-emerald-800 bg-emerald-50/70 dark:bg-emerald-950/30 px-4 py-2 text-sm font-medium text-emerald-800 dark:text-emerald-300 hover:bg-emerald-100 dark:hover:bg-emerald-950/60 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
            >
              <Square className="h-4 w-4" aria-hidden="true" />
              Stop & Log
            </button>

            <button
              type="button"
              disabled={!isRunning && elapsedSeconds === 0}
              onClick={handleResetTimer}
              className="min-h-[42px] inline-flex items-center gap-2 rounded-lg border border-slate-300 dark:border-slate-700 px-4 py-2 text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
            >
              <RotateCcw className="h-4 w-4" aria-hidden="true" />
              Reset
            </button>
          </div>

          {timerNotice && (
            <p className="text-center text-xs font-medium text-emerald-600 dark:text-emerald-400">
              {timerNotice}
            </p>
          )}
        </div>

        {/* Manual Study Log */}
        <form
          onSubmit={handleManualSubmit}
          className="lg:col-span-6 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-4"
        >
          <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
            Manual Study Log
          </h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label
                htmlFor="manual-study-date"
                className="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-1"
              >
                Date
              </label>
              <input
                id="manual-study-date"
                type="date"
                value={manualDate}
                onChange={(e) => setManualDate(e.target.value)}
                className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 font-mono text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>

            <div>
              <label
                htmlFor="manual-study-minutes"
                className="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-1"
              >
                Duration (minutes)
              </label>
              <input
                id="manual-study-minutes"
                type="number"
                min={1}
                max={720}
                value={manualMinutes}
                onChange={(e) => {
                  setManualMinutes(e.target.value);
                  if (manualError) setManualError(null);
                }}
                className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 font-mono text-sm tabular-nums text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label
                htmlFor="manual-study-tag"
                className="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-1"
              >
                Skill or Course (optional)
              </label>
              <select
                id="manual-study-tag"
                value={manualTagValue}
                onChange={(e) => setManualTagValue(e.target.value)}
                className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value="">General study</option>
                {skills.length > 0 && (
                  <optgroup label="Skills">
                    {skills.map((s) => (
                      <option key={s.id} value={`skill:${s.id}`}>
                        Skill: {s.name}
                      </option>
                    ))}
                  </optgroup>
                )}
                {courses.length > 0 && (
                  <optgroup label="Courses">
                    {courses.map((c) => (
                      <option key={c.id} value={`course:${c.id}`}>
                        Course: {c.name}
                      </option>
                    ))}
                  </optgroup>
                )}
              </select>
            </div>

            <div>
              <label
                htmlFor="manual-study-notes"
                className="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-1"
              >
                Notes (optional)
              </label>
              <input
                id="manual-study-notes"
                type="text"
                maxLength={500}
                value={manualNotes}
                onChange={(e) => setManualNotes(e.target.value)}
                placeholder="What did you practice?"
                className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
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
            Add Study Session
          </button>
        </form>
      </div>

      {/* Weekly Study Hours Bar Chart */}
      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <div>
            <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              Weekly Study Hours
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 font-mono">
              {weeklyStudy.weekStart} – {weeklyStudy.weekEnd}
            </p>
          </div>
          <span className="font-mono text-sm font-semibold tabular-nums text-slate-900 dark:text-slate-100">
            {weeklyStudy.totalHours} hrs ({weeklyStudy.totalMinutes} min)
          </span>
        </div>

        <div className="h-56 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              data={weeklyStudy.points}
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
                formatter={(value) => [`${String(value ?? 0)} hrs`, 'Study']}
              />
              <Bar dataKey="hours" fill={barColor} radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Study Session History */}
      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden">
        <div className="px-5 py-3.5 border-b border-slate-100 dark:border-slate-800">
          <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
            Study History
          </h3>
        </div>
        {studySessions.length === 0 ? (
          <div className="p-8 text-center space-y-1">
            <p className="text-sm font-medium text-slate-700 dark:text-slate-300">
              No study sessions logged yet
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Use the study timer or manual log above to track study time.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {studySessions.map((session) => {
              const skill = session.skillId ? skillById.get(session.skillId) : null;
              const course = session.courseId ? courseById.get(session.courseId) : null;

              return (
                <div
                  key={session.id}
                  className="p-4 flex items-center justify-between gap-3"
                >
                  <div className="min-w-0 space-y-0.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-sm font-semibold tabular-nums text-slate-900 dark:text-slate-100">
                        {session.date} · {session.durationMinutes} min
                      </span>
                      <span className="text-[11px] font-medium px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 capitalize">
                        {session.mode}
                      </span>
                      {skill && (
                        <span className="text-[11px] font-medium px-2 py-0.5 rounded-md bg-blue-50 dark:bg-blue-950/40 text-blue-700 dark:text-blue-300">
                          Skill: {skill.name}
                        </span>
                      )}
                      {course && (
                        <span className="text-[11px] font-medium px-2 py-0.5 rounded-md bg-[#E6F8EF] text-[#0B3D2E] dark:bg-[rgba(52,211,153,0.12)] dark:text-[#7FEBBB]">
                          Course: {course.name}
                        </span>
                      )}
                    </div>
                    {session.notes && (
                      <p className="text-xs text-slate-500 dark:text-slate-400 break-words">
                        {session.notes}
                      </p>
                    )}
                  </div>

                  <ConfirmDeleteButton
                    onConfirm={() => onDeleteStudySession(session.id)}
                    label={`Delete ${session.durationMinutes} min study session on ${session.date}`}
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
