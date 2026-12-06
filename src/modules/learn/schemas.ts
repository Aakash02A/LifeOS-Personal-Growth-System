import { z } from 'zod';
import { baseRecordSchema, localDateSchema, uuidSchema } from '../../storage/baseSchemas';

export const skillLevelSchema = z.union([
  z.literal(1),
  z.literal(2),
  z.literal(3),
  z.literal(4),
  z.literal(5),
]);

export const learningGoalSchema = baseRecordSchema.extend({
  title: z.string().trim().min(1, 'Goal title is required').max(160),
  reason: z.string().max(500),
  targetDate: localDateSchema,
  completed: z.boolean(),
});

export const learningGoalsArraySchema = z.array(learningGoalSchema);

export const skillSchema = baseRecordSchema.extend({
  name: z.string().trim().min(1, 'Skill name is required').max(120),
  level: skillLevelSchema,
  learningGoalId: uuidSchema.nullable(),
});

export const skillsArraySchema = z.array(skillSchema);

export const courseStatusSchema = z.enum(['not_started', 'in_progress', 'completed']);

export const courseSchema = baseRecordSchema.extend({
  name: z.string().trim().min(1, 'Course name is required').max(160),
  provider: z.string().trim().min(1, 'Provider is required').max(120),
  totalLessons: z.number().int().min(1).max(2000),
  completedLessons: z.number().int().min(0).max(2000),
  status: courseStatusSchema,
});

export const coursesArraySchema = z.array(courseSchema);

export const readingStatusSchema = z.enum(['to_read', 'reading', 'finished']);

export const readingItemSchema = baseRecordSchema.extend({
  title: z.string().trim().min(1, 'Book title is required').max(180),
  author: z.string().max(120),
  totalPages: z.number().int().min(1).max(10000),
  pagesRead: z.number().int().min(0).max(10000),
  status: readingStatusSchema,
  rating: skillLevelSchema.nullable(),
  notes: z.string().max(2000),
  finishedDate: localDateSchema.nullable(),
  readDates: z.array(localDateSchema).default([]),
});

export const readingItemsArraySchema = z.array(readingItemSchema);

export const studyModeSchema = z.enum(['timer', 'manual']);

export const studySessionSchema = baseRecordSchema.extend({
  date: localDateSchema,
  durationMinutes: z.number().int().min(1).max(720),
  mode: studyModeSchema,
  skillId: uuidSchema.nullable(),
  courseId: uuidSchema.nullable(),
  notes: z.string().max(500),
});

export const studySessionsArraySchema = z.array(studySessionSchema);
