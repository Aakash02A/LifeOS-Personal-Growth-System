import { Check, Flame, Lock, Plus, Target, X } from 'lucide-react';
import { useRef, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { BackupReminderBanner } from './components/BackupReminderBanner';
import { PillarRings } from './components/PillarRings';
import { QuickLogBar } from './components/QuickLogBar';
import { WeeklyPerformanceChart } from './components/WeeklyPerformanceChart';
import { useDashboard } from './hooks/useDashboard';

export function DashboardPage() {
  const {
    profileName,
    theme,
    defaultCurrency,
    financeCategories,
    hasAnyUserData,
    welcomeBannerDismissed,
    dismissWelcomeBanner,
    loadSampleData,
    greeting,
    formattedDate,
    todayTasks,
    todayHabits,
    todayWaterMl,
    waterTargetMl,
    todayMood,
    todayMeditationMinutes,
    todayExpenseCents,
    pillars,
    overallScore,
    weeklyPerformance,
    upcomingGoals,
    backupReminderDue,
    lastExportAt,
    exportBackup,
    addTodayTask,
    addWaterToday,
    saveMoodToday,
    logMeditationToday,
    logExpenseToday,
    toggleTaskStatus,
    toggleHabitToday,
  } = useDashboard();

  const [quickTaskTitle, setQuickTaskTitle] = useState('');
  const [taskError, setTaskError] = useState<string | null>(null);
  const [bannerDismissed, setBannerDismissed] = useState(false);
  const todayTasksSectionRef = useRef<HTMLElement>(null);
  const todayTaskInputRef = useRef<HTMLInputElement>(null);

  const handleGetStarted = () => {
    todayTasksSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    todayTaskInputRef.current?.focus({ preventScroll: true });
  };

  const handleQuickAddTask = (event: FormEvent) => {
    event.preventDefault();
    const trimmed = quickTaskTitle.trim();
    if (!trimmed) {
      setTaskError('Enter a task title.');
      return;
    }
    addTodayTask(trimmed);
    setQuickTaskTitle('');
    setTaskError(null);
  };

  return (
    <div className="space-y-6">
      {!hasAnyUserData && !welcomeBannerDismissed && (
        <section
          aria-label="Welcome to LifeOS"
          className="relative rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 sm:p-6"
        >
          <button
            type="button"
            onClick={dismissWelcomeBanner}
            aria-label="Dismiss welcome banner"
            className="absolute top-3.5 right-3.5 min-h-[36px] min-w-[36px] inline-flex items-center justify-center rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 dark:text-slate-400 dark:hover:text-slate-200 dark:hover:bg-slate-800 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>

          <div className="space-y-3 pr-10">
            <h2 className="text-lg sm:text-xl font-semibold tracking-tight text-slate-900 dark:text-slate-100">
              Welcome to LifeOS, your personal growth tracker
            </h2>
            <p className="text-sm text-slate-600 dark:text-slate-300 max-w-3xl">
              Track five areas of your life in one place: Physical Health, Mental Health, Learning, Finance, and Discipline. Keep your guides in Docs.
            </p>
            <p className="flex items-center gap-2 text-xs sm:text-sm text-slate-500 dark:text-slate-400">
              <Lock
                className="h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400"
                aria-hidden="true"
              />
              <span>Private: your data stays on this device. No account needed.</span>
            </p>

            <div className="pt-1 flex flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-center gap-2.5">
              <button
                type="button"
                onClick={handleGetStarted}
                className="min-h-[40px] inline-flex items-center justify-center rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
              >
                Get started
              </button>
              <button
                type="button"
                onClick={() => {
                  loadSampleData();
                }}
                className="min-h-[40px] inline-flex items-center justify-center rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/80 px-4 py-2 text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
              >
                Load sample data to explore
              </button>
            </div>
          </div>
        </section>
      )}

      {backupReminderDue && !bannerDismissed && (
        <BackupReminderBanner
          lastExportAt={lastExportAt}
          onExportNow={exportBackup}
          onDismiss={() => setBannerDismissed(true)}
        />
      )}

      {/* Greeting + Quick-Log Bar */}
      <header className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div className="space-y-1">
          <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-slate-900 dark:text-slate-100">
            {greeting}, {profileName}
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400">
            {formattedDate}
          </p>
        </div>

        <QuickLogBar
          todayWaterMl={todayWaterMl}
          waterTargetMl={waterTargetMl}
          todayMood={todayMood}
          todayMeditationMinutes={todayMeditationMinutes}
          todayExpenseCents={todayExpenseCents}
          defaultCurrency={defaultCurrency}
          financeCategories={financeCategories}
          onAddWater={addWaterToday}
          onSaveMood={saveMoodToday}
          onLogMeditation={logMeditationToday}
          onLogExpense={logExpenseToday}
        />
      </header>

      {/* Five-Pillar Progress Rings */}
      <PillarRings pillars={pillars} overallScore={overallScore} />

      {/* Today's Tasks + Habits Today */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
        {/* Today's Tasks */}
        <section
          ref={todayTasksSectionRef}
          aria-label="Today's tasks"
          className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4"
        >
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              Today&apos;s Tasks
            </h2>
            <Link
              to="/discipline"
              className="text-xs font-medium text-blue-600 dark:text-blue-400 hover:underline whitespace-nowrap"
            >
              Manage all
            </Link>
          </div>

          <form onSubmit={handleQuickAddTask} className="space-y-1.5">
            <div className="flex items-center gap-2">
              <input
                ref={todayTaskInputRef}
                type="text"
                value={quickTaskTitle}
                onChange={(e) => {
                  setQuickTaskTitle(e.target.value);
                  if (taskError) setTaskError(null);
                }}
                placeholder="Add a task for today..."
                aria-label="Quick add task for today"
                maxLength={160}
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
            {taskError && (
              <p className="text-xs font-medium text-red-600 dark:text-red-400">
                {taskError}
              </p>
            )}
          </form>

          {todayTasks.length === 0 ? (
            <div className="py-8 text-center border-t border-slate-100 dark:border-slate-800">
              <p className="text-sm font-medium text-slate-700 dark:text-slate-300">
                No tasks scheduled for today
              </p>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                Add a task above or carry over unfinished tasks in Discipline.
              </p>
            </div>
          ) : (
            <ul className="divide-y divide-slate-100 dark:divide-slate-800 border-t border-slate-100 dark:border-slate-800">
              {todayTasks.map((task) => {
                const isDone = task.status === 'done';
                return (
                  <li key={task.id} className="py-3 flex items-center gap-3">
                    <button
                      type="button"
                      onClick={() => toggleTaskStatus(task.id)}
                      aria-pressed={isDone}
                      aria-label={
                        isDone
                          ? `Mark "${task.title}" unfinished`
                          : `Complete "${task.title}"`
                      }
                      className={`h-6 w-6 min-h-[24px] min-w-[24px] rounded-md border flex items-center justify-center transition-colors shrink-0 ${
                        isDone
                          ? 'border-blue-600 bg-blue-600 text-white'
                          : 'border-slate-300 dark:border-slate-600 hover:border-blue-500'
                      }`}
                    >
                      {isDone && <Check className="h-3.5 w-3.5" aria-hidden="true" />}
                    </button>
                    <span
                      className={`text-sm flex-1 min-w-0 break-words ${
                        isDone
                          ? 'line-through text-slate-400 dark:text-slate-500'
                          : 'text-slate-800 dark:text-slate-200'
                      }`}
                    >
                      {task.title}
                    </span>
                    <span className="text-xs text-slate-500 dark:text-slate-400 capitalize shrink-0">
                      {task.priority}
                    </span>
                  </li>
                );
              })}
            </ul>
          )}
        </section>

        {/* Habits Today */}
        <section
          aria-label="Habits today"
          className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4"
        >
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              Habits Today
            </h2>
            <Link
              to="/discipline"
              className="text-xs font-medium text-blue-600 dark:text-blue-400 hover:underline whitespace-nowrap"
            >
              Manage habits
            </Link>
          </div>

          {todayHabits.length === 0 ? (
            <div className="py-8 text-center border-t border-slate-100 dark:border-slate-800 space-y-2">
              <p className="text-sm font-medium text-slate-700 dark:text-slate-300">
                No habits scheduled for today
              </p>
              <p className="text-xs text-slate-600 dark:text-slate-400">
                Create daily or weekday habits in Discipline to build streaks here.
              </p>
              <Link
                to="/discipline?tab=habits"
                className="inline-block text-xs font-medium text-blue-600 dark:text-blue-400 hover:underline"
              >
                Create a habit
              </Link>
            </div>
          ) : (
            <ul className="divide-y divide-slate-100 dark:divide-slate-800 border-t border-slate-100 dark:border-slate-800">
              {todayHabits.map(({ habit, streak }) => {
                const done = streak.completedOnReferenceDate;
                return (
                  <li
                    key={habit.id}
                    className="py-3 flex items-center justify-between gap-3"
                  >
                    <div className="flex items-center gap-3 min-w-0 flex-1">
                      <button
                        type="button"
                        onClick={() => toggleHabitToday(habit.id)}
                        aria-pressed={done}
                        aria-label={
                          done
                            ? `Undo ${habit.name} for today`
                            : `Complete ${habit.name} for today`
                        }
                        className={`min-h-[44px] min-w-[44px] rounded-xl border flex items-center justify-center transition-colors shrink-0 ${
                          done
                            ? 'border-emerald-600 bg-emerald-600 text-white'
                            : 'border-slate-300 dark:border-slate-700 text-slate-400 hover:border-blue-500 hover:text-blue-600'
                        }`}
                      >
                        <Check className="h-5 w-5" aria-hidden="true" />
                      </button>

                      <span className="text-sm font-medium text-slate-900 dark:text-slate-100 truncate">
                        {habit.name}
                      </span>
                    </div>

                    <div className="flex items-center gap-1.5 text-xs shrink-0">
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
                        {streak.unit === 'weeks' ? 'wk' : 'd'}
                      </span>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </section>
      </div>

      {/* Weekly Performance Chart + Upcoming Goals */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-7">
          <WeeklyPerformanceChart data={weeklyPerformance} theme={theme} />
        </div>

        <section
          aria-label="Upcoming goals"
          className="lg:col-span-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4"
        >
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              Upcoming Goals
            </h2>
            <Link
              to="/discipline"
              className="text-xs font-medium text-blue-600 dark:text-blue-400 hover:underline whitespace-nowrap"
            >
              View goals
            </Link>
          </div>

          {upcomingGoals.length === 0 ? (
            <div className="py-8 text-center border-t border-slate-100 dark:border-slate-800 space-y-2">
              <p className="text-sm font-medium text-slate-700 dark:text-slate-300">
                No upcoming active goals
              </p>
              <p className="text-xs text-slate-600 dark:text-slate-400">
                Set a target date and milestones in Discipline to track your next 3 goals here.
              </p>
              <Link
                to="/discipline?tab=goals"
                className="inline-block text-xs font-medium text-blue-600 dark:text-blue-400 hover:underline"
              >
                Create a goal
              </Link>
            </div>
          ) : (
            <ul className="divide-y divide-slate-100 dark:divide-slate-800 border-t border-slate-100 dark:border-slate-800">
              {upcomingGoals.map(({ goal, progress }) => (
                <li key={goal.id} className="py-3.5 space-y-2">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <Target
                        className="h-4 w-4 text-blue-600 dark:text-blue-400 shrink-0"
                        aria-hidden="true"
                      />
                      <span className="text-sm font-medium text-slate-900 dark:text-slate-100 truncate">
                        {goal.title}
                      </span>
                    </div>
                    <span className="font-mono text-xs tabular-nums text-slate-500 dark:text-slate-400 shrink-0">
                      {goal.targetDate}
                    </span>
                  </div>

                  <div className="flex items-center gap-3">
                    <div
                      role="progressbar"
                      aria-valuenow={progress.percent}
                      aria-valuemin={0}
                      aria-valuemax={100}
                      aria-label={`${goal.title} progress`}
                      className="h-2 flex-1 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800"
                    >
                      <div
                        className="h-full bg-blue-600 transition-all duration-200"
                        style={{ width: `${progress.percent}%` }}
                      />
                    </div>
                    <span className="font-mono text-xs tabular-nums font-medium text-slate-700 dark:text-slate-300 w-9 text-right">
                      {progress.percent}%
                    </span>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}
