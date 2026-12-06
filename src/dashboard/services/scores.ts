import { differenceInCalendarDays, format, parseISO, subDays } from 'date-fns';
import { computeHabitStreaks } from '../../modules/discipline/services/streaks';
import type {
  Goal,
  Habit,
  HabitLog,
  StreakResult,
  Task,
} from '../../modules/discipline/types';
import {
  computePhysicalHealthScore,
  type HealthScoreInputs,
} from '../../modules/health/services/healthScore';
import type { WaterLog } from '../../modules/health/types';
import {
  computeKnowledgeScore,
  type LearnScoreInputs,
} from '../../modules/learn/services/learnScore';
import {
  computeMentalHealthScore,
  type MindScoreInputs,
} from '../../modules/mind/services/mindScore';
import type { MeditationSession, MoodLog } from '../../modules/mind/types';
import {
  computeFinancialScore,
  type MoneyScoreInputs,
} from '../../modules/money/services/moneyScore';
import type { Transaction } from '../../modules/money/types';
import type { LocalDateString, WeekStartDay } from '../../types/common';

export type PillarId = 'health' | 'mind' | 'learn' | 'money' | 'discipline';

export interface PillarScore {
  id: PillarId;
  label: string;
  shortLabel: string;
  route: string;
  score: number;
  isConfigured: boolean;
  hint: string;
}

interface ScoreInputs {
  date: LocalDateString;
  tasks: Task[];
  habits: Habit[];
  habitLogs: HabitLog[];
  healthInputs?: HealthScoreInputs;
  mindInputs?: MindScoreInputs;
  learnInputs?: LearnScoreInputs;
  moneyInputs?: MoneyScoreInputs;
  healthScore?: number | null;
  mindScore?: number | null;
  learnScore?: number | null;
  moneyScore?: number | null;
}

export interface DailyPerformancePoint {
  date: LocalDateString;
  label: string;
  fullLabel: string;
  overallScore: number;
  disciplineScore: number;
}

interface DisciplineScoreBreakdown {
  score: number;
  tasksDone: number;
  tasksTotal: number;
  habitsDone: number;
  habitsTotal: number;
}

function clampScore(value: number): number {
  return Math.max(0, Math.min(100, Math.round(value)));
}

export function isHabitScheduledOnDate(
  habit: Pick<Habit, 'frequencyType' | 'weekdays'>,
  date: LocalDateString,
): boolean {
  if (habit.frequencyType === 'daily' || habit.frequencyType === 'weekly_target') {
    return true;
  }
  const dayOfWeek = parseISO(date).getDay();
  return habit.weekdays.includes(dayOfWeek);
}

/**
 * Discipline score = ((tasks completed ratio + habits completed ratio) / 2) * 100.
 */
export function computeDisciplineScore(
  date: LocalDateString,
  tasks: Task[],
  habits: Habit[],
  habitLogs: HabitLog[],
): DisciplineScoreBreakdown {
  const tasksDue = tasks.filter((t) => t.dueDate === date);
  const tasksTotal = tasksDue.length;
  const tasksDone = tasksDue.filter((t) => t.status === 'done').length;
  const taskRatio = tasksTotal > 0 ? tasksDone / tasksTotal : 0;

  const scheduledHabits = habits.filter((h) => isHabitScheduledOnDate(h, date));
  const habitsTotal = scheduledHabits.length;
  const completedIds = new Set(
    habitLogs
      .filter((log) => log.date === date && log.completed)
      .map((log) => log.habitId),
  );
  const habitsDone = scheduledHabits.filter((h) => completedIds.has(h.id)).length;
  const habitRatio = habitsTotal > 0 ? habitsDone / habitsTotal : 0;

  const score = clampScore(((taskRatio + habitRatio) / 2) * 100);

  return {
    score,
    tasksDone,
    tasksTotal,
    habitsDone,
    habitsTotal,
  };
}

export function computePillarScores(inputs: ScoreInputs): PillarScore[] {
  const discipline = computeDisciplineScore(
    inputs.date,
    inputs.tasks,
    inputs.habits,
    inputs.habitLogs,
  );

  const makeOptionalPillar = (
    id: Exclude<PillarId, 'discipline'>,
    label: string,
    shortLabel: string,
    route: string,
    externalScore: number | null | undefined,
  ): PillarScore => {
    if (externalScore !== null && externalScore !== undefined) {
      return {
        id,
        label,
        shortLabel,
        route,
        score: clampScore(externalScore),
        isConfigured: true,
        hint: 'Active',
      };
    }
    return {
      id,
      label,
      shortLabel,
      route,
      score: 0,
      isConfigured: false,
      hint: 'Set up',
    };
  };

  const healthBreakdown = inputs.healthInputs
    ? computePhysicalHealthScore(inputs.date, inputs.healthInputs)
    : null;

  const healthPillar: PillarScore = healthBreakdown
    ? {
        id: 'health',
        label: 'Physical Health',
        shortLabel: 'Health',
        route: '/health',
        score: healthBreakdown.score,
        isConfigured: true,
        hint: `${healthBreakdown.metCount}/4 targets`,
      }
    : makeOptionalPillar(
        'health',
        'Physical Health',
        'Health',
        '/health',
        inputs.healthScore,
      );

  const mindBreakdown = inputs.mindInputs
    ? computeMentalHealthScore(inputs.date, inputs.mindInputs)
    : null;

  const mindPillar: PillarScore = mindBreakdown
    ? {
        id: 'mind',
        label: 'Mental Health',
        shortLabel: 'Mind',
        route: '/mind',
        score: mindBreakdown.score,
        isConfigured: true,
        hint: `${mindBreakdown.metCount}/3 check-ins`,
      }
    : makeOptionalPillar('mind', 'Mental Health', 'Mind', '/mind', inputs.mindScore);

  const learnBreakdown = inputs.learnInputs
    ? computeKnowledgeScore(inputs.date, inputs.learnInputs)
    : null;

  const learnPillar: PillarScore = learnBreakdown
    ? {
        id: 'learn',
        label: 'Knowledge & Learning',
        shortLabel: 'Learn',
        route: '/learn',
        score: learnBreakdown.score,
        isConfigured: true,
        hint: `${learnBreakdown.metCount}/2 targets`,
      }
    : makeOptionalPillar('learn', 'Knowledge & Learning', 'Learn', '/learn', inputs.learnScore);

  const moneyBreakdown = inputs.moneyInputs
    ? computeFinancialScore(inputs.date, inputs.moneyInputs)
    : null;

  const moneyPillar: PillarScore = moneyBreakdown
    ? {
        id: 'money',
        label: 'Financial Management',
        shortLabel: 'Finance',
        route: '/money',
        score: moneyBreakdown.score,
        isConfigured: true,
        hint: `${moneyBreakdown.metCount}/2 checks`,
      }
    : makeOptionalPillar('money', 'Financial Management', 'Finance', '/money', inputs.moneyScore);

  return [
    healthPillar,
    mindPillar,
    learnPillar,
    moneyPillar,
    {
      id: 'discipline',
      label: 'Discipline & Consistency',
      shortLabel: 'Discipline',
      route: '/discipline',
      score: discipline.score,
      isConfigured: true,
      hint: `${discipline.tasksDone}/${discipline.tasksTotal} tasks · ${discipline.habitsDone}/${discipline.habitsTotal} habits`,
    },
  ];
}

export function computeOverallScore(pillars: PillarScore[]): number {
  const configured = pillars.filter((p) => p.isConfigured);
  if (configured.length === 0) return 0;
  const total = configured.reduce((sum, p) => sum + p.score, 0);
  return clampScore(total / configured.length);
}

export function computeWeeklyPerformance(
  referenceDate: LocalDateString,
  tasks: Task[],
  habits: Habit[],
  habitLogs: HabitLog[],
  healthInputs?: HealthScoreInputs,
  mindInputs?: MindScoreInputs,
  learnInputs?: LearnScoreInputs,
  moneyInputs?: MoneyScoreInputs,
): DailyPerformancePoint[] {
  const refObj = parseISO(referenceDate);
  const windowDates: LocalDateString[] = [];
  for (let offset = 6; offset >= 0; offset -= 1) {
    windowDates.push(format(subDays(refObj, offset), 'yyyy-MM-dd'));
  }
  const rangeStart = windowDates[0];
  const rangeEnd = windowDates[windowDates.length - 1];
  const startMonthPrefix = `${rangeStart.slice(0, 7)}-`;
  const endMonthPrefix = `${rangeEnd.slice(0, 7)}-`;

  const scopedTasks = tasks.filter(
    (t) => t.dueDate !== null && t.dueDate >= rangeStart && t.dueDate <= rangeEnd,
  );
  const scopedHabitLogs = habitLogs.filter(
    (l) => l.completed && l.date >= rangeStart && l.date <= rangeEnd,
  );

  const scopedHealthInputs: HealthScoreInputs | undefined = healthInputs
    ? {
        ...healthInputs,
        workouts: healthInputs.workouts.filter(
          (w) => w.date >= rangeStart && w.date <= rangeEnd,
        ),
        meals: healthInputs.meals.filter(
          (m) => m.date >= rangeStart && m.date <= rangeEnd,
        ),
        waterLogs: healthInputs.waterLogs.filter(
          (w) => w.date >= rangeStart && w.date <= rangeEnd,
        ),
        sleepLogs: healthInputs.sleepLogs.filter(
          (s) => s.date >= rangeStart && s.date <= rangeEnd,
        ),
      }
    : undefined;

  const scopedMindInputs: MindScoreInputs | undefined = mindInputs
    ? {
        ...mindInputs,
        moodLogs: mindInputs.moodLogs.filter(
          (m) => m.date >= rangeStart && m.date <= rangeEnd,
        ),
        journalEntries: mindInputs.journalEntries.filter(
          (j) => j.date >= rangeStart && j.date <= rangeEnd,
        ),
        meditations: mindInputs.meditations.filter(
          (m) => m.date >= rangeStart && m.date <= rangeEnd,
        ),
      }
    : undefined;

  const scopedLearnInputs: LearnScoreInputs | undefined = learnInputs
    ? {
        ...learnInputs,
        studySessions: learnInputs.studySessions.filter(
          (s) => s.date >= rangeStart && s.date <= rangeEnd,
        ),
        readingItems: learnInputs.readingItems.filter(
          (r) =>
            (r.finishedDate !== null &&
              r.finishedDate >= rangeStart &&
              r.finishedDate <= rangeEnd) ||
            r.readDates.some((d) => d >= rangeStart && d <= rangeEnd),
        ),
      }
    : undefined;

  const scopedMoneyInputs: MoneyScoreInputs | undefined = moneyInputs
    ? {
        budgets: moneyInputs.budgets.filter(
          (b) => b.month === rangeStart.slice(0, 7) || b.month === rangeEnd.slice(0, 7),
        ),
        transactions: moneyInputs.transactions.filter(
          (t) =>
            t.date <= rangeEnd &&
            (t.date.startsWith(startMonthPrefix) || t.date.startsWith(endMonthPrefix)),
        ),
      }
    : undefined;

  const points: DailyPerformancePoint[] = [];

  for (let offset = 6; offset >= 0; offset -= 1) {
    const dayObj = subDays(refObj, offset);
    const dayStr = format(dayObj, 'yyyy-MM-dd');
    const pillars = computePillarScores({
      date: dayStr,
      tasks: scopedTasks,
      habits,
      habitLogs: scopedHabitLogs,
      healthInputs: scopedHealthInputs,
      mindInputs: scopedMindInputs,
      learnInputs: scopedLearnInputs,
      moneyInputs: scopedMoneyInputs,
    });
    const overallScore = computeOverallScore(pillars);
    const disciplinePillar = pillars.find((p) => p.id === 'discipline');

    points.push({
      date: dayStr,
      label: format(dayObj, 'EEE'),
      fullLabel: format(dayObj, 'MMM d'),
      overallScore,
      disciplineScore: disciplinePillar?.score ?? 0,
    });
  }

  return points;
}

export function getGreetingForHour(hour: number): string {
  if (hour < 12) return 'Good morning';
  if (hour < 18) return 'Good afternoon';
  return 'Good evening';
}

export function getUpcomingGoals(
  goals: Goal[],
  today: LocalDateString,
  limit = 3,
): Goal[] {
  return goals
    .filter((g) => g.status === 'active' && g.targetDate >= today)
    .sort((a, b) => a.targetDate.localeCompare(b.targetDate))
    .slice(0, limit);
}

export function isBackupReminderDue(
  lastExportAt: string | null | undefined,
  settingsCreatedAt: string,
  hasAnyUserData: boolean,
  referenceDate: Date = new Date(),
): boolean {
  if (lastExportAt) {
    return differenceInCalendarDays(referenceDate, parseISO(lastExportAt)) > 14;
  }
  if (!hasAnyUserData) {
    return false;
  }
  return differenceInCalendarDays(referenceDate, parseISO(settingsCreatedAt)) > 14;
}

export function getTodayTasksSorted(
  tasks: Task[],
  today: LocalDateString,
): Task[] {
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
}

export function getScheduledHabitsWithStreaks(
  habits: Habit[],
  habitLogs: HabitLog[],
  today: LocalDateString,
  weekStartDay: WeekStartDay,
): Array<{ habit: Habit; streak: StreakResult }> {
  const logsByHabit = new Map<string, string[]>();
  for (const log of habitLogs) {
    if (!log.completed) continue;
    const arr = logsByHabit.get(log.habitId) ?? [];
    arr.push(log.date);
    logsByHabit.set(log.habitId, arr);
  }

  return habits
    .filter((habit) => isHabitScheduledOnDate(habit, today))
    .map((habit) => ({
      habit,
      streak: computeHabitStreaks(
        habit,
        logsByHabit.get(habit.id) ?? [],
        today,
        weekStartDay,
      ),
    }));
}

export function computeDashboardQuickLogTotals(
  today: LocalDateString,
  inputs: {
    waterLogs: WaterLog[];
    moodLogs: MoodLog[];
    meditations: MeditationSession[];
    transactions: Transaction[];
  },
): {
  todayWaterMl: number;
  todayMood: MoodLog | null;
  todayMeditationMinutes: number;
  todayExpenseCents: number;
} {
  const todayWaterMl = inputs.waterLogs
    .filter((w) => w.date === today)
    .reduce((sum, w) => sum + w.amountMl, 0);

  const todayMood = inputs.moodLogs.find((m) => m.date === today) ?? null;

  const todayMeditationMinutes = inputs.meditations
    .filter((m) => m.date === today)
    .reduce((sum, m) => sum + m.durationMinutes, 0);

  const todayExpenseCents = inputs.transactions
    .filter((t) => t.date === today && t.type === 'expense')
    .reduce((sum, t) => sum + t.amountCents, 0);

  return {
    todayWaterMl,
    todayMood,
    todayMeditationMinutes,
    todayExpenseCents,
  };
}

export function hasAnyWorkspaceData(inputs: {
  tasksCount: number;
  habitsCount: number;
  goalsCount: number;
  weeklyReviewsCount: number;
  hasRoutineItems: boolean;
  workoutsCount: number;
  mealsCount: number;
  waterLogsCount: number;
  sleepLogsCount: number;
  bodyMetricsCount: number;
  moodLogsCount: number;
  journalEntriesCount: number;
  meditationsCount: number;
  hasStressCompletions: boolean;
  learningGoalsCount: number;
  skillsCount: number;
  coursesCount: number;
  readingItemsCount: number;
  studySessionsCount: number;
  transactionsCount: number;
  budgetsCount: number;
  savingsGoalsCount: number;
}): boolean {
  return (
    inputs.tasksCount > 0 ||
    inputs.habitsCount > 0 ||
    inputs.goalsCount > 0 ||
    inputs.weeklyReviewsCount > 0 ||
    inputs.hasRoutineItems ||
    inputs.workoutsCount > 0 ||
    inputs.mealsCount > 0 ||
    inputs.waterLogsCount > 0 ||
    inputs.sleepLogsCount > 0 ||
    inputs.bodyMetricsCount > 0 ||
    inputs.moodLogsCount > 0 ||
    inputs.journalEntriesCount > 0 ||
    inputs.meditationsCount > 0 ||
    inputs.hasStressCompletions ||
    inputs.learningGoalsCount > 0 ||
    inputs.skillsCount > 0 ||
    inputs.coursesCount > 0 ||
    inputs.readingItemsCount > 0 ||
    inputs.studySessionsCount > 0 ||
    inputs.transactionsCount > 0 ||
    inputs.budgetsCount > 0 ||
    inputs.savingsGoalsCount > 0
  );
}
