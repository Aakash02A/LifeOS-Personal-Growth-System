import { useCallback, useState } from 'react';
import { useSettings } from '../../../app/useSettings';
import type { LocalDateString } from '../../../types/common';
import { getLocalDateString } from '../../../utils/date';
import {
  disciplineService,
  type CreateGoalInput,
  type CreateHabitInput,
  type CreateTaskInput,
  type UpsertWeeklyReviewInput,
} from '../services/disciplineService';
import type {
  Goal,
  Habit,
  HabitLog,
  Routine,
  RoutinePeriod,
  Task,
  WeeklyReview,
} from '../types';

export function useDiscipline() {
  const { settings, refreshUsage } = useSettings();
  const [tasks, setTasks] = useState<Task[]>(() => disciplineService.getTasks());
  const [habits, setHabits] = useState<Habit[]>(() => disciplineService.getHabits());
  const [habitLogs, setHabitLogs] = useState<HabitLog[]>(() =>
    disciplineService.getHabitLogs(),
  );
  const [routines, setRoutines] = useState<Routine[]>(() =>
    disciplineService.getRoutines(),
  );
  const [goals, setGoals] = useState<Goal[]>(() => disciplineService.getGoals());
  const [weeklyReviews, setWeeklyReviews] = useState<WeeklyReview[]>(() =>
    disciplineService.getWeeklyReviews(),
  );

  const addTask = useCallback(
    (input: CreateTaskInput) => {
      setTasks(disciplineService.addTask(input));
      refreshUsage();
    },
    [refreshUsage],
  );

  const toggleTaskStatus = useCallback(
    (taskId: string) => {
      setTasks(disciplineService.toggleTaskStatus(taskId));
      refreshUsage();
    },
    [refreshUsage],
  );

  const updateTask = useCallback(
    (
      taskId: string,
      patch: Partial<Pick<Task, 'title' | 'priority' | 'dueDate' | 'goalId'>>,
    ) => {
      setTasks(disciplineService.updateTask(taskId, patch));
      refreshUsage();
    },
    [refreshUsage],
  );

  const deleteTask = useCallback(
    (taskId: string) => {
      setTasks(disciplineService.deleteTask(taskId));
      refreshUsage();
    },
    [refreshUsage],
  );

  const carryOverUnfinishedTasks = useCallback(
    (today: LocalDateString = getLocalDateString()) => {
      const result = disciplineService.carryOverUnfinishedTasks(today);
      setTasks(result.tasks);
      refreshUsage();
      return result.movedCount;
    },
    [refreshUsage],
  );

  const addHabit = useCallback(
    (input: CreateHabitInput) => {
      setHabits(disciplineService.addHabit(input));
      refreshUsage();
    },
    [refreshUsage],
  );

  const deleteHabit = useCallback(
    (habitId: string) => {
      const res = disciplineService.deleteHabit(habitId);
      setHabits(res.habits);
      setHabitLogs(res.habitLogs);
      refreshUsage();
    },
    [refreshUsage],
  );

  const toggleHabitForDate = useCallback(
    (habitId: string, date: LocalDateString = getLocalDateString()) => {
      setHabitLogs(disciplineService.toggleHabitForDate(habitId, date));
      refreshUsage();
    },
    [refreshUsage],
  );

  const addRoutineItem = useCallback(
    (period: RoutinePeriod, title: string) => {
      setRoutines(disciplineService.addRoutineItem(period, title));
      refreshUsage();
    },
    [refreshUsage],
  );

  const toggleRoutineItemForDate = useCallback(
    (
      routineId: string,
      itemId: string,
      today: LocalDateString = getLocalDateString(),
    ) => {
      setRoutines(
        disciplineService.toggleRoutineItemForDate(routineId, itemId, today),
      );
      refreshUsage();
    },
    [refreshUsage],
  );

  const moveRoutineItem = useCallback(
    (routineId: string, itemId: string, direction: 'up' | 'down') => {
      setRoutines(disciplineService.moveRoutineItem(routineId, itemId, direction));
      refreshUsage();
    },
    [refreshUsage],
  );

  const deleteRoutineItem = useCallback(
    (routineId: string, itemId: string) => {
      setRoutines(disciplineService.deleteRoutineItem(routineId, itemId));
      refreshUsage();
    },
    [refreshUsage],
  );

  const addGoal = useCallback(
    (input: CreateGoalInput) => {
      setGoals(disciplineService.addGoal(input));
      refreshUsage();
    },
    [refreshUsage],
  );

  const toggleGoalMilestone = useCallback(
    (goalId: string, milestoneId: string) => {
      setGoals(disciplineService.toggleGoalMilestone(goalId, milestoneId));
      refreshUsage();
    },
    [refreshUsage],
  );

  const addGoalMilestone = useCallback(
    (goalId: string, title: string) => {
      setGoals(disciplineService.addGoalMilestone(goalId, title));
      refreshUsage();
    },
    [refreshUsage],
  );

  const deleteGoalMilestone = useCallback(
    (goalId: string, milestoneId: string) => {
      setGoals(disciplineService.deleteGoalMilestone(goalId, milestoneId));
      refreshUsage();
    },
    [refreshUsage],
  );

  const toggleGoalStatus = useCallback(
    (goalId: string) => {
      setGoals(disciplineService.toggleGoalStatus(goalId));
      refreshUsage();
    },
    [refreshUsage],
  );

  const deleteGoal = useCallback(
    (goalId: string) => {
      const res = disciplineService.deleteGoal(goalId);
      setGoals(res.goals);
      setTasks(res.tasks);
      refreshUsage();
    },
    [refreshUsage],
  );

  const upsertWeeklyReview = useCallback(
    (input: UpsertWeeklyReviewInput) => {
      setWeeklyReviews(disciplineService.upsertWeeklyReview(input));
      refreshUsage();
    },
    [refreshUsage],
  );

  const deleteWeeklyReview = useCallback(
    (reviewId: string) => {
      setWeeklyReviews(disciplineService.deleteWeeklyReview(reviewId));
      refreshUsage();
    },
    [refreshUsage],
  );

  return {
    weekStartDay: settings.weekStartDay,
    tasks,
    habits,
    habitLogs,
    routines,
    goals,
    weeklyReviews,
    addTask,
    toggleTaskStatus,
    updateTask,
    deleteTask,
    carryOverUnfinishedTasks,
    addHabit,
    deleteHabit,
    toggleHabitForDate,
    addRoutineItem,
    toggleRoutineItemForDate,
    moveRoutineItem,
    deleteRoutineItem,
    addGoal,
    toggleGoalMilestone,
    addGoalMilestone,
    deleteGoalMilestone,
    toggleGoalStatus,
    deleteGoal,
    upsertWeeklyReview,
    deleteWeeklyReview,
  };
}
