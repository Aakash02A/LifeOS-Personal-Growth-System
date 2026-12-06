import { useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  buildWeeklyReviewPrefill,
  computeWeeklyReport,
} from '../../app/reports/reportsService';
import { useReports } from '../../app/reports/useReports';
import type { LocalDateString } from '../../types/common';
import { getLocalDateString } from '../../utils/date';
import { handleTabListKeyDown } from '../../utils/keyboard';
import { GoalsTab } from './components/GoalsTab';
import { HabitsTab } from './components/HabitsTab';
import { ReviewsTab } from './components/ReviewsTab';
import { RoutinesTab } from './components/RoutinesTab';
import { TasksTab } from './components/TasksTab';
import { useDiscipline } from './hooks/useDiscipline';

type DisciplineTab = 'tasks' | 'habits' | 'routines' | 'goals' | 'reviews';

const TABS: Array<{ key: DisciplineTab; label: string }> = [
  { key: 'tasks', label: 'Tasks' },
  { key: 'habits', label: 'Habits' },
  { key: 'routines', label: 'Routines' },
  { key: 'goals', label: 'Goals' },
  { key: 'reviews', label: 'Reviews' },
];

export function DisciplinePage() {
  const [searchParams] = useSearchParams();
  const initialTabParam = searchParams.get('tab');
  const initialTab: DisciplineTab =
    initialTabParam === 'habits' ||
    initialTabParam === 'routines' ||
    initialTabParam === 'goals' ||
    initialTabParam === 'reviews'
      ? initialTabParam
      : 'tasks';

  const weekParam = searchParams.get('week');
  const prefillWeekParam =
    weekParam && /^\d{4}-\d{2}-\d{2}$/.test(weekParam) ? weekParam : null;
  const shouldAutoPrefill = searchParams.get('prefill') === '1';

  const [activeTab, setActiveTab] = useState<DisciplineTab>(initialTab);
  const { reportData } = useReports();

  useEffect(() => {
    if (
      initialTabParam === 'tasks' ||
      initialTabParam === 'habits' ||
      initialTabParam === 'routines' ||
      initialTabParam === 'goals' ||
      initialTabParam === 'reviews'
    ) {
      setActiveTab(initialTabParam);
    }
  }, [initialTabParam]);

  const buildPrefillForWeek = useCallback(
    (weekStartDate: LocalDateString) => {
      const weekly = computeWeeklyReport(
        weekStartDate,
        reportData,
        getLocalDateString(),
      );
      return buildWeeklyReviewPrefill(weekly, reportData.settings.defaultCurrency);
    },
    [reportData],
  );
  const {
    weekStartDay,
    tasks,
    habits,
    habitLogs,
    routines,
    goals,
    weeklyReviews,
    addTask,
    toggleTaskStatus,
    deleteTask,
    carryOverUnfinishedTasks,
    addHabit,
    deleteHabit,
    toggleHabitForDate,
    addRoutineItem,
    toggleRoutineItemForDate,
    moveRoutineItem,
    deleteRoutineItem,
    addGoal,
    toggleGoalMilestone,
    addGoalMilestone,
    deleteGoalMilestone,
    toggleGoalStatus,
    deleteGoal,
    upsertWeeklyReview,
    deleteWeeklyReview,
  } = useDiscipline();

  return (
    <section className="space-y-6">
      <header className="space-y-1.5">
        <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-slate-900 dark:text-slate-100">
          Discipline & Consistency
        </h1>
        <p className="text-sm text-slate-600 dark:text-slate-400">
          Manage daily tasks, build habit streaks, run morning and evening routines, track goal progress, and log weekly reviews.
        </p>
      </header>

      <div className="overflow-x-auto pb-1">
        <div
          role="tablist"
          aria-label="Discipline sections"
          className="inline-flex p-1 rounded-lg bg-slate-100 dark:bg-slate-800"
        >
          {TABS.map((tab) => {
            const active = activeTab === tab.key;
            return (
              <button
                key={tab.key}
                type="button"
                role="tab"
                aria-selected={active}
                tabIndex={active ? 0 : -1}
                onClick={() => setActiveTab(tab.key)}
                onKeyDown={(e) => handleTabListKeyDown(e, TABS, tab.key, setActiveTab)}
                className={`min-h-[40px] px-4 py-1.5 text-sm font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                  active
                    ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>
      </div>

      {activeTab === 'tasks' && (
        <TasksTab
          tasks={tasks}
          goals={goals}
          onAddTask={addTask}
          onToggleTask={toggleTaskStatus}
          onDeleteTask={deleteTask}
          onCarryOver={carryOverUnfinishedTasks}
        />
      )}

      {activeTab === 'habits' && (
        <HabitsTab
          habits={habits}
          habitLogs={habitLogs}
          weekStartDay={weekStartDay}
          onAddHabit={addHabit}
          onToggleHabitToday={toggleHabitForDate}
          onDeleteHabit={deleteHabit}
        />
      )}

      {activeTab === 'routines' && (
        <RoutinesTab
          routines={routines}
          onAddItem={addRoutineItem}
          onToggleItemToday={toggleRoutineItemForDate}
          onMoveItem={moveRoutineItem}
          onDeleteItem={deleteRoutineItem}
        />
      )}

      {activeTab === 'goals' && (
        <GoalsTab
          goals={goals}
          tasks={tasks}
          onAddGoal={addGoal}
          onToggleMilestone={toggleGoalMilestone}
          onAddMilestone={addGoalMilestone}
          onDeleteMilestone={deleteGoalMilestone}
          onToggleGoalStatus={toggleGoalStatus}
          onDeleteGoal={deleteGoal}
        />
      )}

      {activeTab === 'reviews' && (
        <ReviewsTab
          reviews={weeklyReviews}
          weekStartDay={weekStartDay}
          initialWeekStartDate={prefillWeekParam}
          autoPrefill={shouldAutoPrefill}
          onBuildWeekPrefill={buildPrefillForWeek}
          onUpsertReview={upsertWeeklyReview}
          onDeleteReview={deleteWeeklyReview}
        />
      )}
    </section>
  );
}
