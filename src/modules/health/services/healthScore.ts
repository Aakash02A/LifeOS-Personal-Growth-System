import type { LocalDateString } from '../../../types/common';
import type {
  ExercisePersonalBest,
  HealthScoreBreakdown,
  MealEntry,
  SleepLog,
  WaterLog,
  Workout,
} from '../types';

export interface HealthScoreTargets {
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
