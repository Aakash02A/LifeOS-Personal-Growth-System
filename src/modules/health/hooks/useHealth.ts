import { useCallback, useMemo, useState } from 'react';
import { useSettings } from '../../../app/useSettings';
import type { LocalDateString } from '../../../types/common';
import {
  healthService,
  type CreateBodyMetricInput,
  type CreateMealInput,
  type CreateSleepInput,
  type CreateWorkoutInput,
} from '../services/healthService';
import type { BodyMetric, MealEntry, SleepLog, WaterLog, Workout } from '../types';

export function useHealth() {
  const { settings, refreshUsage } = useSettings();

  const [workouts, setWorkouts] = useState<Workout[]>(() =>
    healthService.getWorkouts(),
  );
  const [meals, setMeals] = useState<MealEntry[]>(() => healthService.getMeals());
  const [waterLogs, setWaterLogs] = useState<WaterLog[]>(() =>
    healthService.getWaterLogs(),
  );
  const [sleepLogs, setSleepLogs] = useState<SleepLog[]>(() =>
    healthService.getSleepLogs(),
  );
  const [bodyMetrics, setBodyMetrics] = useState<BodyMetric[]>(() =>
    healthService.getBodyMetrics(),
  );

  const targets = useMemo(
    () => ({
      dailyCalorieTarget: settings.dailyCalorieTarget,
      dailyWaterTargetMl: settings.dailyWaterTargetMl,
      dailySleepTargetHours: settings.dailySleepTargetHours,
    }),
    [
      settings.dailyCalorieTarget,
      settings.dailyWaterTargetMl,
      settings.dailySleepTargetHours,
    ],
  );

  const addWorkout = useCallback(
    (input: CreateWorkoutInput) => {
      setWorkouts(healthService.addWorkout(input));
      refreshUsage();
    },
    [refreshUsage],
  );

  const deleteWorkout = useCallback(
    (id: string) => {
      setWorkouts(healthService.deleteWorkout(id));
      refreshUsage();
    },
    [refreshUsage],
  );

  const addMeal = useCallback(
    (input: CreateMealInput) => {
      setMeals(healthService.addMeal(input));
      refreshUsage();
    },
    [refreshUsage],
  );

  const deleteMeal = useCallback(
    (id: string) => {
      setMeals(healthService.deleteMeal(id));
      refreshUsage();
    },
    [refreshUsage],
  );

  const addWaterLog = useCallback(
    (date: LocalDateString, amountMl: number) => {
      setWaterLogs(healthService.addWaterLog(date, amountMl));
      refreshUsage();
    },
    [refreshUsage],
  );

  const deleteWaterLog = useCallback(
    (id: string) => {
      setWaterLogs(healthService.deleteWaterLog(id));
      refreshUsage();
    },
    [refreshUsage],
  );

  const addSleepLog = useCallback(
    (input: CreateSleepInput) => {
      setSleepLogs(healthService.addSleepLog(input));
      refreshUsage();
    },
    [refreshUsage],
  );

  const deleteSleepLog = useCallback(
    (id: string) => {
      setSleepLogs(healthService.deleteSleepLog(id));
      refreshUsage();
    },
    [refreshUsage],
  );

  const addBodyMetric = useCallback(
    (input: CreateBodyMetricInput) => {
      setBodyMetrics(healthService.addBodyMetric(input));
      refreshUsage();
    },
    [refreshUsage],
  );

  const deleteBodyMetric = useCallback(
    (id: string) => {
      setBodyMetrics(healthService.deleteBodyMetric(id));
      refreshUsage();
    },
    [refreshUsage],
  );

  return {
    theme: settings.theme,
    targets,
    workouts,
    meals,
    waterLogs,
    sleepLogs,
    bodyMetrics,
    addWorkout,
    deleteWorkout,
    addMeal,
    deleteMeal,
    addWaterLog,
    deleteWaterLog,
    addSleepLog,
    deleteSleepLog,
    addBodyMetric,
    deleteBodyMetric,
  };
}
