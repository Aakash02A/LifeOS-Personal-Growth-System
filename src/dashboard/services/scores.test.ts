import { describe, expect, it } from 'vitest';
import type { Goal, Habit, HabitLog, Task } from '../../modules/discipline/types';
import {
  computeDashboardQuickLogTotals,
  computeDisciplineScore,
  computeOverallScore,
  computePillarScores,
  computeWeeklyPerformance,
  getGreetingForHour,
  getScheduledHabitsWithStreaks,
  getTodayTasksSorted,
  getUpcomingGoals,
  hasAnyWorkspaceData,
  isBackupReminderDue,
} from './scores';

const TS = '2026-12-06T09:00:00.000Z';

function makeTask(overrides: Partial<Task>): Task {
  return {
    id: crypto.randomUUID(),
    title: 'Sample task',
    priority: 'medium',
    dueDate: '2026-12-06',
    status: 'todo',
    goalId: null,
    createdAt: TS,
    updatedAt: TS,
    ...overrides,
  };
}

function makeHabit(overrides: Partial<Habit>): Habit {
  return {
    id: crypto.randomUUID(),
    name: 'Sample habit',
    frequencyType: 'daily',
    weeklyTarget: 7,
    weekdays: [],
    createdAt: TS,
    updatedAt: TS,
    ...overrides,
  };
}

describe('dashboard scores service', () => {
  it('computes Discipline score as (tasks ratio + habits ratio) / 2', () => {
    const habit1 = makeHabit({ id: '11111111-1111-4111-8111-111111111111' });
    const habit2 = makeHabit({ id: '22222222-2222-4222-8222-222222222222' });
    // Weekday-only habit NOT scheduled on Sunday 2026-12-06 (Mon=1)
    const monHabit = makeHabit({
      id: '33333333-3333-4333-8333-333333333333',
      frequencyType: 'specific_weekdays',
      weekdays: [1],
    });

    const tasks: Task[] = [
      makeTask({ dueDate: '2026-12-06', status: 'done' }),
      makeTask({ dueDate: '2026-12-06', status: 'todo' }),
      makeTask({ dueDate: '2026-12-07', status: 'done' }), // Future day, excluded
    ];

    const habitLogs: HabitLog[] = [
      {
        id: '44444444-4444-4444-8444-444444444444',
        habitId: habit1.id,
        date: '2026-12-06',
        completed: true,
        createdAt: TS,
        updatedAt: TS,
      },
      {
        id: '55555555-5555-4555-8555-555555555555',
        habitId: habit2.id,
        date: '2026-12-06',
        completed: false,
        createdAt: TS,
        updatedAt: TS,
      },
    ];

    // Tasks ratio = 1/2 = 0.5, Habits ratio = 1/2 = 0.5 => average = 0.5 => 50
    const breakdown = computeDisciplineScore(
      '2026-12-06',
      tasks,
      [habit1, habit2, monHabit],
      habitLogs,
    );
    expect(breakdown.tasksDone).toBe(1);
    expect(breakdown.tasksTotal).toBe(2);
    expect(breakdown.habitsDone).toBe(1);
    expect(breakdown.habitsTotal).toBe(2);
    expect(breakdown.score).toBe(50);
  });

  it('returns 0 with set up hint for unconfigured pillars and averages configured pillars', () => {
    const tasks = [makeTask({ dueDate: '2026-12-06', status: 'done' })];
    const habit = makeHabit({ id: '11111111-1111-4111-8111-111111111111' });
    const logs: HabitLog[] = [
      {
        id: '22222222-2222-4222-8222-222222222222',
        habitId: habit.id,
        date: '2026-12-06',
        completed: true,
        createdAt: TS,
        updatedAt: TS,
      },
    ];

    const pillars = computePillarScores({
      date: '2026-12-06',
      tasks,
      habits: [habit],
      habitLogs: logs,
    });

    expect(pillars).toHaveLength(5);
    expect(pillars.filter((p) => !p.isConfigured)).toHaveLength(4);
    expect(pillars.find((p) => p.id === 'health')?.score).toBe(0);
    expect(pillars.find((p) => p.id === 'health')?.hint).toBe('Set up');
    expect(pillars.find((p) => p.id === 'discipline')?.score).toBe(100);
    expect(computeOverallScore(pillars)).toBe(100);

    // Plugging in an additional pillar score works without modifying UI or overall formula
    const withHealth = computePillarScores({
      date: '2026-12-06',
      tasks,
      habits: [habit],
      habitLogs: logs,
      healthScore: 60,
    });
    expect(computeOverallScore(withHealth)).toBe(80);

    // Real healthInputs integration computes Physical Health pillar & blends overall score
    const withRealHealth = computePillarScores({
      date: '2026-12-06',
      tasks,
      habits: [habit],
      habitLogs: logs,
      healthInputs: {
        workouts: [],
        meals: [],
        waterLogs: [
          {
            id: '66666666-6666-4666-8666-666666666666',
            date: '2026-12-06',
            amountMl: 2500,
            createdAt: TS,
            updatedAt: TS,
          },
        ],
        sleepLogs: [],
        targets: { dailyWaterTargetMl: 2500, dailySleepTargetHours: 8 },
      },
    });
    expect(withRealHealth.find((p) => p.id === 'health')?.isConfigured).toBe(true);
    expect(withRealHealth.find((p) => p.id === 'health')?.score).toBe(25);
    expect(withRealHealth.find((p) => p.id === 'health')?.hint).toBe('1/4 targets');
    expect(computeOverallScore(withRealHealth)).toBe(63); // (100 + 25) / 2

    // Real mindInputs integration computes Mental Health pillar & blends overall score
    const withRealMind = computePillarScores({
      date: '2026-12-06',
      tasks,
      habits: [habit],
      habitLogs: logs,
      mindInputs: {
        moodLogs: [
          {
            id: '77777777-7777-4777-8777-777777777777',
            date: '2026-12-06',
            score: 4,
            tags: ['calm'],
            note: '',
            createdAt: TS,
            updatedAt: TS,
          },
        ],
        journalEntries: [
          {
            id: '88888888-8888-4888-8888-888888888888',
            date: '2026-12-06',
            title: 'Note',
            body: 'Focused',
            tags: [],
            createdAt: TS,
            updatedAt: TS,
          },
        ],
        meditations: [],
      },
    });
    expect(withRealMind.find((p) => p.id === 'mind')?.isConfigured).toBe(true);
    expect(withRealMind.find((p) => p.id === 'mind')?.score).toBe(67);
    expect(withRealMind.find((p) => p.id === 'mind')?.hint).toBe('2/3 check-ins');
    expect(computeOverallScore(withRealMind)).toBe(84); // (100 + 67) / 2

    // Real learnInputs integration computes Knowledge pillar & blends overall score
    const withRealLearn = computePillarScores({
      date: '2026-12-06',
      tasks,
      habits: [habit],
      habitLogs: logs,
      learnInputs: {
        studySessions: [
          {
            id: '99999999-9999-4999-8999-999999999999',
            date: '2026-12-06',
            durationMinutes: 45,
            mode: 'timer',
            skillId: null,
            courseId: null,
            notes: '',
            createdAt: TS,
            updatedAt: TS,
          },
        ],
        readingItems: [],
        dailyStudyTargetMinutes: 30,
      },
    });
    expect(withRealLearn.find((p) => p.id === 'learn')?.isConfigured).toBe(true);
    expect(withRealLearn.find((p) => p.id === 'learn')?.score).toBe(50);
    expect(withRealLearn.find((p) => p.id === 'learn')?.hint).toBe('1/2 targets');
    expect(computeOverallScore(withRealLearn)).toBe(75); // (100 + 50) / 2

    // Real moneyInputs integration computes Financial pillar & blends overall score
    const withRealMoney = computePillarScores({
      date: '2026-12-06',
      tasks,
      habits: [habit],
      habitLogs: logs,
      moneyInputs: {
        transactions: [
          {
            id: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
            type: 'expense',
            amountCents: 2000,
            category: 'Food',
            date: '2026-12-06',
            note: 'Lunch',
            createdAt: TS,
            updatedAt: TS,
          },
        ],
        budgets: [
          {
            id: 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb',
            month: '2026-12',
            category: 'Food',
            limitCents: 31000,
            createdAt: TS,
            updatedAt: TS,
          },
        ],
      },
    });
    expect(withRealMoney.find((p) => p.id === 'money')?.isConfigured).toBe(true);
    expect(withRealMoney.find((p) => p.id === 'money')?.score).toBe(100);
    expect(withRealMoney.find((p) => p.id === 'money')?.hint).toBe('2/2 checks');
    expect(computeOverallScore(withRealMoney)).toBe(100);
  });

  it('builds 7-day weekly performance series ending on referenceDate', () => {
    const habit = makeHabit({ id: '11111111-1111-4111-8111-111111111111' });
    const tasks = [
      makeTask({ dueDate: '2026-12-04', status: 'done' }),
      makeTask({ dueDate: '2026-12-06', status: 'done' }),
    ];
    const logs: HabitLog[] = [
      {
        id: '22222222-2222-4222-8222-222222222222',
        habitId: habit.id,
        date: '2026-12-06',
        completed: true,
        createdAt: TS,
        updatedAt: TS,
      },
    ];

    const series = computeWeeklyPerformance('2026-12-06', tasks, [habit], logs);
    expect(series).toHaveLength(7);
    expect(series[0].date).toBe('2026-11-30');
    expect(series[6].date).toBe('2026-12-06');
    expect(series.find((p) => p.date === '2026-12-04')?.overallScore).toBe(50);
    expect(series.find((p) => p.date === '2026-12-06')?.overallScore).toBe(100);
  });

  it('filters upcoming active goals, computes greeting, and checks 14-day backup reminder', () => {
    expect(getGreetingForHour(8)).toBe('Good morning');
    expect(getGreetingForHour(14)).toBe('Good afternoon');
    expect(getGreetingForHour(20)).toBe('Good evening');

    const goals: Goal[] = [
      {
        id: '1',
        title: 'Past goal',
        description: '',
        targetDate: '2026-12-01',
        milestones: [],
        status: 'active',
        createdAt: TS,
        updatedAt: TS,
      },
      {
        id: '2',
        title: 'Done goal',
        description: '',
        targetDate: '2026-12-10',
        milestones: [],
        status: 'completed',
        createdAt: TS,
        updatedAt: TS,
      },
      {
        id: '3',
        title: 'Goal C',
        description: '',
        targetDate: '2026-12-25',
        milestones: [],
        status: 'active',
        createdAt: TS,
        updatedAt: TS,
      },
      {
        id: '4',
        title: 'Goal A',
        description: '',
        targetDate: '2026-12-08',
        milestones: [],
        status: 'active',
        createdAt: TS,
        updatedAt: TS,
      },
      {
        id: '5',
        title: 'Goal B',
        description: '',
        targetDate: '2026-12-15',
        milestones: [],
        status: 'active',
        createdAt: TS,
        updatedAt: TS,
      },
      {
        id: '6',
        title: 'Goal D',
        description: '',
        targetDate: '2026-12-30',
        milestones: [],
        status: 'active',
        createdAt: TS,
        updatedAt: TS,
      },
    ];

    const upcoming = getUpcomingGoals(goals, '2026-12-06', 3);
    expect(upcoming.map((g) => g.title)).toEqual(['Goal A', 'Goal B', 'Goal C']);

    const ref = new Date('2026-12-20T12:00:00.000Z');
    expect(isBackupReminderDue('2026-12-10T12:00:00.000Z', TS, true, ref)).toBe(false);
    expect(isBackupReminderDue('2026-12-05T12:00:00.000Z', TS, true, ref)).toBe(true);
    expect(isBackupReminderDue(null, '2026-12-01T12:00:00.000Z', false, ref)).toBe(false);
    expect(isBackupReminderDue(null, '2026-12-01T12:00:00.000Z', true, ref)).toBe(true);
  });

  it('sorts today tasks by status/priority, groups scheduled habit streaks, and summarizes quick logs & workspace data', () => {
    const tasks: Task[] = [
      makeTask({ id: '1', title: 'Done high', priority: 'high', status: 'done', dueDate: '2026-12-06' }),
      makeTask({ id: '2', title: 'Todo low', priority: 'low', status: 'todo', dueDate: '2026-12-06' }),
      makeTask({ id: '3', title: 'Todo high', priority: 'high', status: 'todo', dueDate: '2026-12-06' }),
      makeTask({ id: '4', title: 'Tomorrow', priority: 'high', status: 'todo', dueDate: '2026-12-07' }),
    ];
    expect(getTodayTasksSorted(tasks, '2026-12-06').map((t) => t.id)).toEqual(['3', '2', '1']);

    const habitDaily = makeHabit({ id: 'h1', frequencyType: 'daily' });
    const habitMonOnly = makeHabit({ id: 'h2', frequencyType: 'specific_weekdays', weekdays: [1] });
    const logs: HabitLog[] = [
      { id: 'l1', habitId: 'h1', date: '2026-12-05', completed: true, createdAt: TS, updatedAt: TS },
      { id: 'l2', habitId: 'h1', date: '2026-12-06', completed: true, createdAt: TS, updatedAt: TS },
    ];
    const scheduled = getScheduledHabitsWithStreaks([habitDaily, habitMonOnly], logs, '2026-12-06', 'monday');
    expect(scheduled).toHaveLength(1);
    expect(scheduled[0].habit.id).toBe('h1');
    expect(scheduled[0].streak.current).toBe(2);

    const totals = computeDashboardQuickLogTotals('2026-12-06', {
      waterLogs: [
        { id: 'w1', date: '2026-12-06', amountMl: 300, createdAt: TS, updatedAt: TS },
        { id: 'w2', date: '2026-12-06', amountMl: 500, createdAt: TS, updatedAt: TS },
        { id: 'w3', date: '2026-12-05', amountMl: 1000, createdAt: TS, updatedAt: TS },
      ],
      moodLogs: [
        { id: 'm1', date: '2026-12-06', score: 4, tags: ['calm'], note: '', createdAt: TS, updatedAt: TS },
      ],
      meditations: [
        { id: 'md1', date: '2026-12-06', durationMinutes: 10, mode: 'timer', notes: '', createdAt: TS, updatedAt: TS },
        { id: 'md2', date: '2026-12-06', durationMinutes: 5, mode: 'manual', notes: '', createdAt: TS, updatedAt: TS },
      ],
      transactions: [
        { id: 'tx1', type: 'expense', amountCents: 1200, category: 'Food', date: '2026-12-06', note: '', createdAt: TS, updatedAt: TS },
        { id: 'tx2', type: 'income', amountCents: 50000, category: 'Salary', date: '2026-12-06', note: '', createdAt: TS, updatedAt: TS },
      ],
    });
    expect(totals.todayWaterMl).toBe(800);
    expect(totals.todayMood?.score).toBe(4);
    expect(totals.todayMeditationMinutes).toBe(15);
    expect(totals.todayExpenseCents).toBe(1200);

    const emptyWorkspace = {
      tasksCount: 0,
      habitsCount: 0,
      goalsCount: 0,
      weeklyReviewsCount: 0,
      hasRoutineItems: false,
      workoutsCount: 0,
      mealsCount: 0,
      waterLogsCount: 0,
      sleepLogsCount: 0,
      bodyMetricsCount: 0,
      moodLogsCount: 0,
      journalEntriesCount: 0,
      meditationsCount: 0,
      hasStressCompletions: false,
      learningGoalsCount: 0,
      skillsCount: 0,
      coursesCount: 0,
      readingItemsCount: 0,
      studySessionsCount: 0,
      transactionsCount: 0,
      budgetsCount: 0,
      savingsGoalsCount: 0,
    };
    expect(hasAnyWorkspaceData(emptyWorkspace)).toBe(false);
    expect(hasAnyWorkspaceData({ ...emptyWorkspace, workoutsCount: 1 })).toBe(true);
  });
});
