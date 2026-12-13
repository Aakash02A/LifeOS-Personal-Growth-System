import { describe, expect, it } from 'vitest';
import { trackerTaskSchema } from './schemas';

const archivedTimestamp = '2026-12-13T10:00:00.000Z';

const taskRecord = {
  id: '550e8400-e29b-41d4-a716-446655440000',
  createdAt: archivedTimestamp,
  updatedAt: archivedTimestamp,
  title: 'Review project plan',
  status: 'todo',
  priority: 'medium',
  categoryId: null,
  startDate: null,
  dueDate: null,
  estimatedDuration: null,
  progress: 0,
  reminder: null,
  recurrence: null,
  recurrenceParentId: null,
  completedAt: null,
};

describe('trackerTaskSchema legacy archive migration', () => {
  it('moves archived tasks into Trash', () => {
    const task = trackerTaskSchema.parse({ ...taskRecord, archivedAt: archivedTimestamp });

    expect(task.trashedAt).toBe(archivedTimestamp);
    expect(task).not.toHaveProperty('archivedAt');
  });

  it('moves tasks with an explicit empty trashedAt into Trash', () => {
    const task = trackerTaskSchema.parse({
      ...taskRecord,
      archivedAt: archivedTimestamp,
      trashedAt: null,
    });

    expect(task.trashedAt).toBe(archivedTimestamp);
    expect(task).not.toHaveProperty('archivedAt');
  });
});
