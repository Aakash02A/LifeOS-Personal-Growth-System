import { z } from 'zod';
import {
  baseRecordSchema,
  isoStringSchema,
  localDateSchema,
  uuidSchema,
} from '../../storage/baseSchemas';

export const monthStringSchema = z
  .string()
  .regex(/^\d{4}-(0[1-9]|1[0-2])$/, 'Expected YYYY-MM month format');

export const transactionTypeSchema = z.enum(['income', 'expense']);

export const transactionSchema = baseRecordSchema.extend({
  type: transactionTypeSchema,
  amountCents: z.number().int().min(1).max(1_000_000_000),
  category: z.string().trim().min(1, 'Category is required').max(60),
  date: localDateSchema,
  note: z.string().max(300),
});

export const transactionsArraySchema = z.array(transactionSchema);

export const budgetSchema = baseRecordSchema.extend({
  month: monthStringSchema,
  category: z.string().trim().min(1, 'Category is required').max(60),
  limitCents: z.number().int().min(1).max(1_000_000_000),
});

export const budgetsArraySchema = z.array(budgetSchema);

export const savingsContributionSchema = z.object({
  id: uuidSchema,
  amountCents: z.number().int().min(1).max(1_000_000_000),
  date: localDateSchema,
  note: z.string().max(200),
  createdAt: isoStringSchema,
});

export const savingsGoalSchema = baseRecordSchema.extend({
  title: z.string().trim().min(1, 'Savings goal title is required').max(140),
  targetCents: z.number().int().min(1).max(1_000_000_000),
  currentCents: z.number().int().min(0).max(1_000_000_000),
  deadline: localDateSchema,
  contributions: z.array(savingsContributionSchema),
});

export const savingsGoalsArraySchema = z.array(savingsGoalSchema);
