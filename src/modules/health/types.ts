import type { BaseRecord, LocalDateString } from '../../types/common';

export type WorkoutType = 'strength' | 'cardio' | 'mobility' | 'sport' | 'other';

export interface WorkoutExercise {
  id: string;
  name: string;
  sets: number;
  reps: number;
  weightKg: number;
}

export interface Workout extends BaseRecord {
  date: LocalDateString;
  type: WorkoutType;
  durationMinutes: number;
  exercises: WorkoutExercise[];
  notes: string;
}

export type MealType = 'breakfast' | 'lunch' | 'dinner' | 'snack';

export interface MealEntry extends BaseRecord {
  date: LocalDateString;
  name: string;
  mealType: MealType;
  calories: number;
  proteinG: number | null;
  carbsG: number | null;
  fatG: number | null;
}

export interface WaterLog extends BaseRecord {
  date: LocalDateString;
  amountMl: number;
}

export interface SleepLog extends BaseRecord {
  date: LocalDateString;
  bedtime: string; // HH:mm
  wakeTime: string; // HH:mm
  durationMinutes: number;
  quality: number; // 1-5
}

export interface BodyMetric extends BaseRecord {
  date: LocalDateString;
  weightKg: number;
  waistCm: number | null;
  chestCm: number | null;
  armsCm: number | null;
  notes: string;
}

export interface ExercisePersonalBest {
  exerciseName: string;
  maxWeightKg: number;
  bestReps: number;
  bestVolumeKg: number;
  achievedDate: LocalDateString;
}

export interface HealthScoreBreakdown {
  score: number;
  workoutDone: boolean;
  waterTargetMet: boolean;
  sleepTargetMet: boolean;
  mealsLogged: boolean;
  metCount: number;
}
