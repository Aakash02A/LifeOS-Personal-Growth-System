import type { BaseRecord, LocalDateString } from '../../types/common';

export type TaskPriority = 'high' | 'medium' | 'low';
export type TrackerTaskStatus = 'todo' | 'in-progress' | 'completed';
export type RecurrenceType = 'daily' | 'weekly' | 'monthly' | 'custom';

export interface TaskRecurrence {
  type: RecurrenceType;
  interval: number;
  endDate: LocalDateString | null;
}

export interface TrackerTask extends BaseRecord {
  title: string;
  description: string;
  status: TrackerTaskStatus;
  priority: TaskPriority;
  categoryId: string | null;
  tags: string[];
  subtasks: Array<{ id: string; title: string; completed: boolean }>;
  startDate: LocalDateString | null;
  dueDate: LocalDateString | null;
  dueTime: string;
  estimatedDuration: number | null;
  progress: number;
  notes: string;
  reminder: string | null;
  recurrence: TaskRecurrence | null;
  recurrenceParentId: string | null;
  completedAt: string | null;
  archivedAt: string | null;
  trashedAt: string | null;
}

export interface TrackerCategory extends BaseRecord {
  name: string;
  color: string;
}

export interface TrackerTag extends BaseRecord {
  name: string;
  color: string;
}
