import { z } from 'zod';
import { baseRecordSchema, localDateSchema, uuidSchema } from '../../storage/baseSchemas';

export const workoutTypeSchema = z.enum([
  'strength',
  'cardio',
  'mobility',
  'sport',
  'other',
]);

export const workoutExerciseSchema = z.object({
  id: uuidSchema,
  name: z.string().trim().min(1, 'Exercise name is required').max(100),
  sets: z.number().int().min(1).max(100),
  reps: z.number().int().min(1).max(1000),
  weightKg: z.number().min(0).max(1000),
});

export const workoutSchema = baseRecordSchema.extend({
  date: localDateSchema,
  type: workoutTypeSchema,
  durationMinutes: z.number().int().min(1).max(600),
  exercises: z.array(workoutExerciseSchema),
  notes: z.string().max(1000),
});

export const workoutsArraySchema = z.array(workoutSchema);

export const mealTypeSchema = z.enum(['breakfast', 'lunch', 'dinner', 'snack']);

export const mealEntrySchema = baseRecordSchema.extend({
  date: localDateSchema,
  name: z.string().trim().min(1, 'Meal name is required').max(140),
  mealType: mealTypeSchema,
  calories: z.number().int().min(0).max(10000),
  proteinG: z.number().min(0).max(1000).nullable(),
  carbsG: z.number().min(0).max(1000).nullable(),
  fatG: z.number().min(0).max(1000).nullable(),
});

export const mealsArraySchema = z.array(mealEntrySchema);

export const waterLogSchema = baseRecordSchema.extend({
  date: localDateSchema,
  amountMl: z.number().int().min(1).max(10000),
});

export const waterLogsArraySchema = z.array(waterLogSchema);

const timeStringSchema = z
  .string()
  .regex(/^([01]\d|2[0-3]):[0-5]\d$/, 'Expected HH:mm 24-hour time');

export const sleepLogSchema = baseRecordSchema.extend({
  date: localDateSchema,
  bedtime: timeStringSchema,
  wakeTime: timeStringSchema,
  durationMinutes: z.number().int().min(1).max(1440),
  quality: z.number().int().min(1).max(5),
});

export const sleepLogsArraySchema = z.array(sleepLogSchema);

export const bodyMetricSchema = baseRecordSchema.extend({
  date: localDateSchema,
  weightKg: z.number().min(20).max(400),
  waistCm: z.number().min(20).max(300).nullable(),
  chestCm: z.number().min(20).max(300).nullable(),
  armsCm: z.number().min(10).max(150).nullable(),
  notes: z.string().max(500),
});

export const bodyMetricsArraySchema = z.array(bodyMetricSchema);
