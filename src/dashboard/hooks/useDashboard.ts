import { format } from 'date-fns';
import { useMemo } from 'react';
import { useSettings } from '../../app/useSettings';
import { useDiscipline } from '../../modules/discipline/hooks/useDiscipline';
import { computeGoalProgress } from '../../modules/discipline/services/disciplineService';
import { useHealth } from '../../modules/health/hooks/useHealth';
import { useLearn } from '../../modules/learn/hooks/useLearn';
import { useMind } from '../../modules/mind/hooks/useMind';
import type { MoodScore } from '../../modules/mind/types';
import { useMoney } from '../../modules/money/hooks/useMoney';
import { getLocalDateString } from '../../utils/date';
import {
  computeDashboardQuickLogTotals,
  computeOverallScore,
  computePillarScores,
  computeWeeklyPerformance,
  getGreetingForHour,
  getScheduledHabitsWithStreaks,
  getTodayTasksSorted,
  getUpcomingGoals,
  hasAnyWorkspaceData,
  isBackupReminderDue,
} from '../services/scores';

export function useDashboard() {
  const {
    settings,
    lastExportAt,
    exportBackup,
    updateSettings,
    loadSampleData,
  } = useSettings();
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

  const todayTasks = useMemo(
    () => getTodayTasksSorted(tasks, today),
    [tasks, today],
  );

  const todayHabits = useMemo(
    () =>
      getScheduledHabitsWithStreaks(
        habits,
        habitLogs,
        today,
        settings.weekStartDay,
      ),
    [habits, habitLogs, today, settings.weekStartDay],
  );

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

  const {
    todayWaterMl,
    todayMood,
    todayMeditationMinutes,
    todayExpenseCents,
  } = useMemo(
    () =>
      computeDashboardQuickLogTotals(today, {
        waterLogs,
        moodLogs,
        meditations,
        transactions,
      }),
    [today, waterLogs, moodLogs, meditations, transactions],
  );

  const hasAnyUserData = useMemo(
    () =>
      hasAnyWorkspaceData({
        tasksCount: tasks.length,
        habitsCount: habits.length,
        goalsCount: goals.length,
        weeklyReviewsCount: weeklyReviews.length,
        hasRoutineItems: routines.some((r) => r.items.length > 0),
        workoutsCount: workouts.length,
        mealsCount: meals.length,
        waterLogsCount: waterLogs.length,
        sleepLogsCount: sleepLogs.length,
        bodyMetricsCount: bodyMetrics.length,
        moodLogsCount: moodLogs.length,
        journalEntriesCount: journalEntries.length,
        meditationsCount: meditations.length,
        hasStressCompletions: stressActivities.some((a) => a.completedDates.length > 0),
        learningGoalsCount: learningGoals.length,
        skillsCount: skills.length,
        coursesCount: courses.length,
        readingItemsCount: readingItems.length,
        studySessionsCount: studySessions.length,
        transactionsCount: transactions.length,
        budgetsCount: budgets.length,
        savingsGoalsCount: savingsGoals.length,
      }),
    [
      tasks.length,
      habits.length,
      goals.length,
      weeklyReviews.length,
      routines,
      workouts.length,
      meals.length,
      waterLogs.length,
      sleepLogs.length,
      bodyMetrics.length,
      moodLogs.length,
      journalEntries.length,
      meditations.length,
      stressActivities,
      learningGoals.length,
      skills.length,
      courses.length,
      readingItems.length,
      studySessions.length,
      transactions.length,
      budgets.length,
      savingsGoals.length,
    ],
  );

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
    welcomeBannerDismissed: settings.welcomeBannerDismissed,
    dismissWelcomeBanner: () => updateSettings({ welcomeBannerDismissed: true }),
    loadSampleData,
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
