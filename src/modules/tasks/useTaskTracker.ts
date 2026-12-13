import { useMemo, useState } from 'react';
import { STORAGE_KEYS, storageClient } from '../../storage';
import { getIsoTimestamp, getLocalDateString } from '../../utils/date';
import { generateId } from '../../utils/id';
import { trackerCategoriesArraySchema, trackerTagsArraySchema, trackerTasksArraySchema } from './schemas';
import type { TaskPriority, TrackerCategory, TrackerTag, TrackerTask, TrackerTaskStatus } from './types';

export interface TaskInput {
  title: string;
  description: string;
  status: TrackerTaskStatus;
  priority: TaskPriority;
  categoryId: string | null;
  tags: string[];
  subtasks: TrackerTask['subtasks'];
  startDate: string | null;
  dueDate: string | null;
  dueTime: string;
  estimatedDuration: number | null;
  progress: number;
  notes: string;
  reminder: string | null;
  recurrence: TrackerTask['recurrence'];
}

function defaultCategories(): TrackerCategory[] {
  const now = getIsoTimestamp();
  return [
    { id: generateId(), name: 'Personal', color: '#8b5cf6', createdAt: now, updatedAt: now },
    { id: generateId(), name: 'Work', color: '#2563eb', createdAt: now, updatedAt: now },
    { id: generateId(), name: 'Learning', color: '#10b981', createdAt: now, updatedAt: now },
    { id: generateId(), name: 'General', color: '#64748b', createdAt: now, updatedAt: now },
  ];
}

function addDays(date: string, days: number): string {
  const d = new Date(`${date}T12:00:00`);
  d.setDate(d.getDate() + days);
  return getLocalDateString(d);
}

function addMonths(date: string, months: number): string {
  const d = new Date(`${date}T12:00:00`);
  d.setMonth(d.getMonth() + months);
  return getLocalDateString(d);
}

export function useTaskTracker() {
  const [tasks, setTasks] = useState(() =>
    storageClient.get(STORAGE_KEYS.TRACKER_TASKS, trackerTasksArraySchema, []),
  );
  const [categories, setCategories] = useState(() => {
    const hasStoredCategories = storageClient.hasKey(STORAGE_KEYS.TRACKER_CATEGORIES);
    const stored = storageClient.get(
      STORAGE_KEYS.TRACKER_CATEGORIES,
      trackerCategoriesArraySchema,
      [] as TrackerCategory[],
    );
    if (!hasStoredCategories) {
      const defaults = defaultCategories();
      storageClient.set(STORAGE_KEYS.TRACKER_CATEGORIES, trackerCategoriesArraySchema, defaults);
      return defaults;
    }
    return stored;
  });
  const [tags, setTags] = useState(() => {
    const hasStoredTags = storageClient.hasKey(STORAGE_KEYS.TRACKER_TAGS);
    const stored = storageClient.get(
      STORAGE_KEYS.TRACKER_TAGS,
      trackerTagsArraySchema,
      [] as TrackerTag[],
    );
    if (hasStoredTags) return stored;

    const now = getIsoTimestamp();
    const migratedTags: TrackerTag[] = Array.from(new Set(tasks.flatMap((task: TrackerTask) => task.tags)))
      .map((name) => ({
        id: generateId(),
        name,
        color: '#6366f1',
        createdAt: now,
        updatedAt: now,
      }));
    if (migratedTags.length > 0) {
      storageClient.set(STORAGE_KEYS.TRACKER_TAGS, trackerTagsArraySchema, migratedTags);
    }
    return migratedTags;
  });

  const persistTasks = (next: TrackerTask[]) => {
    const saved = storageClient.set(STORAGE_KEYS.TRACKER_TASKS, trackerTasksArraySchema, next);
    setTasks(saved);
  };

  const persistCategories = (next: TrackerCategory[]) => {
    const saved = storageClient.set(
      STORAGE_KEYS.TRACKER_CATEGORIES,
      trackerCategoriesArraySchema,
      next,
    );
    setCategories(saved);
  };

  const persistTags = (next: TrackerTag[]) => {
    const saved = storageClient.set(STORAGE_KEYS.TRACKER_TAGS, trackerTagsArraySchema, next);
    setTags(saved);
  };

  const addTask = (input: TaskInput): TrackerTask => {
    const now = getIsoTimestamp();
    const task: TrackerTask = {
      id: generateId(),
      ...input,
      recurrenceParentId: null,
      completedAt: input.status === 'completed' ? now : null,
      archivedAt: null,
      trashedAt: null,
      createdAt: now,
      updatedAt: now,
    };
    persistTasks([task, ...tasks]);
    return task;
  };

  const updateTask = (id: string, patch: Partial<TaskInput>): void => {
    const now = getIsoTimestamp();
    persistTasks(tasks.map((task) => {
      if (task.id !== id) return task;
      const status = patch.status ?? task.status;
      return {
        ...task,
        ...patch,
        status,
        completedAt: status === 'completed' ? task.completedAt ?? now : null,
        updatedAt: now,
      };
    }));
  };

  const setStatus = (id: string, status: TrackerTaskStatus): void => {
    const now = getIsoTimestamp();
    const source = tasks.find((task) => task.id === id);
    if (!source) return;

    let next = tasks.map((task) =>
      task.id === id
        ? { ...task, status, progress: status === 'completed' ? 100 : task.progress, completedAt: status === 'completed' ? now : null, updatedAt: now }
        : task,
    );

    if (status === 'completed' && source.recurrence && source.dueDate) {
      const parentId = source.recurrenceParentId ?? source.id;
      const recurrence = source.recurrence;
      let nextDate = recurrence.type === 'monthly'
        ? addMonths(source.dueDate, recurrence.interval)
        : addDays(
            source.dueDate,
            recurrence.interval * (recurrence.type === 'weekly' ? 7 : 1),
          );
      if (!recurrence.endDate || nextDate <= recurrence.endDate) {
        const duplicate = tasks.some((task) =>
          task.recurrenceParentId === parentId && task.dueDate === nextDate,
        );
        if (!duplicate) {
          const occurrence: TrackerTask = {
            ...source,
            id: generateId(),
            dueDate: nextDate,
            status: 'todo',
            progress: 0,
            recurrenceParentId: parentId,
            completedAt: null,
            archivedAt: null,
            trashedAt: null,
            createdAt: now,
            updatedAt: now,
          };
          next = [occurrence, ...next];
        }
      }
    }
    persistTasks(next);
  };

  const archiveTask = (id: string): void => {
    const now = getIsoTimestamp();
    persistTasks(tasks.map((task) => task.id === id ? { ...task, archivedAt: now, trashedAt: null, updatedAt: now } : task));
  };

  const restoreTask = (id: string): void => {
    persistTasks(tasks.map((task) => task.id === id ? { ...task, trashedAt: null, updatedAt: getIsoTimestamp() } : task));
  };

  const restoreArchivedTask = (id: string): void => {
    persistTasks(tasks.map((task) => task.id === id ? { ...task, archivedAt: null, updatedAt: getIsoTimestamp() } : task));
  };

  const trashTask = (id: string): void => {
    const now = getIsoTimestamp();
    persistTasks(tasks.map((task) => task.id === id ? { ...task, archivedAt: null, trashedAt: now, updatedAt: now } : task));
  };

  const deleteTask = (id: string): void => {
    persistTasks(tasks.filter((task) => task.id !== id));
  };

  const addCategory = (name: string, color = '#2563eb'): void => {
    const now = getIsoTimestamp();
    persistCategories([...categories, { id: generateId(), name, color, createdAt: now, updatedAt: now }]);
  };

  const deleteCategory = (id: string): void => {
    persistCategories(categories.filter((category) => category.id !== id));
    persistTasks(tasks.map((task) => task.categoryId === id ? { ...task, categoryId: null, updatedAt: getIsoTimestamp() } : task));
  };

  const addTag = (name: string, color = '#6366f1'): void => {
    const now = getIsoTimestamp();
    persistTags([...tags, { id: generateId(), name, color, createdAt: now, updatedAt: now }]);
  };

  const deleteTag = (id: string): void => {
    const tag = tags.find((item) => item.id === id);
    if (!tag) return;
    persistTags(tags.filter((item) => item.id !== id));
    persistTasks(tasks.map((task) => task.tags.includes(tag.name)
      ? { ...task, tags: task.tags.filter((name) => name !== tag.name), updatedAt: getIsoTimestamp() }
      : task));
  };

  return useMemo(() => ({
    tasks,
    categories,
    tags,
    addTask,
    updateTask,
    setStatus,
    archiveTask,
    restoreTask,
    restoreArchivedTask,
    trashTask,
    deleteTask,
    addCategory,
    deleteCategory,
    addTag,
    deleteTag,
  }), [tasks, categories, tags]);
}
