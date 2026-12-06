import { z } from 'zod';

export const isoStringSchema = z
  .string()
  .min(1)
  .refine((val) => !Number.isNaN(Date.parse(val)), {
    message: 'Expected a valid ISO date string',
  });

export const localDateSchema = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, 'Expected YYYY-MM-DD local date');

export const uuidSchema = z.uuid();

export const baseRecordSchema = z.object({
  id: uuidSchema,
  createdAt: isoStringSchema,
  updatedAt: isoStringSchema,
});
