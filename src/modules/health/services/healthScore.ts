import { format, parseISO, subDays } from 'date-fns';
import type { LocalDateString } from '../../../types/common';
import type {
  BodyMetric,
  ExercisePersonalBest,
  HealthScoreBreakdown,
  MealEntry,
  SleepLog,
  WaterLog,
  Workout,
  WorkoutType,
} from '../types';

interface HealthScoreTargets {
  dailyWaterTargetMl: number;
  dailySleepTargetHours: number;
}

export interface HealthScoreInputs {
  workouts: Workout[];
  meals: MealEntry[];
  waterLogs: WaterLog[];
  sleepLogs: SleepLog[];
  targets: HealthScoreTargets;
}

/**
 * Computes the Physical Health score (0-100) for a given local date from:
 * 1) workout done (25 pts)
 * 2) water target met (25 pts)
 * 3) sleep target met (25 pts)
 * 4) meals logged (25 pts)
 */
export function computePhysicalHealthScore(
  date: LocalDateString,
  inputs: HealthScoreInputs,
): HealthScoreBreakdown {
  const workoutDone = inputs.workouts.some((w) => w.date === date);

  const waterTotalMl = inputs.waterLogs
    .filter((w) => w.date === date)
    .reduce((sum, w) => sum + w.amountMl, 0);
  const waterTargetMet = waterTotalMl >= Math.max(1, inputs.targets.dailyWaterTargetMl);

  const sleepTotalMinutes = inputs.sleepLogs
    .filter((s) => s.date === date)
    .reduce((sum, s) => sum + s.durationMinutes, 0);
  const sleepTargetMet =
    sleepTotalMinutes >= Math.max(1, inputs.targets.dailySleepTargetHours * 60);

  const mealsLogged = inputs.meals.some((m) => m.date === date);

  const metCount =
    Number(workoutDone) +
    Number(waterTargetMet) +
    Number(sleepTargetMet) +
    Number(mealsLogged);

  return {
    score: metCount * 25,
    workoutDone,
    waterTargetMet,
    sleepTargetMet,
    mealsLogged,
    metCount,
  };
}

/**
 * Computes sleep duration in minutes from HH:mm bedtime and wakeTime strings.
 * Handles overnight sleep crossing midnight automatically.
 */
export function computeSleepDurationMinutes(
  bedtime: string,
  wakeTime: string,
): number {
  const [bedH, bedM] = bedtime.split(':').map(Number);
  const [wakeH, wakeM] = wakeTime.split(':').map(Number);
  if (
    !Number.isFinite(bedH) ||
    !Number.isFinite(bedM) ||
    !Number.isFinite(wakeH) ||
    !Number.isFinite(wakeM)
  ) {
    return 0;
  }

  const bedTotal = bedH * 60 + bedM;
  const wakeTotal = wakeH * 60 + wakeM;
  const diff = wakeTotal - bedTotal;
  return diff > 0 ? diff : diff + 1440;
}

export function formatDurationMinutes(minutes: number): string {
  const safe = Math.max(0, Math.round(minutes));
  const hrs = Math.floor(safe / 60);
  const mins = safe % 60;
  return `${hrs}h ${mins.toString().padStart(2, '0')}m`;
}

export function computePersonalBests(
  workouts: Workout[],
): ExercisePersonalBest[] {
  const map = new Map<string, ExercisePersonalBest>();

  for (const workout of workouts) {
    for (const ex of workout.exercises) {
      const key = ex.name.trim().toLowerCase();
      if (!key) continue;

      const volume = ex.sets * ex.reps * ex.weightKg;
      const existing = map.get(key);

      if (!existing) {
        map.set(key, {
          exerciseName: ex.name.trim(),
          maxWeightKg: ex.weightKg,
          bestReps: ex.reps,
          bestVolumeKg: volume,
          achievedDate: workout.date,
        });
        continue;
      }

      const isNewMaxWeight = ex.weightKg > existing.maxWeightKg;
      const isSameWeightMoreReps =
        ex.weightKg === existing.maxWeightKg && ex.reps > existing.bestReps;

      map.set(key, {
        exerciseName: existing.exerciseName,
        maxWeightKg: Math.max(existing.maxWeightKg, ex.weightKg),
        bestReps:
          isNewMaxWeight || isSameWeightMoreReps ? ex.reps : existing.bestReps,
        bestVolumeKg: Math.max(existing.bestVolumeKg, volume),
        achievedDate:
          isNewMaxWeight || isSameWeightMoreReps
            ? workout.date
            : existing.achievedDate,
      });
    }
  }

  return Array.from(map.values()).sort((a, b) =>
    a.exerciseName.localeCompare(b.exerciseName),
  );
}

interface SleepChartPoint {
  date: LocalDateString;
  label: string;
  hours: number;
}

export function buildSevenDaySleepSeries(
  sleepLogs: SleepLog[],
  today: LocalDateString,
): SleepChartPoint[] {
  const refObj = parseISO(today);
  const byDate = new Map<string, number>();
  for (const log of sleepLogs) {
    byDate.set(log.date, (byDate.get(log.date) ?? 0) + log.durationMinutes);
  }

  const points: SleepChartPoint[] = [];
  for (let offset = 6; offset >= 0; offset -= 1) {
    const d = subDays(refObj, offset);
    const dateStr = format(d, 'yyyy-MM-dd');
    const mins = byDate.get(dateStr) ?? 0;
    points.push({
      date: dateStr,
      label: format(d, 'EEE'),
      hours: Number((mins / 60).toFixed(1)),
    });
  }
  return points;
}

interface DailyNutritionSummary {
  dayMeals: MealEntry[];
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  progressPct: number;
  diff: number;
}

export function computeDailyNutritionSummary(
  meals: MealEntry[],
  date: LocalDateString,
  calorieTarget: number,
): DailyNutritionSummary {
  const dayMeals = meals.filter((m) => m.date === date);
  const totals = dayMeals.reduce(
    (acc, meal) => ({
      calories: acc.calories + meal.calories,
      protein: acc.protein + (meal.proteinG ?? 0),
      carbs: acc.carbs + (meal.carbsG ?? 0),
      fat: acc.fat + (meal.fatG ?? 0),
    }),
    { calories: 0, protein: 0, carbs: 0, fat: 0 },
  );

  const safeTarget = Math.max(1, calorieTarget);
  return {
    dayMeals,
    calories: totals.calories,
    protein: totals.protein,
    carbs: totals.carbs,
    fat: totals.fat,
    progressPct: Math.min(100, Math.round((totals.calories / safeTarget) * 100)),
    diff: calorieTarget - totals.calories,
  };
}

interface DailyHydrationSummary {
  dayLogs: WaterLog[];
  totalMl: number;
  ratio: number;
  percent: number;
  remainingMl: number;
}

export function computeDailyHydrationSummary(
  waterLogs: WaterLog[],
  date: LocalDateString,
  waterTargetMl: number,
): DailyHydrationSummary {
  const dayLogs = waterLogs.filter((w) => w.date === date);
  const totalMl = dayLogs.reduce((sum, w) => sum + w.amountMl, 0);
  const ratio = Math.min(1, totalMl / Math.max(1, waterTargetMl));
  return {
    dayLogs,
    totalMl,
    ratio,
    percent: Math.round(ratio * 100),
    remainingMl: Math.max(0, waterTargetMl - totalMl),
  };
}

interface WeightTrendSummary {
  chronological: BodyMetric[];
  latestWeight: number | null;
  weightDelta: number | null;
}

export function computeWeightTrendSummary(
  bodyMetrics: BodyMetric[],
): WeightTrendSummary {
  const chronological = [...bodyMetrics].sort(
    (a, b) => a.date.localeCompare(b.date) || a.createdAt.localeCompare(b.createdAt),
  );
  const latestWeight =
    chronological.length > 0
      ? chronological[chronological.length - 1].weightKg
      : null;
  const weightDelta =
    chronological.length >= 2
      ? Number(
          (
            chronological[chronological.length - 1].weightKg -
            chronological[0].weightKg
          ).toFixed(1),
        )
      : null;

  return {
    chronological,
    latestWeight,
    weightDelta,
  };
}

export function filterWorkouts(
  workouts: Workout[],
  searchQuery: string,
  typeFilter: 'all' | WorkoutType,
  typeLabels?: Record<WorkoutType, string>,
): Workout[] {
  const q = searchQuery.trim().toLowerCase();
  return workouts.filter((w) => {
    if (typeFilter !== 'all' && w.type !== typeFilter) return false;
    if (!q) return true;
    const inNotes = w.notes.toLowerCase().includes(q);
    const typeText = typeLabels ? typeLabels[w.type] : w.type;
    const inType = typeText.toLowerCase().includes(q);
    const inExercises = w.exercises.some((ex) =>
      ex.name.toLowerCase().includes(q),
    );
    return inNotes || inType || inExercises;
  });
}
