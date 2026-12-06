import type { BaseRecord, LocalDateString } from '../../types/common';

export type TaskPriority = 'low' | 'medium' | 'high';
export type TaskStatus = 'todo' | 'done';
export type TaskFilter = 'today' | 'upcoming' | 'done';

export interface Task extends BaseRecord {
  title: string;
  priority: TaskPriority;
  dueDate: LocalDateString | null;
  status: TaskStatus;
  goalId: string | null;
}

export type HabitFrequencyType = 'daily' | 'weekly_target' | 'specific_weekdays';

export interface Habit extends BaseRecord {
  name: string;
  frequencyType: HabitFrequencyType;
  weeklyTarget: number; // 1-7 when frequencyType === 'weekly_target'
  weekdays: number[]; // 0 (Sun) - 6 (Sat) when frequencyType === 'specific_weekdays'
}

export interface HabitLog extends BaseRecord {
  habitId: string;
  date: LocalDateString;
  completed: boolean;
}

export type RoutinePeriod = 'morning' | 'evening';

export interface RoutineItem {
  id: string;
  title: string;
  order: number;
}

export interface Routine extends BaseRecord {
  name: string;
  period: RoutinePeriod;
  items: RoutineItem[];
  lastCompletedDate: LocalDateString | null;
  completedItemIdsForDate: string[];
}

export interface GoalMilestone {
  id: string;
  title: string;
  completed: boolean;
}

export type GoalStatus = 'active' | 'completed';

export interface Goal extends BaseRecord {
  title: string;
  description: string;
  targetDate: LocalDateString;
  milestones: GoalMilestone[];
  status: GoalStatus;
}

export interface PillarRatings {
  health: number;
  mind: number;
  learn: number;
  money: number;
  discipline: number;
}

export interface WeeklyReview extends BaseRecord {
  weekStartDate: LocalDateString;
  wins: string;
  lessons: string;
  changes: string;
  ratings: PillarRatings;
}

export interface StreakResult {
  current: number;
  longest: number;
  unit: 'days' | 'weeks';
  completedOnReferenceDate: boolean;
  weekCompletions?: number;
  weekTarget?: number;
}

export interface GoalProgressSummary {
  completedMilestones: number;
  totalMilestones: number;
  completedTasks: number;
  totalTasks: number;
  percent: number;
}
