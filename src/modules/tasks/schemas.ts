import { z } from 'zod';
import { baseRecordSchema, isoStringSchema, localDateSchema, uuidSchema } from '../../storage/baseSchemas';

const recurrenceSchema = z.object({
  type: z.enum(['daily', 'weekly', 'monthly', 'custom']),
  interval: z.number().int().min(1).max(365),
  endDate: localDateSchema.nullable(),
});

const trackerTaskBaseSchema = baseRecordSchema.extend({
  title: z.string().trim().min(1, 'Task title is required').max(160),
  description: z.string().max(1000).default(''),
  status: z.enum(['todo', 'in-progress', 'completed']),
  priority: z.enum(['high', 'medium', 'low']),
  categoryId: uuidSchema.nullable(),
  tags: z.array(z.string().trim().min(1).max(40)).max(20).default([]),
  subtasks: z.array(z.object({
    id: uuidSchema,
    title: z.string().trim().min(1).max(160),
    completed: z.boolean(),
  })).max(100).default([]),
  startDate: localDateSchema.nullable(),
  dueDate: localDateSchema.nullable(),
  dueTime: z.string().max(10).default(''),
  estimatedDuration: z.number().int().min(1).max(10080).nullable(),
  progress: z.number().int().min(0).max(100),
  notes: z.string().max(2000).default(''),
  reminder: isoStringSchema.nullable(),
  recurrence: recurrenceSchema.nullable(),
  recurrenceParentId: uuidSchema.nullable(),
  completedAt: isoStringSchema.nullable(),
  archivedAt: isoStringSchema.nullable().default(null),
  trashedAt: isoStringSchema.nullable().optional(),
});

export const trackerTaskSchema = trackerTaskBaseSchema.transform((task) => {
  if (task.trashedAt === undefined && task.archivedAt) {
    return { ...task, archivedAt: null, trashedAt: task.archivedAt };
  }
  return { ...task, trashedAt: task.trashedAt ?? null };
});

export const trackerTasksArraySchema = z.array(trackerTaskSchema);

export const trackerCategorySchema = baseRecordSchema.extend({
  name: z.string().trim().min(1).max(60),
  color: z.string().regex(/^#[0-9a-fA-F]{6}$/),
});

export const trackerCategoriesArraySchema = z.array(trackerCategorySchema);

export const trackerTagSchema = baseRecordSchema.extend({
  name: z.string().trim().min(1).max(40),
  color: z.string().regex(/^#[0-9a-fA-F]{6}$/),
});

export const trackerTagsArraySchema = z.array(trackerTagSchema);
