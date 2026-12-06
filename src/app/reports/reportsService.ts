import {
  addDays,
  format,
  getDaysInMonth,
  parseISO,
  startOfWeek,
  subDays,
  subMonths,
} from 'date-fns';
import {
  computeOverallScore,
  computePillarScores,
  isHabitScheduledOnDate,
  type PillarId,
} from '../../dashboard/services/scores';
import { computeHabitStreaks } from '../../modules/discipline/services/streaks';
import type {
  Habit,
  HabitLog,
  PillarRatings,
  Task,
} from '../../modules/discipline/types';
import type {
  MealEntry,
  SleepLog,
  WaterLog,
  Workout,
} from '../../modules/health/types';
import type { ReadingItem, StudySession } from '../../modules/learn/types';
import type {
  JournalEntry,
  MeditationSession,
  MoodLog,
} from '../../modules/mind/types';
import { computeBudgetStatuses } from '../../modules/money/services/moneyScore';
import type {
  Budget,
  BudgetStatusSummary,
  SavingsGoal,
  Transaction,
} from '../../modules/money/types';
import type { LocalDateString, WeekStartDay } from '../../types/common';
import { formatCurrencyCents, type CurrencyCode } from '../../utils/format';

export interface ReportSettingsInputs {
  weekStartDay: WeekStartDay;
  dailyCalorieTarget: number;
  dailyWaterTargetMl: number;
  dailySleepTargetHours: number;
  dailyMeditationTargetMinutes: number;
  dailyStudyTargetMinutes: number;
  defaultCurrency: CurrencyCode;
}

export interface AllReportData {
  tasks: Task[];
  habits: Habit[];
  habitLogs: HabitLog[];
  workouts: Workout[];
  meals: MealEntry[];
  waterLogs: WaterLog[];
  sleepLogs: SleepLog[];
  moodLogs: MoodLog[];
  journalEntries: JournalEntry[];
  meditations: MeditationSession[];
  studySessions: StudySession[];
  readingItems: ReadingItem[];
  transactions: Transaction[];
  budgets: Budget[];
  savingsGoals: SavingsGoal[];
  settings: ReportSettingsInputs;
}

export interface DailyReportSnapshot {
  date: LocalDateString;
  label: string;
  overallScore: number;
  pillarScores: Record<PillarId, number>;
}

export interface DayScoreHighlight {
  date: LocalDateString;
  overallScore: number;
}

export interface HabitConsistencySummary {
  percent: number;
  completedCount: number;
  scheduledCount: number;
}

export interface WeeklyReportSummary {
  weekStart: LocalDateString;
  weekEnd: LocalDateString;
  days: DailyReportSnapshot[];
  pillarAverages: Record<PillarId, number>;
  overallAverage: number;
  bestDay: DayScoreHighlight | null;
  worstDay: DayScoreHighlight | null;
  habitConsistency: HabitConsistencySummary;
  studyMinutes: number;
  studyHours: number;
  spendingTotalCents: number;
  incomeTotalCents: number;
  workoutCount: number;
  meditationMinutes: number;
  tasksDoneCount: number;
  tasksTotalCount: number;
  moodAverage: number | null;
  suggestedRatings: PillarRatings;
}

export interface MonthlyMoodPoint {
  date: LocalDateString;
  label: string;
  score: number | null;
}

export interface MonthlySavingsGoalSummary {
  id: string;
  title: string;
  currentCents: number;
  targetCents: number;
  percent: number;
  deadline: LocalDateString;
  contributedThisMonthCents: number;
}

export interface MonthlyReportSummary {
  month: string;
  previousMonth: string;
  days: DailyReportSnapshot[];
  pillarAverages: Record<PillarId, number>;
  overallAverage: number;
  bestDay: DayScoreHighlight | null;
  worstDay: DayScoreHighlight | null;
  habitConsistency: HabitConsistencySummary;
  studyMinutes: number;
  studyHours: number;
  spendingTotalCents: number;
  incomeTotalCents: number;
  netCents: number;
  savingsRatePercent: number;
  workoutCount: number;
  moodTrend: {
    points: MonthlyMoodPoint[];
    averageScore: number | null;
    entryCount: number;
    previousMonthAverage: number | null;
    deltaVsPrevious: number | null;
  };
  savingsProgress: {
    totalCurrentCents: number;
    totalTargetCents: number;
    overallPercent: number;
    contributionsThisMonthCents: number;
    contributionsCountThisMonth: number;
    goals: MonthlySavingsGoalSummary[];
  };
  budgetResults: {
    statuses: BudgetStatusSummary[];
    totalLimitCents: number;
    totalSpentCents: number;
    withinLimitCount: number;
    warningCount: number;
    exceededCount: number;
  };
}

export type HabitHeatmapCellStatus =
  | 'completed'
  | 'missed'
  | 'unscheduled'
  | 'future';

export interface HabitHeatmapCell {
  date: LocalDateString;
  scheduled: boolean;
  completed: boolean;
  isFuture: boolean;
  status: HabitHeatmapCellStatus;
}

export interface HabitHeatmapEntry {
  habit: Habit;
  weekdayLabels: string[];
  weeks: HabitHeatmapCell[][];
  currentStreak: number;
  longestStreak: number;
  completionsInWindow: number;
  scheduledInWindow: number;
  consistencyPercent: number;
}

export interface PillarFormulaDescription {
  id: PillarId;
  label: string;
  formula: string;
  components: string[];
  targetSummary: string;
}

export function scoreToFiveRating(score0To100: number): number {
  const clamped = Math.max(0, Math.min(100, score0To100));
  return Math.max(1, Math.min(5, Math.round(1 + (clamped / 100) * 4)));
}

export function getWeekRange(
  referenceDate: LocalDateString,
  weekStartDay: WeekStartDay = 'monday',
): { weekStart: LocalDateString; weekEnd: LocalDateString } {
  const weekStartsOn = weekStartDay === 'monday' ? 1 : 0;
  const startObj = startOfWeek(parseISO(referenceDate), { weekStartsOn });
  return {
    weekStart: format(startObj, 'yyyy-MM-dd'),
    weekEnd: format(addDays(startObj, 6), 'yyyy-MM-dd'),
  };
}

function scopeReportDataToRange(
  data: AllReportData,
  rangeStart: LocalDateString,
  rangeEnd: LocalDateString,
): AllReportData {
  const startMonth = rangeStart.slice(0, 7);
  const endMonth = rangeEnd.slice(0, 7);
  const startMonthPrefix = `${startMonth}-`;
  const endMonthPrefix = `${endMonth}-`;

  return {
    ...data,
    tasks: data.tasks.filter(
      (t) => t.dueDate !== null && t.dueDate >= rangeStart && t.dueDate <= rangeEnd,
    ),
    habitLogs: data.habitLogs.filter(
      (l) => l.completed && l.date >= rangeStart && l.date <= rangeEnd,
    ),
    workouts: data.workouts.filter((w) => w.date >= rangeStart && w.date <= rangeEnd),
    meals: data.meals.filter((m) => m.date >= rangeStart && m.date <= rangeEnd),
    waterLogs: data.waterLogs.filter((w) => w.date >= rangeStart && w.date <= rangeEnd),
    sleepLogs: data.sleepLogs.filter((s) => s.date >= rangeStart && s.date <= rangeEnd),
    moodLogs: data.moodLogs.filter((m) => m.date >= rangeStart && m.date <= rangeEnd),
    journalEntries: data.journalEntries.filter(
      (j) => j.date >= rangeStart && j.date <= rangeEnd,
    ),
    meditations: data.meditations.filter(
      (m) => m.date >= rangeStart && m.date <= rangeEnd,
    ),
    studySessions: data.studySessions.filter(
      (s) => s.date >= rangeStart && s.date <= rangeEnd,
    ),
    readingItems: data.readingItems.filter(
      (r) =>
        (r.finishedDate !== null &&
          r.finishedDate >= rangeStart &&
          r.finishedDate <= rangeEnd) ||
        r.readDates.some((d) => d >= rangeStart && d <= rangeEnd),
    ),
    budgets: data.budgets.filter(
      (b) => b.month === startMonth || b.month === endMonth,
    ),
    transactions: data.transactions.filter(
      (t) =>
        t.date <= rangeEnd &&
        (t.date.startsWith(startMonthPrefix) || t.date.startsWith(endMonthPrefix)),
    ),
  };
}

export function computeDailySnapshot(
  date: LocalDateString,
  data: AllReportData,
): DailyReportSnapshot {
  const pillars = computePillarScores({
    date,
    tasks: data.tasks,
    habits: data.habits,
    habitLogs: data.habitLogs,
    healthInputs: {
      workouts: data.workouts,
      meals: data.meals,
      waterLogs: data.waterLogs,
      sleepLogs: data.sleepLogs,
      targets: {
        dailyWaterTargetMl: data.settings.dailyWaterTargetMl,
        dailySleepTargetHours: data.settings.dailySleepTargetHours,
      },
    },
    mindInputs: {
      moodLogs: data.moodLogs,
      journalEntries: data.journalEntries,
      meditations: data.meditations,
      dailyMeditationTargetMinutes: data.settings.dailyMeditationTargetMinutes,
    },
    learnInputs: {
      studySessions: data.studySessions,
      readingItems: data.readingItems,
      dailyStudyTargetMinutes: data.settings.dailyStudyTargetMinutes,
    },
    moneyInputs: {
      transactions: data.transactions,
      budgets: data.budgets,
    },
  });

  const pillarScores: Record<PillarId, number> = {
    health: pillars.find((p) => p.id === 'health')?.score ?? 0,
    mind: pillars.find((p) => p.id === 'mind')?.score ?? 0,
    learn: pillars.find((p) => p.id === 'learn')?.score ?? 0,
    money: pillars.find((p) => p.id === 'money')?.score ?? 0,
    discipline: pillars.find((p) => p.id === 'discipline')?.score ?? 0,
  };

  return {
    date,
    label: format(parseISO(date), 'MMM d'),
    overallScore: computeOverallScore(pillars),
    pillarScores,
  };
}

export function computeHabitConsistencyForRange(
  habits: Habit[],
  habitLogs: HabitLog[],
  startDate: LocalDateString,
  endDate: LocalDateString,
): HabitConsistencySummary {
  if (habits.length === 0 || endDate < startDate) {
    return { percent: 0, completedCount: 0, scheduledCount: 0 };
  }

  const dates: LocalDateString[] = [];
  let cursor = parseISO(startDate);
  const endObj = parseISO(endDate);
  while (cursor <= endObj) {
    dates.push(format(cursor, 'yyyy-MM-dd'));
    cursor = addDays(cursor, 1);
  }

  const completedPairs = new Set<string>();
  for (const log of habitLogs) {
    if (log.completed && log.date >= startDate && log.date <= endDate) {
      completedPairs.add(`${log.habitId}:${log.date}`);
    }
  }

  let scheduledCount = 0;
  let completedCount = 0;

  for (const habit of habits) {
    if (habit.frequencyType === 'weekly_target') {
      const scheduled = Math.max(
        1,
        Math.round(habit.weeklyTarget * (dates.length / 7)),
      );
      const doneInRange = dates.filter((d) =>
        completedPairs.has(`${habit.id}:${d}`),
      ).length;
      scheduledCount += scheduled;
      completedCount += Math.min(scheduled, doneInRange);
      continue;
    }

    for (const date of dates) {
      if (isHabitScheduledOnDate(habit, date)) {
        scheduledCount += 1;
        if (completedPairs.has(`${habit.id}:${date}`)) {
          completedCount += 1;
        }
      }
    }
  }

  return {
    percent:
      scheduledCount > 0 ? Math.round((completedCount / scheduledCount) * 100) : 0,
    completedCount,
    scheduledCount,
  };
}

function summarizeSnapshots(
  snapshots: DailyReportSnapshot[],
  evaluatedDates: Set<LocalDateString>,
): {
  pillarAverages: Record<PillarId, number>;
  overallAverage: number;
  bestDay: DayScoreHighlight | null;
  worstDay: DayScoreHighlight | null;
} {
  const evaluated = snapshots.filter((s) => evaluatedDates.has(s.date));
  const pool = evaluated.length > 0 ? evaluated : snapshots;

  if (pool.length === 0) {
    return {
      pillarAverages: { health: 0, mind: 0, learn: 0, money: 0, discipline: 0 },
      overallAverage: 0,
      bestDay: null,
      worstDay: null,
    };
  }

  const sums: Record<PillarId, number> = {
    health: 0,
    mind: 0,
    learn: 0,
    money: 0,
    discipline: 0,
  };
  let overallSum = 0;

  let best = pool[0];
  let worst = pool[0];

  for (const snap of pool) {
    sums.health += snap.pillarScores.health;
    sums.mind += snap.pillarScores.mind;
    sums.learn += snap.pillarScores.learn;
    sums.money += snap.pillarScores.money;
    sums.discipline += snap.pillarScores.discipline;
    overallSum += snap.overallScore;

    if (snap.overallScore > best.overallScore) {
      best = snap;
    }
    if (snap.overallScore < worst.overallScore) {
      worst = snap;
    }
  }

  const count = pool.length;
  return {
    pillarAverages: {
      health: Math.round(sums.health / count),
      mind: Math.round(sums.mind / count),
      learn: Math.round(sums.learn / count),
      money: Math.round(sums.money / count),
      discipline: Math.round(sums.discipline / count),
    },
    overallAverage: Math.round(overallSum / count),
    bestDay: { date: best.date, overallScore: best.overallScore },
    worstDay: { date: worst.date, overallScore: worst.overallScore },
  };
}

export function computeWeeklyReport(
  weekStartDate: LocalDateString,
  data: AllReportData,
  referenceToday?: LocalDateString,
): WeeklyReportSummary {
  const startObj = parseISO(weekStartDate);
  const weekDates: LocalDateString[] = [];
  for (let i = 0; i < 7; i += 1) {
    weekDates.push(format(addDays(startObj, i), 'yyyy-MM-dd'));
  }
  const weekStart = weekDates[0];
  const weekEnd = weekDates[6];

  const evaluatedList =
    referenceToday && referenceToday >= weekStart && referenceToday <= weekEnd
      ? weekDates.filter((d) => d <= referenceToday)
      : weekDates;
  const evaluatedSet = new Set(evaluatedList);

  const scopedData = scopeReportDataToRange(data, weekStart, weekEnd);
  const days = weekDates.map((d) => computeDailySnapshot(d, scopedData));
  const { pillarAverages, overallAverage, bestDay, worstDay } = summarizeSnapshots(
    days,
    evaluatedSet,
  );

  const habitConsistency = computeHabitConsistencyForRange(
    data.habits,
    data.habitLogs,
    evaluatedList[0] ?? weekStart,
    evaluatedList[evaluatedList.length - 1] ?? weekEnd,
  );

  const studyMinutes = data.studySessions
    .filter((s) => s.date >= weekStart && s.date <= weekEnd)
    .reduce((sum, s) => sum + s.durationMinutes, 0);

  let spendingTotalCents = 0;
  let incomeTotalCents = 0;
  for (const tx of data.transactions) {
    if (tx.date >= weekStart && tx.date <= weekEnd) {
      if (tx.type === 'expense') spendingTotalCents += tx.amountCents;
      else incomeTotalCents += tx.amountCents;
    }
  }

  const workoutCount = data.workouts.filter(
    (w) => w.date >= weekStart && w.date <= weekEnd,
  ).length;

  const meditationMinutes = data.meditations
    .filter((m) => m.date >= weekStart && m.date <= weekEnd)
    .reduce((sum, m) => sum + m.durationMinutes, 0);

  const weekTasks = data.tasks.filter(
    (t) => t.dueDate !== null && t.dueDate >= weekStart && t.dueDate <= weekEnd,
  );
  const tasksTotalCount = weekTasks.length;
  const tasksDoneCount = weekTasks.filter((t) => t.status === 'done').length;

  const weekMoods = data.moodLogs.filter(
    (m) => m.date >= weekStart && m.date <= weekEnd,
  );
  const moodAverage =
    weekMoods.length > 0
      ? Number(
          (
            weekMoods.reduce((sum, m) => sum + m.score, 0) / weekMoods.length
          ).toFixed(1),
        )
      : null;

  const suggestedRatings: PillarRatings = {
    health: scoreToFiveRating(pillarAverages.health),
    mind: scoreToFiveRating(pillarAverages.mind),
    learn: scoreToFiveRating(pillarAverages.learn),
    money: scoreToFiveRating(pillarAverages.money),
    discipline: scoreToFiveRating(pillarAverages.discipline),
  };

  return {
    weekStart,
    weekEnd,
    days,
    pillarAverages,
    overallAverage,
    bestDay,
    worstDay,
    habitConsistency,
    studyMinutes,
    studyHours: Number((studyMinutes / 60).toFixed(1)),
    spendingTotalCents,
    incomeTotalCents,
    workoutCount,
    meditationMinutes,
    tasksDoneCount,
    tasksTotalCount,
    moodAverage,
    suggestedRatings,
  };
}

export function buildWeeklyReviewPrefill(
  report: WeeklyReportSummary,
  currency: CurrencyCode,
): {
  weekStartDate: LocalDateString;
  wins: string;
  lessons: string;
  changes: string;
  ratings: PillarRatings;
} {
  const winsParts = [
    `Overall average: ${report.overallAverage}/100 (${report.weekStart} to ${report.weekEnd}).`,
    `Tasks completed: ${report.tasksDoneCount}/${report.tasksTotalCount}; Habit consistency: ${report.habitConsistency.percent}% (${report.habitConsistency.completedCount}/${report.habitConsistency.scheduledCount}).`,
    `Workouts: ${report.workoutCount}, Study: ${report.studyHours} hrs (${report.studyMinutes} min), Meditation: ${report.meditationMinutes} min.`,
  ];
  if (report.bestDay) {
    winsParts.push(
      `Best day: ${report.bestDay.date} (${report.bestDay.overallScore}/100).`,
    );
  }

  const lessonsParts = [
    `Weekly spending: ${formatCurrencyCents(report.spendingTotalCents, currency)}.`,
  ];
  if (report.moodAverage !== null) {
    lessonsParts.push(`Average mood: ${report.moodAverage}/5.`);
  }
  if (report.worstDay) {
    lessonsParts.push(
      `Lowest-scoring day: ${report.worstDay.date} (${report.worstDay.overallScore}/100).`,
    );
  }

  const pillarEntries: Array<[string, number]> = [
    ['Physical Health', report.pillarAverages.health],
    ['Mental Health', report.pillarAverages.mind],
    ['Knowledge & Learning', report.pillarAverages.learn],
    ['Financial Management', report.pillarAverages.money],
    ['Discipline & Consistency', report.pillarAverages.discipline],
  ];
  pillarEntries.sort((a, b) => a[1] - b[1]);
  const lowestPillar = pillarEntries[0];

  return {
    weekStartDate: report.weekStart,
    wins: winsParts.join('\n'),
    lessons: lessonsParts.join('\n'),
    changes: `Focus next week on raising ${lowestPillar[0]} (currently ${lowestPillar[1]}/100).`,
    ratings: report.suggestedRatings,
  };
}

export function computeMonthlyReport(
  month: string,
  data: AllReportData,
  referenceToday?: LocalDateString,
): MonthlyReportSummary {
  const monthStartObj = parseISO(`${month}-01`);
  const daysCount = getDaysInMonth(monthStartObj);
  const monthDates: LocalDateString[] = [];
  for (let day = 1; day <= daysCount; day += 1) {
    monthDates.push(format(addDays(monthStartObj, day - 1), 'yyyy-MM-dd'));
  }

  const monthStart = monthDates[0];
  const monthEnd = monthDates[monthDates.length - 1];
  const previousMonth = format(subMonths(monthStartObj, 1), 'yyyy-MM');

  const evaluatedList =
    referenceToday && referenceToday.startsWith(`${month}-`)
      ? monthDates.filter((d) => d <= referenceToday)
      : monthDates;
  const evaluatedSet = new Set(evaluatedList);

  const scopedData = scopeReportDataToRange(data, monthStart, monthEnd);
  const days = monthDates.map((d) => computeDailySnapshot(d, scopedData));
  const { pillarAverages, overallAverage, bestDay, worstDay } = summarizeSnapshots(
    days,
    evaluatedSet,
  );

  const habitConsistency = computeHabitConsistencyForRange(
    data.habits,
    data.habitLogs,
    evaluatedList[0] ?? monthStart,
    evaluatedList[evaluatedList.length - 1] ?? monthEnd,
  );

  const studyMinutes = data.studySessions
    .filter((s) => s.date.startsWith(`${month}-`))
    .reduce((sum, s) => sum + s.durationMinutes, 0);

  let spendingTotalCents = 0;
  let incomeTotalCents = 0;
  for (const tx of data.transactions) {
    if (tx.date.startsWith(`${month}-`)) {
      if (tx.type === 'expense') spendingTotalCents += tx.amountCents;
      else incomeTotalCents += tx.amountCents;
    }
  }
  const netCents = incomeTotalCents - spendingTotalCents;
  const savingsRatePercent =
    incomeTotalCents > 0
      ? Math.round(((incomeTotalCents - spendingTotalCents) / incomeTotalCents) * 100)
      : 0;

  const workoutCount = data.workouts.filter((w) =>
    w.date.startsWith(`${month}-`),
  ).length;

  // Mood trend across month + comparison vs previous month
  const moodByDate = new Map<LocalDateString, number>();
  let monthMoodSum = 0;
  let monthMoodCount = 0;
  let prevMoodSum = 0;
  let prevMoodCount = 0;

  for (const log of data.moodLogs) {
    if (log.date.startsWith(`${month}-`)) {
      moodByDate.set(log.date, log.score);
      monthMoodSum += log.score;
      monthMoodCount += 1;
    } else if (log.date.startsWith(`${previousMonth}-`)) {
      prevMoodSum += log.score;
      prevMoodCount += 1;
    }
  }

  const moodPoints: MonthlyMoodPoint[] = monthDates.map((d) => ({
    date: d,
    label: format(parseISO(d), 'd'),
    score: moodByDate.get(d) ?? null,
  }));

  const averageScore =
    monthMoodCount > 0 ? Number((monthMoodSum / monthMoodCount).toFixed(1)) : null;
  const previousMonthAverage =
    prevMoodCount > 0 ? Number((prevMoodSum / prevMoodCount).toFixed(1)) : null;
  const deltaVsPrevious =
    averageScore !== null && previousMonthAverage !== null
      ? Number((averageScore - previousMonthAverage).toFixed(1))
      : null;

  // Savings progress
  let totalCurrentCents = 0;
  let totalTargetCents = 0;
  let contributionsThisMonthCents = 0;
  let contributionsCountThisMonth = 0;

  const goals: MonthlySavingsGoalSummary[] = data.savingsGoals.map((goal) => {
    totalCurrentCents += goal.currentCents;
    totalTargetCents += goal.targetCents;

    let goalMonthCents = 0;
    for (const c of goal.contributions) {
      if (c.date.startsWith(`${month}-`)) {
        goalMonthCents += c.amountCents;
        contributionsThisMonthCents += c.amountCents;
        contributionsCountThisMonth += 1;
      }
    }

    return {
      id: goal.id,
      title: goal.title,
      currentCents: goal.currentCents,
      targetCents: goal.targetCents,
      percent: Math.min(
        100,
        Math.round((goal.currentCents / Math.max(1, goal.targetCents)) * 100),
      ),
      deadline: goal.deadline,
      contributedThisMonthCents: goalMonthCents,
    };
  });

  const overallSavingsPercent =
    totalTargetCents > 0
      ? Math.min(100, Math.round((totalCurrentCents / totalTargetCents) * 100))
      : 0;

  // Budget results
  const statuses = computeBudgetStatuses(month, data.budgets, data.transactions);
  const totalLimitCents = statuses.reduce((s, b) => s + b.budget.limitCents, 0);
  const totalSpentCents = statuses.reduce((s, b) => s + b.spentCents, 0);
  const withinLimitCount = statuses.filter((b) => b.level === 'ok').length;
  const warningCount = statuses.filter((b) => b.level === 'warning').length;
  const exceededCount = statuses.filter((b) => b.level === 'exceeded').length;

  return {
    month,
    previousMonth,
    days,
    pillarAverages,
    overallAverage,
    bestDay,
    worstDay,
    habitConsistency,
    studyMinutes,
    studyHours: Number((studyMinutes / 60).toFixed(1)),
    spendingTotalCents,
    incomeTotalCents,
    netCents,
    savingsRatePercent,
    workoutCount,
    moodTrend: {
      points: moodPoints,
      averageScore,
      entryCount: monthMoodCount,
      previousMonthAverage,
      deltaVsPrevious,
    },
    savingsProgress: {
      totalCurrentCents,
      totalTargetCents,
      overallPercent: overallSavingsPercent,
      contributionsThisMonthCents,
      contributionsCountThisMonth,
      goals,
    },
    budgetResults: {
      statuses,
      totalLimitCents,
      totalSpentCents,
      withinLimitCount,
      warningCount,
      exceededCount,
    },
  };
}

export function computeHabitHeatmaps(
  habits: Habit[],
  habitLogs: HabitLog[],
  referenceDate: LocalDateString,
  weekStartDay: WeekStartDay = 'monday',
  weekCount = 12,
): HabitHeatmapEntry[] {
  const weekStartsOn = weekStartDay === 'monday' ? 1 : 0;
  const weekdayLabels =
    weekStartDay === 'monday'
      ? ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']
      : ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

  const refObj = parseISO(referenceDate);
  const currentWeekStart = startOfWeek(refObj, { weekStartsOn });
  const firstWeekStart = subDays(
    currentWeekStart,
    (Math.max(1, weekCount) - 1) * 7,
  );

  const logsByHabit = new Map<string, LocalDateString[]>();
  for (const log of habitLogs) {
    if (!log.completed) continue;
    const arr = logsByHabit.get(log.habitId) ?? [];
    arr.push(log.date);
    logsByHabit.set(log.habitId, arr);
  }

  return habits.map((habit) => {
    const completedDates = logsByHabit.get(habit.id) ?? [];
    const completedSet = new Set(completedDates);
    const streaks = computeHabitStreaks(
      habit,
      completedDates,
      referenceDate,
      weekStartDay,
    );

    const weeks: HabitHeatmapCell[][] = [];
    let completionsInWindow = 0;
    let scheduledInWindow = 0;

    for (let w = 0; w < weekCount; w += 1) {
      const row: HabitHeatmapCell[] = [];
      for (let d = 0; d < 7; d += 1) {
        const dayObj = addDays(firstWeekStart, w * 7 + d);
        const dateStr = format(dayObj, 'yyyy-MM-dd');
        const isFuture = dateStr > referenceDate;
        const scheduled = isHabitScheduledOnDate(habit, dateStr);
        const completed = completedSet.has(dateStr);

        let status: HabitHeatmapCellStatus;
        if (isFuture) {
          status = 'future';
        } else if (completed) {
          status = 'completed';
        } else if (scheduled) {
          status = 'missed';
        } else {
          status = 'unscheduled';
        }

        if (!isFuture) {
          if (habit.frequencyType !== 'weekly_target' && scheduled) {
            scheduledInWindow += 1;
          }
          if (completed) {
            completionsInWindow += 1;
          }
        }

        row.push({
          date: dateStr,
          scheduled,
          completed,
          isFuture,
          status,
        });
      }
      weeks.push(row);
    }

    if (habit.frequencyType === 'weekly_target') {
      scheduledInWindow = habit.weeklyTarget * weekCount;
    }

    const consistencyPercent =
      scheduledInWindow > 0
        ? Math.min(100, Math.round((completionsInWindow / scheduledInWindow) * 100))
        : 0;

    return {
      habit,
      weekdayLabels,
      weeks,
      currentStreak: streaks.current,
      longestStreak: streaks.longest,
      completionsInWindow,
      scheduledInWindow,
      consistencyPercent,
    };
  });
}

export function getPillarFormulas(
  settings: ReportSettingsInputs,
): PillarFormulaDescription[] {
  return [
    {
      id: 'health',
      label: 'Physical Health',
      formula: '25 pts × number of daily health checks completed (0–100)',
      components: [
        'At least 1 workout logged (+25)',
        `Water intake ≥ ${settings.dailyWaterTargetMl.toLocaleString()} ml (+25)`,
        `Sleep duration ≥ ${settings.dailySleepTargetHours} hrs (+25)`,
        'At least 1 meal logged (+25)',
      ],
      targetSummary: `Targets: ${settings.dailyWaterTargetMl.toLocaleString()} ml water, ${settings.dailySleepTargetHours} hrs sleep, ${settings.dailyCalorieTarget.toLocaleString()} kcal nutrition guide`,
    },
    {
      id: 'mind',
      label: 'Mental Health',
      formula: 'round((check-ins completed / 3) × 100) (0–100)',
      components: [
        'Daily mood rating logged (+33)',
        'Journal entry written (+33)',
        `Meditation ≥ ${settings.dailyMeditationTargetMinutes} min (+33)`,
      ],
      targetSummary: `Target: ${settings.dailyMeditationTargetMinutes} min daily meditation`,
    },
    {
      id: 'learn',
      label: 'Knowledge & Learning',
      formula: '50 pts × number of daily learning checks completed (0–100)',
      components: [
        `Study time ≥ ${settings.dailyStudyTargetMinutes} min (+50)`,
        'Reading logged or book finished today (+50)',
      ],
      targetSummary: `Target: ${settings.dailyStudyTargetMinutes} min daily study`,
    },
    {
      id: 'money',
      label: 'Financial Management',
      formula: '50 pts × number of daily finance checks completed (0–100)',
      components: [
        'At least 1 expense logged on that day (+50)',
        'Month-to-date spending in budgeted categories ≤ pro-rated monthly budget pace (+50)',
      ],
      targetSummary: `Currency: ${settings.defaultCurrency} · Monthly category budgets set in Finance`,
    },
    {
      id: 'discipline',
      label: 'Discipline & Consistency',
      formula: 'round(((tasks completed ratio + habits completed ratio) / 2) × 100)',
      components: [
        'Tasks completed / tasks due that day (50% weight)',
        'Scheduled habits completed / habits scheduled that day (50% weight)',
      ],
      targetSummary: 'Driven by your scheduled daily tasks and habits',
    },
  ];
}
