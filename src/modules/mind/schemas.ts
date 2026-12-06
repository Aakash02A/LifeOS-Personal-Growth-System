import { z } from 'zod';
import { baseRecordSchema, localDateSchema } from '../../storage/baseSchemas';

const tagSchema = z.string().trim().min(1).max(32);

const moodScoreSchema = z.union([
  z.literal(1),
  z.literal(2),
  z.literal(3),
  z.literal(4),
  z.literal(5),
]);

const moodLogSchema = baseRecordSchema.extend({
  date: localDateSchema,
  score: moodScoreSchema,
  tags: z.array(tagSchema).max(12),
  note: z.string().max(1000),
});

export const moodLogsArraySchema = z.array(moodLogSchema);

const journalEntrySchema = baseRecordSchema.extend({
  date: localDateSchema,
  title: z.string().trim().min(1, 'Journal title is required').max(160),
  body: z.string().trim().min(1, 'Journal content is required').max(10000),
  tags: z.array(tagSchema).max(12),
});

export const journalEntriesArraySchema = z.array(journalEntrySchema);

const meditationModeSchema = z.enum(['timer', 'manual']);

const meditationSessionSchema = baseRecordSchema.extend({
  date: localDateSchema,
  durationMinutes: z.number().int().min(1).max(600),
  mode: meditationModeSchema,
  notes: z.string().max(500),
});

export const meditationsArraySchema = z.array(meditationSessionSchema);

const stressActivitySchema = baseRecordSchema.extend({
  title: z.string().trim().min(1, 'Activity title is required').max(120),
  completedDates: z.array(localDateSchema),
});

export const stressActivitiesArraySchema = z.array(stressActivitySchema);
