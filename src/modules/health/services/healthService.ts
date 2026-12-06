import { STORAGE_KEYS, storageClient } from '../../../storage';
import type { LocalDateString } from '../../../types/common';
import { getIsoTimestamp } from '../../../utils/date';
import { generateId } from '../../../utils/id';
import {
  bodyMetricsArraySchema,
  mealsArraySchema,
  sleepLogsArraySchema,
  waterLogsArraySchema,
  workoutsArraySchema,
} from '../schemas';
import type {
  BodyMetric,
  MealEntry,
  MealType,
  SleepLog,
  WaterLog,
  Workout,
  WorkoutType,
} from '../types';
import { computeSleepDurationMinutes } from './healthScore';

export interface CreateWorkoutInput {
  date: LocalDateString;
  type: WorkoutType;
  durationMinutes: number;
  exercises: Array<{
    name: string;
    sets: number;
    reps: number;
    weightKg: number;
  }>;
  notes: string;
}

export interface CreateMealInput {
  date: LocalDateString;
  name: string;
  mealType: MealType;
  calories: number;
  proteinG: number | null;
  carbsG: number | null;
  fatG: number | null;
}

export interface CreateSleepInput {
  date: LocalDateString;
  bedtime: string;
  wakeTime: string;
  quality: number;
}

export interface CreateBodyMetricInput {
  date: LocalDateString;
  weightKg: number;
  waistCm: number | null;
  chestCm: number | null;
  armsCm: number | null;
  notes: string;
}

export const healthService = {
  // --- Workouts ---
  getWorkouts(): Workout[] {
    return storageClient
      .get(STORAGE_KEYS.WORKOUTS, workoutsArraySchema, [])
      .sort((a, b) => b.date.localeCompare(a.date) || b.createdAt.localeCompare(a.createdAt));
  },

  addWorkout(input: CreateWorkoutInput): Workout[] {
    const now = getIsoTimestamp();
    const workout: Workout = {
      id: generateId(),
      date: input.date,
      type: input.type,
      durationMinutes: input.durationMinutes,
      exercises: input.exercises.map((ex) => ({
        id: generateId(),
        name: ex.name.trim(),
        sets: ex.sets,
        reps: ex.reps,
        weightKg: ex.weightKg,
      })),
      notes: input.notes.trim(),
      createdAt: now,
      updatedAt: now,
    };

    return storageClient
      .update(STORAGE_KEYS.WORKOUTS, workoutsArraySchema, [], (prev) => [
        workout,
        ...prev,
      ])
      .sort((a, b) => b.date.localeCompare(a.date) || b.createdAt.localeCompare(a.createdAt));
  },

  deleteWorkout(workoutId: string): Workout[] {
    return storageClient
      .update(STORAGE_KEYS.WORKOUTS, workoutsArraySchema, [], (prev) =>
        prev.filter((w) => w.id !== workoutId),
      )
      .sort((a, b) => b.date.localeCompare(a.date) || b.createdAt.localeCompare(a.createdAt));
  },

  // --- Meals ---
  getMeals(): MealEntry[] {
    return storageClient
      .get(STORAGE_KEYS.MEALS, mealsArraySchema, [])
      .sort((a, b) => b.date.localeCompare(a.date) || b.createdAt.localeCompare(a.createdAt));
  },

  addMeal(input: CreateMealInput): MealEntry[] {
    const now = getIsoTimestamp();
    const meal: MealEntry = {
      id: generateId(),
      date: input.date,
      name: input.name.trim(),
      mealType: input.mealType,
      calories: Math.round(input.calories),
      proteinG: input.proteinG,
      carbsG: input.carbsG,
      fatG: input.fatG,
      createdAt: now,
      updatedAt: now,
    };

    return storageClient
      .update(STORAGE_KEYS.MEALS, mealsArraySchema, [], (prev) => [meal, ...prev])
      .sort((a, b) => b.date.localeCompare(a.date) || b.createdAt.localeCompare(a.createdAt));
  },

  deleteMeal(mealId: string): MealEntry[] {
    return storageClient
      .update(STORAGE_KEYS.MEALS, mealsArraySchema, [], (prev) =>
        prev.filter((m) => m.id !== mealId),
      )
      .sort((a, b) => b.date.localeCompare(a.date) || b.createdAt.localeCompare(a.createdAt));
  },

  // --- Water ---
  getWaterLogs(): WaterLog[] {
    return storageClient
      .get(STORAGE_KEYS.WATER_LOGS, waterLogsArraySchema, [])
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  },

  addWaterLog(date: LocalDateString, amountMl: number): WaterLog[] {
    const now = getIsoTimestamp();
    const entry: WaterLog = {
      id: generateId(),
      date,
      amountMl: Math.round(amountMl),
      createdAt: now,
      updatedAt: now,
    };

    return storageClient
      .update(STORAGE_KEYS.WATER_LOGS, waterLogsArraySchema, [], (prev) => [
        entry,
        ...prev,
      ])
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  },

  deleteWaterLog(logId: string): WaterLog[] {
    return storageClient
      .update(STORAGE_KEYS.WATER_LOGS, waterLogsArraySchema, [], (prev) =>
        prev.filter((w) => w.id !== logId),
      )
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  },

  // --- Sleep ---
  getSleepLogs(): SleepLog[] {
    return storageClient
      .get(STORAGE_KEYS.SLEEP_LOGS, sleepLogsArraySchema, [])
      .sort((a, b) => b.date.localeCompare(a.date) || b.createdAt.localeCompare(a.createdAt));
  },

  addSleepLog(input: CreateSleepInput): SleepLog[] {
    const now = getIsoTimestamp();
    const durationMinutes = computeSleepDurationMinutes(
      input.bedtime,
      input.wakeTime,
    );
    const entry: SleepLog = {
      id: generateId(),
      date: input.date,
      bedtime: input.bedtime,
      wakeTime: input.wakeTime,
      durationMinutes,
      quality: input.quality,
      createdAt: now,
      updatedAt: now,
    };

    return storageClient
      .update(STORAGE_KEYS.SLEEP_LOGS, sleepLogsArraySchema, [], (prev) => [
        entry,
        ...prev,
      ])
      .sort((a, b) => b.date.localeCompare(a.date) || b.createdAt.localeCompare(a.createdAt));
  },

  deleteSleepLog(logId: string): SleepLog[] {
    return storageClient
      .update(STORAGE_KEYS.SLEEP_LOGS, sleepLogsArraySchema, [], (prev) =>
        prev.filter((s) => s.id !== logId),
      )
      .sort((a, b) => b.date.localeCompare(a.date) || b.createdAt.localeCompare(a.createdAt));
  },

  // --- Body Metrics ---
  getBodyMetrics(): BodyMetric[] {
    return storageClient
      .get(STORAGE_KEYS.BODY_METRICS, bodyMetricsArraySchema, [])
      .sort((a, b) => b.date.localeCompare(a.date) || b.createdAt.localeCompare(a.createdAt));
  },

  addBodyMetric(input: CreateBodyMetricInput): BodyMetric[] {
    const now = getIsoTimestamp();
    const entry: BodyMetric = {
      id: generateId(),
      date: input.date,
      weightKg: input.weightKg,
      waistCm: input.waistCm,
      chestCm: input.chestCm,
      armsCm: input.armsCm,
      notes: input.notes.trim(),
      createdAt: now,
      updatedAt: now,
    };

    return storageClient
      .update(STORAGE_KEYS.BODY_METRICS, bodyMetricsArraySchema, [], (prev) => [
        entry,
        ...prev,
      ])
      .sort((a, b) => b.date.localeCompare(a.date) || b.createdAt.localeCompare(a.createdAt));
  },

  deleteBodyMetric(metricId: string): BodyMetric[] {
    return storageClient
      .update(STORAGE_KEYS.BODY_METRICS, bodyMetricsArraySchema, [], (prev) =>
        prev.filter((m) => m.id !== metricId),
      )
      .sort((a, b) => b.date.localeCompare(a.date) || b.createdAt.localeCompare(a.createdAt));
  },
};
