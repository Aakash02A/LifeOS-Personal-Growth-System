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

describe('trackerTaskSchema archive migration', () => {
  it('migrates existing soft-deleted tasks from archivedAt to trashedAt', () => {
    const task = trackerTaskSchema.parse({ ...taskRecord, archivedAt: archivedTimestamp });

    expect(task.archivedAt).toBeNull();
    expect(task.trashedAt).toBe(archivedTimestamp);
  });

  it('keeps new archived tasks separate from trashed tasks', () => {
    const task = trackerTaskSchema.parse({
      ...taskRecord,
      archivedAt: archivedTimestamp,
      trashedAt: null,
    });

    expect(task.archivedAt).toBe(archivedTimestamp);
    expect(task.trashedAt).toBeNull();
  });
});
