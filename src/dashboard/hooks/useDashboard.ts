import { format } from 'date-fns';
import { useMemo } from 'react';
import { useSettings } from '../../app/useSettings';
import { useDiscipline } from '../../modules/discipline/hooks/useDiscipline';
import { computeGoalProgress } from '../../modules/discipline/services/disciplineService';
import { computeHabitStreaks } from '../../modules/discipline/services/streaks';
import { useHealth } from '../../modules/health/hooks/useHealth';
import { useLearn } from '../../modules/learn/hooks/useLearn';
import { useMind } from '../../modules/mind/hooks/useMind';
import type { MoodScore } from '../../modules/mind/types';
import { useMoney } from '../../modules/money/hooks/useMoney';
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
  const {
    workouts,
    meals,
    waterLogs,
    sleepLogs,
    bodyMetrics,
    targets,
    addWaterLog,
  } = useHealth();
  const {
    moodLogs,
    journalEntries,
    meditations,
    stressActivities,
    upsertMoodLog,
    addMeditation,
  } = useMind();
  const {
    learningGoals,
    skills,
    courses,
    readingItems,
    studySessions,
    dailyStudyTargetMinutes,
  } = useLearn();
  const {
    defaultCurrency,
    categories: financeCategories,
    transactions,
    budgets,
    savingsGoals,
    upsertTransaction,
  } = useMoney();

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

  const healthInputs = useMemo(
    () => ({
      workouts,
      meals,
      waterLogs,
      sleepLogs,
      targets: {
        dailyWaterTargetMl: targets.dailyWaterTargetMl,
        dailySleepTargetHours: targets.dailySleepTargetHours,
      },
    }),
    [workouts, meals, waterLogs, sleepLogs, targets],
  );

  const mindInputs = useMemo(
    () => ({
      moodLogs,
      journalEntries,
      meditations,
      dailyMeditationTargetMinutes: settings.dailyMeditationTargetMinutes,
    }),
    [moodLogs, journalEntries, meditations, settings.dailyMeditationTargetMinutes],
  );

  const learnInputs = useMemo(
    () => ({
      studySessions,
      readingItems,
      dailyStudyTargetMinutes,
    }),
    [studySessions, readingItems, dailyStudyTargetMinutes],
  );

  const moneyInputs = useMemo(
    () => ({
      transactions,
      budgets,
    }),
    [transactions, budgets],
  );

  const pillars = useMemo(
    () =>
      computePillarScores({
        date: today,
        tasks,
        habits,
        habitLogs,
        healthInputs,
        mindInputs,
        learnInputs,
        moneyInputs,
      }),
    [today, tasks, habits, habitLogs, healthInputs, mindInputs, learnInputs, moneyInputs],
  );

  const overallScore = useMemo(() => computeOverallScore(pillars), [pillars]);

  const weeklyPerformance = useMemo(
    () =>
      computeWeeklyPerformance(
        today,
        tasks,
        habits,
        habitLogs,
        healthInputs,
        mindInputs,
        learnInputs,
        moneyInputs,
      ),
    [today, tasks, habits, habitLogs, healthInputs, mindInputs, learnInputs, moneyInputs],
  );

  const upcomingGoals = useMemo(
    () =>
      getUpcomingGoals(goals, today, 3).map((goal) => ({
        goal,
        progress: computeGoalProgress(goal, tasks),
      })),
    [goals, tasks, today],
  );

  const todayWaterMl = useMemo(
    () =>
      waterLogs
        .filter((w) => w.date === today)
        .reduce((sum, w) => sum + w.amountMl, 0),
    [waterLogs, today],
  );

  const todayMood = useMemo(
    () => moodLogs.find((m) => m.date === today) ?? null,
    [moodLogs, today],
  );

  const todayMeditationMinutes = useMemo(
    () =>
      meditations
        .filter((m) => m.date === today)
        .reduce((sum, m) => sum + m.durationMinutes, 0),
    [meditations, today],
  );

  const todayExpenseCents = useMemo(
    () =>
      transactions
        .filter((t) => t.date === today && t.type === 'expense')
        .reduce((sum, t) => sum + t.amountCents, 0),
    [transactions, today],
  );

  const hasAnyUserData =
    tasks.length > 0 ||
    habits.length > 0 ||
    goals.length > 0 ||
    weeklyReviews.length > 0 ||
    routines.some((r) => r.items.length > 0) ||
    workouts.length > 0 ||
    meals.length > 0 ||
    waterLogs.length > 0 ||
    sleepLogs.length > 0 ||
    bodyMetrics.length > 0 ||
    moodLogs.length > 0 ||
    journalEntries.length > 0 ||
    meditations.length > 0 ||
    stressActivities.some((a) => a.completedDates.length > 0) ||
    learningGoals.length > 0 ||
    skills.length > 0 ||
    courses.length > 0 ||
    readingItems.length > 0 ||
    studySessions.length > 0 ||
    transactions.length > 0 ||
    budgets.length > 0 ||
    savingsGoals.length > 0;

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

  const addWaterToday = (amountMl: number) => {
    addWaterLog(today, amountMl);
  };

  const saveMoodToday = (score: MoodScore, tags: string[], note: string) => {
    upsertMoodLog({ date: today, score, tags, note });
  };

  const logMeditationToday = (durationMinutes: number, notes: string) => {
    addMeditation({
      date: today,
      durationMinutes,
      mode: 'manual',
      notes,
    });
  };

  const logExpenseToday = (amountCents: number, category: string, note: string) => {
    upsertTransaction({
      type: 'expense',
      amountCents,
      category,
      date: today,
      note,
    });
  };

  return {
    profileName: settings.profileName,
    theme: settings.theme,
    defaultCurrency,
    financeCategories,
    hasAnyUserData,
    today,
    greeting,
    formattedDate,
    todayTasks,
    todayHabits,
    todayWaterMl,
    waterTargetMl: targets.dailyWaterTargetMl,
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
    toggleHabitToday: (habitId: string) => toggleHabitForDate(habitId, today),
  };
}
