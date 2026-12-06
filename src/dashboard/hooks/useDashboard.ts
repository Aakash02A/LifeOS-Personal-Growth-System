import { format } from 'date-fns';
import { useMemo } from 'react';
import { useSettings } from '../../app/useSettings';
import { useDiscipline } from '../../modules/discipline/hooks/useDiscipline';
import { computeGoalProgress } from '../../modules/discipline/services/disciplineService';
import { computeHabitStreaks } from '../../modules/discipline/services/streaks';
import { getLocalDateString } from '../../utils/date';
import {
  computeOverallScore,
  computePillarScores,
  computeWeeklyPerformance,
  getGreetingForHour,
  getUpcomingGoals,
  isBackupReminderDue,
  isHabitScheduledOnDate,
} from '../services/scores';

export function useDashboard() {
  const { settings, lastExportAt, exportBackup } = useSettings();
  const {
    tasks,
    habits,
    habitLogs,
    goals,
    weeklyReviews,
    routines,
    addTask,
    toggleTaskStatus,
    toggleHabitForDate,
  } = useDiscipline();

  const now = new Date();
  const today = getLocalDateString(now);
  const greeting = getGreetingForHour(now.getHours());
  const formattedDate = format(now, 'EEEE, MMMM d, yyyy');

  const todayTasks = useMemo(() => {
    const priorityRank = { high: 0, medium: 1, low: 2 } as const;
    return tasks
      .filter((t) => t.dueDate === today)
      .sort((a, b) => {
        if (a.status !== b.status) return a.status === 'todo' ? -1 : 1;
        if (priorityRank[a.priority] !== priorityRank[b.priority]) {
          return priorityRank[a.priority] - priorityRank[b.priority];
        }
        return b.createdAt.localeCompare(a.createdAt);
      });
  }, [tasks, today]);

  const todayHabits = useMemo(() => {
    const logsByHabit = new Map<string, string[]>();
    for (const log of habitLogs) {
      if (!log.completed) continue;
      const arr = logsByHabit.get(log.habitId) ?? [];
      arr.push(log.date);
      logsByHabit.set(log.habitId, arr);
    }

    return habits
      .filter((habit) => isHabitScheduledOnDate(habit, today))
      .map((habit) => {
        const dates = logsByHabit.get(habit.id) ?? [];
        const streak = computeHabitStreaks(
          habit,
          dates,
          today,
          settings.weekStartDay,
        );
        return {
          habit,
          streak,
        };
      });
  }, [habits, habitLogs, today, settings.weekStartDay]);

  const pillars = useMemo(
    () =>
      computePillarScores({
        date: today,
        tasks,
        habits,
        habitLogs,
      }),
    [today, tasks, habits, habitLogs],
  );

  const overallScore = useMemo(() => computeOverallScore(pillars), [pillars]);

  const weeklyPerformance = useMemo(
    () => computeWeeklyPerformance(today, tasks, habits, habitLogs),
    [today, tasks, habits, habitLogs],
  );

  const upcomingGoals = useMemo(
    () =>
      getUpcomingGoals(goals, today, 3).map((goal) => ({
        goal,
        progress: computeGoalProgress(goal, tasks),
      })),
    [goals, tasks, today],
  );

  const hasAnyUserData =
    tasks.length > 0 ||
    habits.length > 0 ||
    goals.length > 0 ||
    weeklyReviews.length > 0 ||
    routines.some((r) => r.items.length > 0);

  const backupReminderDue = isBackupReminderDue(
    lastExportAt,
    settings.createdAt,
    hasAnyUserData,
    now,
  );

  const addTodayTask = (title: string) => {
    addTask({
      title,
      priority: 'medium',
      dueDate: today,
      goalId: null,
    });
  };

  return {
    profileName: settings.profileName,
    theme: settings.theme,
    today,
    greeting,
    formattedDate,
    todayTasks,
    todayHabits,
    pillars,
    overallScore,
    weeklyPerformance,
    upcomingGoals,
    backupReminderDue,
    lastExportAt,
    exportBackup,
    addTodayTask,
    toggleTaskStatus,
    toggleHabitToday: (habitId: string) => toggleHabitForDate(habitId, today),
  };
}
