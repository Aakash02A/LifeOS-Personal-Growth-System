import { describe, expect, it } from 'vitest';
import type { AllReportData } from './reportsService';
import {
  buildWeeklyReviewPrefill,
  computeHabitHeatmaps,
  computeMonthlyReport,
  computeWeeklyReport,
  getPillarFormulas,
  getWeekRange,
  scoreToFiveRating,
} from './reportsService';

const TS = '2026-12-06T09:00:00.000Z';

function makeBaseData(overrides: Partial<AllReportData> = {}): AllReportData {
  return {
    tasks: [],
    habits: [],
    habitLogs: [],
    workouts: [],
    meals: [],
    waterLogs: [],
    sleepLogs: [],
    moodLogs: [],
    journalEntries: [],
    meditations: [],
    studySessions: [],
    readingItems: [],
    transactions: [],
    budgets: [],
    savingsGoals: [],
    settings: {
      weekStartDay: 'monday',
      dailyCalorieTarget: 2200,
      dailyWaterTargetMl: 2500,
      dailySleepTargetHours: 8,
      dailyMeditationTargetMinutes: 5,
      dailyStudyTargetMinutes: 30,
      defaultCurrency: 'USD',
    },
    ...overrides,
  };
}

describe('reportsService pure calculations', () => {
  it('computes weekly report pillar averages, best/worst day, habit consistency, study hours, spending, and workouts', () => {
    const habitId = '11111111-1111-4111-8111-111111111111';
    const data = makeBaseData({
      tasks: [
        {
          id: 't1',
          title: 'Deep work',
          priority: 'high',
          dueDate: '2026-12-01',
          status: 'done',
          goalId: null,
          createdAt: TS,
          updatedAt: TS,
        },
        {
          id: 't2',
          title: 'Inbox zero',
          priority: 'low',
          dueDate: '2026-12-02',
          status: 'todo',
          goalId: null,
          createdAt: TS,
          updatedAt: TS,
        },
      ],
      habits: [
        {
          id: habitId,
          name: 'Morning Walk',
          frequencyType: 'daily',
          weeklyTarget: 7,
          weekdays: [],
          createdAt: TS,
          updatedAt: TS,
        },
      ],
      habitLogs: [
        { id: 'hl1', habitId, date: '2026-12-01', completed: true, createdAt: TS, updatedAt: TS },
        { id: 'hl2', habitId, date: '2026-12-02', completed: true, createdAt: TS, updatedAt: TS },
        { id: 'hl3', habitId, date: '2026-12-03', completed: true, createdAt: TS, updatedAt: TS },
      ],
      workouts: [
        {
          id: 'w1',
          date: '2026-12-01',
          type: 'strength',
          durationMinutes: 45,
          exercises: [],
          notes: '',
          createdAt: TS,
          updatedAt: TS,
        },
        {
          id: 'w2',
          date: '2026-12-04',
          type: 'cardio',
          durationMinutes: 30,
          exercises: [],
          notes: '',
          createdAt: TS,
          updatedAt: TS,
        },
      ],
      waterLogs: [
        { id: 'wt1', date: '2026-12-01', amountMl: 2500, createdAt: TS, updatedAt: TS },
      ],
      sleepLogs: [
        {
          id: 'sl1',
          date: '2026-12-01',
          bedtime: '23:00',
          wakeTime: '07:00',
          durationMinutes: 480,
          quality: 4,
          createdAt: TS,
          updatedAt: TS,
        },
      ],
      meals: [
        {
          id: 'ml1',
          date: '2026-12-01',
          name: 'Oats',
          mealType: 'breakfast',
          calories: 400,
          proteinG: 15,
          carbsG: 60,
          fatG: 10,
          createdAt: TS,
          updatedAt: TS,
        },
      ],
      moodLogs: [
        { id: 'md1', date: '2026-12-01', score: 5, tags: [], note: '', createdAt: TS, updatedAt: TS },
      ],
      journalEntries: [
        {
          id: 'j1',
          date: '2026-12-01',
          title: 'Log',
          body: 'Great focus',
          tags: [],
          createdAt: TS,
          updatedAt: TS,
        },
      ],
      meditations: [
        {
          id: 'm1',
          date: '2026-12-01',
          durationMinutes: 10,
          mode: 'timer',
          notes: '',
          createdAt: TS,
          updatedAt: TS,
        },
      ],
      studySessions: [
        {
          id: 's1',
          date: '2026-12-01',
          durationMinutes: 60,
          mode: 'timer',
          skillId: null,
          courseId: null,
          notes: '',
          createdAt: TS,
          updatedAt: TS,
        },
        {
          id: 's2',
          date: '2026-12-03',
          durationMinutes: 30,
          mode: 'manual',
          skillId: null,
          courseId: null,
          notes: '',
          createdAt: TS,
          updatedAt: TS,
        },
      ],
      readingItems: [
        {
          id: 'r1',
          title: 'Book',
          author: 'Author',
          totalPages: 200,
          pagesRead: 40,
          status: 'reading',
          rating: null,
          notes: '',
          finishedDate: null,
          readDates: ['2026-12-01'],
          createdAt: TS,
          updatedAt: TS,
        },
      ],
      transactions: [
        {
          id: 'tx1',
          type: 'expense',
          amountCents: 2500,
          category: 'Food',
          date: '2026-12-01',
          note: 'Lunch',
          createdAt: TS,
          updatedAt: TS,
        },
        {
          id: 'tx2',
          type: 'expense',
          amountCents: 1500,
          category: 'Transport',
          date: '2026-12-03',
          note: 'Subway',
          createdAt: TS,
          updatedAt: TS,
        },
        {
          id: 'tx3',
          type: 'income',
          amountCents: 50000,
          category: 'Salary',
          date: '2026-12-01',
          note: 'Bonus',
          createdAt: TS,
          updatedAt: TS,
        },
      ],
      budgets: [
        {
          id: 'b1',
          month: '2026-12',
          category: 'Food',
          limitCents: 100000,
          createdAt: TS,
          updatedAt: TS,
        },
      ],
    });

    const { weekStart, weekEnd } = getWeekRange('2026-12-06', 'monday');
    expect(weekStart).toBe('2026-11-30');
    expect(weekEnd).toBe('2026-12-06');

    const weekly = computeWeeklyReport('2026-11-30', data);
    expect(weekly.days).toHaveLength(7);
    // 2026-12-01 had 100 across all 5 pillars!
    expect(weekly.bestDay).toEqual({ date: '2026-12-01', overallScore: 100 });
    expect(weekly.worstDay?.overallScore).toBeLessThan(100);
    expect(weekly.habitConsistency.completedCount).toBe(3);
    expect(weekly.habitConsistency.scheduledCount).toBe(7);
    expect(weekly.habitConsistency.percent).toBe(43);
    expect(weekly.studyMinutes).toBe(90);
    expect(weekly.studyHours).toBe(1.5);
    expect(weekly.spendingTotalCents).toBe(4000);
    expect(weekly.incomeTotalCents).toBe(50000);
    expect(weekly.workoutCount).toBe(2);
    expect(weekly.tasksDoneCount).toBe(1);
    expect(weekly.tasksTotalCount).toBe(2);
    expect(weekly.moodAverage).toBe(5);

    const prefill = buildWeeklyReviewPrefill(weekly, 'USD');
    expect(prefill.weekStartDate).toBe('2026-11-30');
    expect(prefill.wins).toContain('Workouts: 2');
    expect(prefill.wins).toContain('Study: 1.5 hrs');
    expect(prefill.lessons).toContain('$40.00');
    expect(prefill.ratings.discipline).toBeGreaterThanOrEqual(1);
    expect(prefill.ratings.discipline).toBeLessThanOrEqual(5);
  });

  it('computes monthly report including mood trend, savings progress, and budget results', () => {
    const data = makeBaseData({
      moodLogs: [
        { id: 'm1', date: '2026-11-15', score: 3, tags: [], note: '', createdAt: TS, updatedAt: TS },
        { id: 'm2', date: '2026-12-01', score: 4, tags: [], note: '', createdAt: TS, updatedAt: TS },
        { id: 'm3', date: '2026-12-05', score: 5, tags: [], note: '', createdAt: TS, updatedAt: TS },
      ],
      transactions: [
        { id: 't1', type: 'income', amountCents: 200000, category: 'Salary', date: '2026-12-01', note: '', createdAt: TS, updatedAt: TS },
        { id: 't2', type: 'expense', amountCents: 45000, category: 'Food', date: '2026-12-03', note: '', createdAt: TS, updatedAt: TS },
      ],
      budgets: [
        { id: 'b1', month: '2026-12', category: 'Food', limitCents: 50000, createdAt: TS, updatedAt: TS },
      ],
      savingsGoals: [
        {
          id: 'sg1',
          title: 'Emergency Fund',
          targetCents: 100000,
          currentCents: 60000,
          deadline: '2027-06-01',
          contributions: [
            { id: 'c1', amountCents: 15000, date: '2026-12-02', note: 'Dec deposit', createdAt: TS },
          ],
          createdAt: TS,
          updatedAt: TS,
        },
      ],
    });

    const monthly = computeMonthlyReport('2026-12', data, '2026-12-06');
    expect(monthly.days).toHaveLength(31);
    expect(monthly.moodTrend.averageScore).toBe(4.5);
    expect(monthly.moodTrend.previousMonthAverage).toBe(3);
    expect(monthly.moodTrend.deltaVsPrevious).toBe(1.5);
    expect(monthly.savingsProgress.overallPercent).toBe(60);
    expect(monthly.savingsProgress.contributionsThisMonthCents).toBe(15000);
    expect(monthly.budgetResults.warningCount).toBe(1); // 45000/50000 = 90%
    expect(monthly.savingsRatePercent).toBe(78); // (200000 - 45000) / 200000
  });

  it('builds per-habit 12-week consistency heatmaps and maps scores to 1-5 ratings', () => {
    const habitId = '11111111-1111-4111-8111-111111111111';
    const heatmaps = computeHabitHeatmaps(
      [
        {
          id: habitId,
          name: 'Read',
          frequencyType: 'daily',
          weeklyTarget: 7,
          weekdays: [],
          createdAt: TS,
          updatedAt: TS,
        },
      ],
      [
        { id: 'l1', habitId, date: '2026-12-05', completed: true, createdAt: TS, updatedAt: TS },
        { id: 'l2', habitId, date: '2026-12-06', completed: true, createdAt: TS, updatedAt: TS },
      ],
      '2026-12-06',
      'monday',
      4,
    );

    expect(heatmaps).toHaveLength(1);
    expect(heatmaps[0].weeks).toHaveLength(4);
    expect(heatmaps[0].currentStreak).toBe(2);
    expect(heatmaps[0].weeks[3][6].status).toBe('completed');
    expect(heatmaps[0].weeks[3][0].status).toBe('missed');

    expect(scoreToFiveRating(0)).toBe(1);
    expect(scoreToFiveRating(50)).toBe(3);
    expect(scoreToFiveRating(100)).toBe(5);

    const formulas = getPillarFormulas(makeBaseData().settings);
    expect(formulas).toHaveLength(5);
    expect(formulas.find((f) => f.id === 'mind')?.targetSummary).toContain('5 min');
  });
});
