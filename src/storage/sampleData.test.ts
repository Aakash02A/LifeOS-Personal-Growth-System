import { describe, expect, it } from 'vitest';
import {
  computeHabitHeatmaps,
  computeMonthlyReport,
  computeWeeklyReport,
  type AllReportData,
} from '../app/reports/reportsService';
import { computePillarScores, computeWeeklyPerformance } from '../dashboard/services/scores';
import {
  goalsArraySchema,
  habitLogsArraySchema,
  habitsArraySchema,
  tasksArraySchema,
} from '../modules/discipline/schemas';
import {
  mealsArraySchema,
  sleepLogsArraySchema,
  waterLogsArraySchema,
  workoutsArraySchema,
} from '../modules/health/schemas';
import { readingItemsArraySchema, studySessionsArraySchema } from '../modules/learn/schemas';
import {
  journalEntriesArraySchema,
  meditationsArraySchema,
  moodLogsArraySchema,
} from '../modules/mind/schemas';
import {
  budgetsArraySchema,
  savingsGoalsArraySchema,
  transactionsArraySchema,
} from '../modules/money/schemas';
import { generateId } from '../utils/id';
import {
  STORAGE_KEYS,
  clearSampleData,
  createDefaultSettings,
  createMemoryStorageBackend,
  createStorageClient,
  getStorageUsage,
  hasSampleData,
  loadSampleData,
  runMigrations,
  settingsSchema,
} from './index';

describe('1-year sample data & performance', () => {
  it('generates valid 1-year data across all collections, clears cleanly, and computes analytics quickly', () => {
    const backend = createMemoryStorageBackend();
    const client = createStorageClient(backend);
    runMigrations(client);

    // Seed one real user task before loading sample data
    const realTaskId = generateId();
    const now = '2026-12-06T09:00:00.000Z';
    client.set(STORAGE_KEYS.TASKS, tasksArraySchema, [
      {
        id: realTaskId,
        title: 'User real task',
        priority: 'high',
        dueDate: '2026-12-06',
        status: 'todo',
        goalId: null,
        createdAt: now,
        updatedAt: now,
      },
    ]);

    const { recordsCreated } = loadSampleData(client, '2026-12-06');
    expect(recordsCreated).toBeGreaterThan(2000);
    expect(hasSampleData(client)).toBe(true);
    expect(client.getCorruptedEntries()).toHaveLength(0);

    // Check storage usage stays comfortably under 5 MB budget
    const usage = getStorageUsage(client);
    expect(usage.percentUsed).toBeLessThan(60);

    const settings = client.get(STORAGE_KEYS.SETTINGS, settingsSchema, createDefaultSettings());
    const tasks = client.get(STORAGE_KEYS.TASKS, tasksArraySchema, []);
    const habits = client.get(STORAGE_KEYS.HABITS, habitsArraySchema, []);
    const habitLogs = client.get(STORAGE_KEYS.HABIT_LOGS, habitLogsArraySchema, []);
    const workouts = client.get(STORAGE_KEYS.WORKOUTS, workoutsArraySchema, []);
    const meals = client.get(STORAGE_KEYS.MEALS, mealsArraySchema, []);
    const waterLogs = client.get(STORAGE_KEYS.WATER_LOGS, waterLogsArraySchema, []);
    const sleepLogs = client.get(STORAGE_KEYS.SLEEP_LOGS, sleepLogsArraySchema, []);
    const moodLogs = client.get(STORAGE_KEYS.MOOD_LOGS, moodLogsArraySchema, []);
    const journalEntries = client.get(STORAGE_KEYS.JOURNAL_ENTRIES, journalEntriesArraySchema, []);
    const meditations = client.get(STORAGE_KEYS.MEDITATIONS, meditationsArraySchema, []);
    const studySessions = client.get(STORAGE_KEYS.STUDY_SESSIONS, studySessionsArraySchema, []);
    const readingItems = client.get(STORAGE_KEYS.READING_ITEMS, readingItemsArraySchema, []);
    const transactions = client.get(STORAGE_KEYS.TRANSACTIONS, transactionsArraySchema, []);
    const budgets = client.get(STORAGE_KEYS.BUDGETS, budgetsArraySchema, []);
    const savingsGoals = client.get(STORAGE_KEYS.SAVINGS_GOALS, savingsGoalsArraySchema, []);
    const goals = client.get(STORAGE_KEYS.GOALS, goalsArraySchema, []);

    expect(tasks.length).toBeGreaterThan(150);
    expect(goals).toHaveLength(3);
    expect(habitLogs.length).toBeGreaterThan(800);
    expect(meals.length).toBe(730);
    expect(transactions.length).toBeGreaterThan(250);

    const reportData: AllReportData = {
      tasks,
      habits,
      habitLogs,
      workouts,
      meals,
      waterLogs,
      sleepLogs,
      moodLogs,
      journalEntries,
      meditations,
      studySessions,
      readingItems,
      transactions,
      budgets,
      savingsGoals,
      settings,
    };

    const t0 = performance.now();
    const todayPillars = computePillarScores({
      date: '2026-12-06',
      tasks,
      habits,
      habitLogs,
      healthInputs: {
        workouts,
        meals,
        waterLogs,
        sleepLogs,
        targets: {
          dailyWaterTargetMl: settings.dailyWaterTargetMl,
          dailySleepTargetHours: settings.dailySleepTargetHours,
        },
      },
      mindInputs: {
        moodLogs,
        journalEntries,
        meditations,
        dailyMeditationTargetMinutes: settings.dailyMeditationTargetMinutes,
      },
      learnInputs: {
        studySessions,
        readingItems,
        dailyStudyTargetMinutes: settings.dailyStudyTargetMinutes,
      },
      moneyInputs: { transactions, budgets },
    });
    const weeklyPerf = computeWeeklyPerformance(
      '2026-12-06',
      tasks,
      habits,
      habitLogs,
      {
        workouts,
        meals,
        waterLogs,
        sleepLogs,
        targets: {
          dailyWaterTargetMl: settings.dailyWaterTargetMl,
          dailySleepTargetHours: settings.dailySleepTargetHours,
        },
      },
      {
        moodLogs,
        journalEntries,
        meditations,
        dailyMeditationTargetMinutes: settings.dailyMeditationTargetMinutes,
      },
      {
        studySessions,
        readingItems,
        dailyStudyTargetMinutes: settings.dailyStudyTargetMinutes,
      },
      { transactions, budgets },
    );
    const weeklyReport = computeWeeklyReport('2026-11-30', reportData, '2026-12-06');
    const monthlyReport = computeMonthlyReport('2026-12', reportData, '2026-12-06');
    const heatmaps = computeHabitHeatmaps(habits, habitLogs, '2026-12-06', 'monday', 12);
    const elapsedMs = performance.now() - t0;

    expect(todayPillars).toHaveLength(5);
    expect(weeklyPerf).toHaveLength(7);
    expect(weeklyReport.days).toHaveLength(7);
    expect(monthlyReport.days).toHaveLength(31);
    expect(heatmaps).toHaveLength(4);
    expect(elapsedMs).toBeLessThan(250);

    // Clear sample data must leave the real user task intact
    clearSampleData(client);
    expect(hasSampleData(client)).toBe(false);
    const remainingTasks = client.get(STORAGE_KEYS.TASKS, tasksArraySchema, []);
    expect(remainingTasks).toHaveLength(1);
    expect(remainingTasks[0]?.id).toBe(realTaskId);
  });
});
