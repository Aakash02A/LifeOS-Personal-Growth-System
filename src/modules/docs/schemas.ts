import { z } from 'zod';
import { baseRecordSchema, uuidSchema } from '../../storage/baseSchemas';

const docCategorySchema = baseRecordSchema.extend({
  name: z.string().trim().min(1, 'Category name is required').max(120),
  description: z.string().trim().max(300),
  sortOrder: z.number().int().min(0).max(10000),
  isDefault: z.boolean(),
});

export const docCategoriesArraySchema = z.array(docCategorySchema);

const docEntrySchema = baseRecordSchema.extend({
  title: z.string().trim().min(1, 'Document title is required').max(180),
  categoryId: uuidSchema,
  content: z.string().max(200000),
  isFavourite: z.boolean(),
});

export const docsArraySchema = z.array(docEntrySchema);
