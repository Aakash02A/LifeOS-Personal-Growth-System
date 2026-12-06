import { startOfWeek, format } from 'date-fns';
import { STORAGE_KEYS, storageClient } from '../../../storage';
import type { LocalDateString, WeekStartDay } from '../../../types/common';
import { getIsoTimestamp, getLocalDateString } from '../../../utils/date';
import { generateId } from '../../../utils/id';
import {
  goalsArraySchema,
  habitLogsArraySchema,
  habitsArraySchema,
  routinesArraySchema,
  tasksArraySchema,
  weeklyReviewsArraySchema,
} from '../schemas';
import type {
  Goal,
  GoalProgressSummary,
  Habit,
  HabitFrequencyType,
  HabitLog,
  PillarRatings,
  Routine,
  RoutinePeriod,
  Task,
  TaskFilter,
  TaskPriority,
  WeeklyReview,
} from '../types';

export interface CreateTaskInput {
  title: string;
  priority: TaskPriority;
  dueDate: LocalDateString | null;
  goalId: string | null;
}

export interface CreateHabitInput {
  name: string;
  frequencyType: HabitFrequencyType;
  weeklyTarget: number;
  weekdays: number[];
}

export interface CreateGoalInput {
  title: string;
  description: string;
  targetDate: LocalDateString;
  milestoneTitles: string[];
}

export interface UpsertWeeklyReviewInput {
  id?: string;
  weekStartDate: LocalDateString;
  wins: string;
  lessons: string;
  changes: string;
  ratings: PillarRatings;
}

export function getWeekStartDate(
  date: Date = new Date(),
  weekStartDay: WeekStartDay = 'monday',
): LocalDateString {
  const weekStartsOn = weekStartDay === 'monday' ? 1 : 0;
  return format(startOfWeek(date, { weekStartsOn }), 'yyyy-MM-dd');
}

export function computeGoalProgress(goal: Goal, tasks: Task[]): GoalProgressSummary {
  const totalMilestones = goal.milestones.length;
  const completedMilestones = goal.milestones.filter((m) => m.completed).length;

  const linkedTasks = tasks.filter((t) => t.goalId === goal.id);
  const totalTasks = linkedTasks.length;
  const completedTasks = linkedTasks.filter((t) => t.status === 'done').length;

  const totalUnits = totalMilestones + totalTasks;
  const completedUnits = completedMilestones + completedTasks;

  const percent =
    totalUnits === 0
      ? goal.status === 'completed'
        ? 100
        : 0
      : Math.round((completedUnits / totalUnits) * 100);

  return {
    completedMilestones,
    totalMilestones,
    completedTasks,
    totalTasks,
    percent,
  };
}

export function filterTasks(
  tasks: Task[],
  filter: TaskFilter,
  today: LocalDateString = getLocalDateString(),
): { visible: Task[]; overdue: Task[] } {
  const priorityRank: Record<TaskPriority, number> = {
    high: 0,
    medium: 1,
    low: 2,
  };

  const sortTasks = (list: Task[]) =>
    [...list].sort((a, b) => {
      const dateA = a.dueDate ?? '9999-12-31';
      const dateB = b.dueDate ?? '9999-12-31';
      if (dateA !== dateB) return dateA.localeCompare(dateB);
      if (priorityRank[a.priority] !== priorityRank[b.priority]) {
        return priorityRank[a.priority] - priorityRank[b.priority];
      }
      return b.createdAt.localeCompare(a.createdAt);
    });

  const overdue = sortTasks(
    tasks.filter(
      (t) => t.status === 'todo' && t.dueDate !== null && t.dueDate < today,
    ),
  );

  if (filter === 'done') {
    return {
      visible: sortTasks(tasks.filter((t) => t.status === 'done')).sort((a, b) =>
        b.updatedAt.localeCompare(a.updatedAt),
      ),
      overdue,
    };
  }

  if (filter === 'upcoming') {
    return {
      visible: sortTasks(
        tasks.filter(
          (t) => t.status === 'todo' && (t.dueDate === null || t.dueDate > today),
        ),
      ),
      overdue,
    };
  }

  // 'today'
  return {
    visible: sortTasks(
      tasks.filter((t) => t.status === 'todo' && t.dueDate === today),
    ),
    overdue,
  };
}

function ensureDefaultRoutines(existing: Routine[]): Routine[] {
  const hasMorning = existing.some((r) => r.period === 'morning');
  const hasEvening = existing.some((r) => r.period === 'evening');
  if (hasMorning && hasEvening) return existing;

  const now = getIsoTimestamp();
  const next = [...existing];
  if (!hasMorning) {
    next.push({
      id: generateId(),
      name: 'Morning Routine',
      period: 'morning',
      items: [],
      lastCompletedDate: null,
      completedItemIdsForDate: [],
      createdAt: now,
      updatedAt: now,
    });
  }
  if (!hasEvening) {
    next.push({
      id: generateId(),
      name: 'Evening Routine',
      period: 'evening',
      items: [],
      lastCompletedDate: null,
      completedItemIdsForDate: [],
      createdAt: now,
      updatedAt: now,
    });
  }
  return next;
}

export const disciplineService = {
  // --- Tasks ---
  getTasks(): Task[] {
    return storageClient.get(STORAGE_KEYS.TASKS, tasksArraySchema, []);
  },

  addTask(input: CreateTaskInput): Task[] {
    const now = getIsoTimestamp();
    const task: Task = {
      id: generateId(),
      title: input.title.trim(),
      priority: input.priority,
      dueDate: input.dueDate,
      status: 'todo',
      goalId: input.goalId,
      createdAt: now,
      updatedAt: now,
    };
    return storageClient.update(STORAGE_KEYS.TASKS, tasksArraySchema, [], (prev) => [
      task,
      ...prev,
    ]);
  },

  toggleTaskStatus(taskId: string): Task[] {
    const now = getIsoTimestamp();
    return storageClient.update(STORAGE_KEYS.TASKS, tasksArraySchema, [], (prev) =>
      prev.map((task) =>
        task.id === taskId
          ? {
              ...task,
              status: task.status === 'done' ? 'todo' : 'done',
              updatedAt: now,
            }
          : task,
      ),
    );
  },

  updateTask(
    taskId: string,
    patch: Partial<Pick<Task, 'title' | 'priority' | 'dueDate' | 'goalId'>>,
  ): Task[] {
    const now = getIsoTimestamp();
    return storageClient.update(STORAGE_KEYS.TASKS, tasksArraySchema, [], (prev) =>
      prev.map((task) =>
        task.id === taskId
          ? {
              ...task,
              ...patch,
              title: patch.title !== undefined ? patch.title.trim() : task.title,
              updatedAt: now,
            }
          : task,
      ),
    );
  },

  deleteTask(taskId: string): Task[] {
    return storageClient.update(STORAGE_KEYS.TASKS, tasksArraySchema, [], (prev) =>
      prev.filter((task) => task.id !== taskId),
    );
  },

  carryOverUnfinishedTasks(today: LocalDateString = getLocalDateString()): {
    tasks: Task[];
    movedCount: number;
  } {
    const now = getIsoTimestamp();
    let movedCount = 0;
    const tasks = storageClient.update(
      STORAGE_KEYS.TASKS,
      tasksArraySchema,
      [],
      (prev) =>
        prev.map((task) => {
          if (task.status === 'todo' && task.dueDate !== null && task.dueDate < today) {
            movedCount += 1;
            return { ...task, dueDate: today, updatedAt: now };
          }
          return task;
        }),
    );
    return { tasks, movedCount };
  },

  // --- Habits & Habit Logs ---
  getHabits(): Habit[] {
    return storageClient.get(STORAGE_KEYS.HABITS, habitsArraySchema, []);
  },

  getHabitLogs(): HabitLog[] {
    return storageClient.get(STORAGE_KEYS.HABIT_LOGS, habitLogsArraySchema, []);
  },

  addHabit(input: CreateHabitInput): Habit[] {
    const now = getIsoTimestamp();
    const habit: Habit = {
      id: generateId(),
      name: input.name.trim(),
      frequencyType: input.frequencyType,
      weeklyTarget: input.weeklyTarget,
      weekdays: [...new Set(input.weekdays)].sort((a, b) => a - b),
      createdAt: now,
      updatedAt: now,
    };
    return storageClient.update(STORAGE_KEYS.HABITS, habitsArraySchema, [], (prev) => [
      ...prev,
      habit,
    ]);
  },

  deleteHabit(habitId: string): { habits: Habit[]; habitLogs: HabitLog[] } {
    const habits = storageClient.update(
      STORAGE_KEYS.HABITS,
      habitsArraySchema,
      [],
      (prev) => prev.filter((h) => h.id !== habitId),
    );
    const habitLogs = storageClient.update(
      STORAGE_KEYS.HABIT_LOGS,
      habitLogsArraySchema,
      [],
      (prev) => prev.filter((log) => log.habitId !== habitId),
    );
    return { habits, habitLogs };
  },

  toggleHabitForDate(
    habitId: string,
    date: LocalDateString = getLocalDateString(),
  ): HabitLog[] {
    const now = getIsoTimestamp();
    return storageClient.update(
      STORAGE_KEYS.HABIT_LOGS,
      habitLogsArraySchema,
      [],
      (prev) => {
        const existingIndex = prev.findIndex(
          (log) => log.habitId === habitId && log.date === date,
        );
        if (existingIndex === -1) {
          return [
            ...prev,
            {
              id: generateId(),
              habitId,
              date,
              completed: true,
              createdAt: now,
              updatedAt: now,
            },
          ];
        }

        const existing = prev[existingIndex];
        return prev.map((log, idx) =>
          idx === existingIndex
            ? { ...log, completed: !existing.completed, updatedAt: now }
            : log,
        );
      },
    );
  },

  // --- Routines ---
  getRoutines(): Routine[] {
    const stored = storageClient.get(STORAGE_KEYS.ROUTINES, routinesArraySchema, []);
    const ensured = ensureDefaultRoutines(stored);
    if (ensured.length !== stored.length) {
      storageClient.set(STORAGE_KEYS.ROUTINES, routinesArraySchema, ensured);
    }
    return ensured;
  },

  addRoutineItem(period: RoutinePeriod, title: string): Routine[] {
    const now = getIsoTimestamp();
    const base = this.getRoutines();
    const next = base.map((routine) => {
      if (routine.period !== period) return routine;
      const items = [
        ...routine.items,
        {
          id: generateId(),
          title: title.trim(),
          order: routine.items.length,
        },
      ];
      return { ...routine, items, updatedAt: now };
    });
    return storageClient.set(STORAGE_KEYS.ROUTINES, routinesArraySchema, next);
  },

  toggleRoutineItemForDate(
    routineId: string,
    itemId: string,
    today: LocalDateString = getLocalDateString(),
  ): Routine[] {
    const now = getIsoTimestamp();
    return storageClient.update(
      STORAGE_KEYS.ROUTINES,
      routinesArraySchema,
      [],
      (prev) =>
        ensureDefaultRoutines(prev).map((routine) => {
          if (routine.id !== routineId) return routine;
          const currentCompleted =
            routine.lastCompletedDate === today
              ? routine.completedItemIdsForDate
              : [];
          const exists = currentCompleted.includes(itemId);
          const nextCompleted = exists
            ? currentCompleted.filter((id) => id !== itemId)
            : [...currentCompleted, itemId];
          return {
            ...routine,
            lastCompletedDate: today,
            completedItemIdsForDate: nextCompleted,
            updatedAt: now,
          };
        }),
    );
  },

  moveRoutineItem(
    routineId: string,
    itemId: string,
    direction: 'up' | 'down',
  ): Routine[] {
    const now = getIsoTimestamp();
    return storageClient.update(
      STORAGE_KEYS.ROUTINES,
      routinesArraySchema,
      [],
      (prev) =>
        prev.map((routine) => {
          if (routine.id !== routineId) return routine;
          const sorted = [...routine.items].sort((a, b) => a.order - b.order);
          const index = sorted.findIndex((i) => i.id === itemId);
          const targetIndex = direction === 'up' ? index - 1 : index + 1;
          if (index < 0 || targetIndex < 0 || targetIndex >= sorted.length) {
            return routine;
          }
          const copy = [...sorted];
          const [moved] = copy.splice(index, 1);
          copy.splice(targetIndex, 0, moved);
          const reindexed = copy.map((item, idx) => ({ ...item, order: idx }));
          return { ...routine, items: reindexed, updatedAt: now };
        }),
    );
  },

  deleteRoutineItem(routineId: string, itemId: string): Routine[] {
    const now = getIsoTimestamp();
    return storageClient.update(
      STORAGE_KEYS.ROUTINES,
      routinesArraySchema,
      [],
      (prev) =>
        prev.map((routine) => {
          if (routine.id !== routineId) return routine;
          const items = routine.items
            .filter((item) => item.id !== itemId)
            .sort((a, b) => a.order - b.order)
            .map((item, idx) => ({ ...item, order: idx }));
          return {
            ...routine,
            items,
            completedItemIdsForDate: routine.completedItemIdsForDate.filter(
              (id) => id !== itemId,
            ),
            updatedAt: now,
          };
        }),
    );
  },

  // --- Goals ---
  getGoals(): Goal[] {
    return storageClient.get(STORAGE_KEYS.GOALS, goalsArraySchema, []);
  },

  addGoal(input: CreateGoalInput): Goal[] {
    const now = getIsoTimestamp();
    const goal: Goal = {
      id: generateId(),
      title: input.title.trim(),
      description: input.description.trim(),
      targetDate: input.targetDate,
      milestones: input.milestoneTitles
        .map((t) => t.trim())
        .filter(Boolean)
        .map((title) => ({
          id: generateId(),
          title,
          completed: false,
        })),
      status: 'active',
      createdAt: now,
      updatedAt: now,
    };
    return storageClient.update(STORAGE_KEYS.GOALS, goalsArraySchema, [], (prev) => [
      goal,
      ...prev,
    ]);
  },

  toggleGoalMilestone(goalId: string, milestoneId: string): Goal[] {
    const now = getIsoTimestamp();
    return storageClient.update(STORAGE_KEYS.GOALS, goalsArraySchema, [], (prev) =>
      prev.map((goal) => {
        if (goal.id !== goalId) return goal;
        const milestones = goal.milestones.map((m) =>
          m.id === milestoneId ? { ...m, completed: !m.completed } : m,
        );
        return { ...goal, milestones, updatedAt: now };
      }),
    );
  },

  addGoalMilestone(goalId: string, title: string): Goal[] {
    const now = getIsoTimestamp();
    return storageClient.update(STORAGE_KEYS.GOALS, goalsArraySchema, [], (prev) =>
      prev.map((goal) => {
        if (goal.id !== goalId) return goal;
        return {
          ...goal,
          milestones: [
            ...goal.milestones,
            { id: generateId(), title: title.trim(), completed: false },
          ],
          updatedAt: now,
        };
      }),
    );
  },

  deleteGoalMilestone(goalId: string, milestoneId: string): Goal[] {
    const now = getIsoTimestamp();
    return storageClient.update(STORAGE_KEYS.GOALS, goalsArraySchema, [], (prev) =>
      prev.map((goal) => {
        if (goal.id !== goalId) return goal;
        return {
          ...goal,
          milestones: goal.milestones.filter((m) => m.id !== milestoneId),
          updatedAt: now,
        };
      }),
    );
  },

  toggleGoalStatus(goalId: string): Goal[] {
    const now = getIsoTimestamp();
    return storageClient.update(STORAGE_KEYS.GOALS, goalsArraySchema, [], (prev) =>
      prev.map((goal) =>
        goal.id === goalId
          ? {
              ...goal,
              status: goal.status === 'completed' ? 'active' : 'completed',
              updatedAt: now,
            }
          : goal,
      ),
    );
  },

  deleteGoal(goalId: string): { goals: Goal[]; tasks: Task[] } {
    const now = getIsoTimestamp();
    const goals = storageClient.update(
      STORAGE_KEYS.GOALS,
      goalsArraySchema,
      [],
      (prev) => prev.filter((g) => g.id !== goalId),
    );
    // Unlink any tasks referencing the deleted goal
    const tasks = storageClient.update(
      STORAGE_KEYS.TASKS,
      tasksArraySchema,
      [],
      (prev) =>
        prev.map((task) =>
          task.goalId === goalId ? { ...task, goalId: null, updatedAt: now } : task,
        ),
    );
    return { goals, tasks };
  },

  // --- Weekly Reviews ---
  getWeeklyReviews(): WeeklyReview[] {
    return storageClient
      .get(STORAGE_KEYS.WEEKLY_REVIEWS, weeklyReviewsArraySchema, [])
      .sort((a, b) => b.weekStartDate.localeCompare(a.weekStartDate));
  },

  upsertWeeklyReview(input: UpsertWeeklyReviewInput): WeeklyReview[] {
    const now = getIsoTimestamp();
    const updated = storageClient.update(
      STORAGE_KEYS.WEEKLY_REVIEWS,
      weeklyReviewsArraySchema,
      [],
      (prev) => {
        const existingIndex = input.id
          ? prev.findIndex((r) => r.id === input.id)
          : prev.findIndex((r) => r.weekStartDate === input.weekStartDate);

        if (existingIndex >= 0) {
          const existing = prev[existingIndex];
          return prev.map((review, idx) =>
            idx === existingIndex
              ? {
                  ...existing,
                  weekStartDate: input.weekStartDate,
                  wins: input.wins.trim(),
                  lessons: input.lessons.trim(),
                  changes: input.changes.trim(),
                  ratings: input.ratings,
                  updatedAt: now,
                }
              : review,
          );
        }

        const created: WeeklyReview = {
          id: generateId(),
          weekStartDate: input.weekStartDate,
          wins: input.wins.trim(),
          lessons: input.lessons.trim(),
          changes: input.changes.trim(),
          ratings: input.ratings,
          createdAt: now,
          updatedAt: now,
        };
        return [created, ...prev];
      },
    );
    return [...updated].sort((a, b) =>
      b.weekStartDate.localeCompare(a.weekStartDate),
    );
  },

  deleteWeeklyReview(reviewId: string): WeeklyReview[] {
    return storageClient
      .update(STORAGE_KEYS.WEEKLY_REVIEWS, weeklyReviewsArraySchema, [], (prev) =>
        prev.filter((r) => r.id !== reviewId),
      )
      .sort((a, b) => b.weekStartDate.localeCompare(a.weekStartDate));
  },
};
