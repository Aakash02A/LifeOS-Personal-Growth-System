import { z } from 'zod';
import { baseRecordSchema, localDateSchema, uuidSchema } from '../../storage/baseSchemas';

const taskPrioritySchema = z.enum(['low', 'medium', 'high']);
const taskStatusSchema = z.enum(['todo', 'done']);

const taskSchema = baseRecordSchema.extend({
  title: z.string().trim().min(1, 'Task title is required').max(160),
  priority: taskPrioritySchema,
  dueDate: localDateSchema.nullable(),
  status: taskStatusSchema,
  goalId: uuidSchema.nullable(),
});

export const tasksArraySchema = z.array(taskSchema);

const habitFrequencyTypeSchema = z.enum([
  'daily',
  'weekly_target',
  'specific_weekdays',
]);

const habitSchema = baseRecordSchema
  .extend({
    name: z.string().trim().min(1, 'Habit name is required').max(100),
    frequencyType: habitFrequencyTypeSchema,
    weeklyTarget: z.number().int().min(1).max(7),
    weekdays: z.array(z.number().int().min(0).max(6)),
  })
  .refine(
    (habit) =>
      habit.frequencyType !== 'specific_weekdays' || habit.weekdays.length > 0,
    {
      message: 'Select at least one weekday',
      path: ['weekdays'],
    },
  );

export const habitsArraySchema = z.array(habitSchema);

const habitLogSchema = baseRecordSchema.extend({
  habitId: uuidSchema,
  date: localDateSchema,
  completed: z.boolean(),
});

export const habitLogsArraySchema = z.array(habitLogSchema);

const routinePeriodSchema = z.enum(['morning', 'evening']);

const routineItemSchema = z.object({
  id: uuidSchema,
  title: z.string().trim().min(1, 'Step title is required').max(140),
  order: z.number().int().min(0),
});

const routineSchema = baseRecordSchema.extend({
  name: z.string().trim().min(1).max(100),
  period: routinePeriodSchema,
  items: z.array(routineItemSchema),
  lastCompletedDate: localDateSchema.nullable(),
  completedItemIdsForDate: z.array(uuidSchema),
});

export const routinesArraySchema = z.array(routineSchema);

const goalMilestoneSchema = z.object({
  id: uuidSchema,
  title: z.string().trim().min(1, 'Milestone title is required').max(140),
  completed: z.boolean(),
});

const goalSchema = baseRecordSchema.extend({
  title: z.string().trim().min(1, 'Goal title is required').max(140),
  description: z.string().max(500),
  targetDate: localDateSchema,
  milestones: z.array(goalMilestoneSchema),
  status: z.enum(['active', 'completed']),
});

export const goalsArraySchema = z.array(goalSchema);

const pillarRatingSchema = z.number().int().min(1).max(5);

const weeklyReviewSchema = baseRecordSchema.extend({
  weekStartDate: localDateSchema,
  wins: z.string().trim().min(1, 'Please record at least one win').max(2000),
  lessons: z.string().trim().min(1, 'Please record what you learned').max(2000),
  changes: z.string().trim().min(1, 'Please record what you will adjust').max(2000),
  ratings: z.object({
    health: pillarRatingSchema,
    mind: pillarRatingSchema,
    learn: pillarRatingSchema,
    money: pillarRatingSchema,
    discipline: pillarRatingSchema,
  }),
});

export const weeklyReviewsArraySchema = z.array(weeklyReviewSchema);
