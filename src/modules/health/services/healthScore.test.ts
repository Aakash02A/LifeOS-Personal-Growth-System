import { describe, expect, it } from 'vitest';
import type {
  BodyMetric,
  MealEntry,
  SleepLog,
  WaterLog,
  Workout,
} from '../types';
import {
  buildSevenDaySleepSeries,
  computeDailyHydrationSummary,
  computeDailyNutritionSummary,
  computePersonalBests,
  computePhysicalHealthScore,
  computeSleepDurationMinutes,
  computeWeightTrendSummary,
  filterWorkouts,
  formatDurationMinutes,
} from './healthScore';

const TS = '2026-12-06T09:00:00.000Z';

describe('healthScore & physical health pure logic', () => {
  it('computes sleep duration across midnight and same-day naps', () => {
    expect(computeSleepDurationMinutes('23:15', '07:00')).toBe(465); // 7h 45m
    expect(computeSleepDurationMinutes('00:30', '08:30')).toBe(480); // 8h 00m
    expect(computeSleepDurationMinutes('13:00', '14:30')).toBe(90); // 1h 30m
  });

  it('computes Physical Health score from workout, water target, sleep target, and meals logged', () => {
    const targets = {
      dailyWaterTargetMl: 2500,
      dailySleepTargetHours: 8,
    };

    const empty = computePhysicalHealthScore('2026-12-06', {
      workouts: [],
      meals: [],
      waterLogs: [],
      sleepLogs: [],
      targets,
    });
    expect(empty.score).toBe(0);
    expect(empty.metCount).toBe(0);

    const workouts: Workout[] = [
      {
        id: '11111111-1111-4111-8111-111111111111',
        date: '2026-12-06',
        type: 'strength',
        durationMinutes: 45,
        exercises: [],
        notes: '',
        createdAt: TS,
        updatedAt: TS,
      },
    ];

    const waterLogs: WaterLog[] = [
      {
        id: '22222222-2222-4222-8222-222222222222',
        date: '2026-12-06',
        amountMl: 1500,
        createdAt: TS,
        updatedAt: TS,
      },
      {
        id: '33333333-3333-4333-8333-333333333333',
        date: '2026-12-06',
        amountMl: 1000,
        createdAt: TS,
        updatedAt: TS,
      },
    ];

    const sleepLogs: SleepLog[] = [
      {
        id: '44444444-4444-4444-8444-444444444444',
        date: '2026-12-06',
        bedtime: '23:00',
        wakeTime: '07:00',
        durationMinutes: 480,
        quality: 4,
        createdAt: TS,
        updatedAt: TS,
      },
    ];

    const meals: MealEntry[] = [
      {
        id: '55555555-5555-4555-8555-555555555555',
        date: '2026-12-06',
        name: 'Eggs & toast',
        mealType: 'breakfast',
        calories: 520,
        proteinG: 28,
        carbsG: 42,
        fatG: 24,
        createdAt: TS,
        updatedAt: TS,
      },
    ];

    // 2 of 4 met (workout + water) => 50
    const partial = computePhysicalHealthScore('2026-12-06', {
      workouts,
      meals: [],
      waterLogs,
      sleepLogs: [],
      targets,
    });
    expect(partial.score).toBe(50);
    expect(partial.workoutDone).toBe(true);
    expect(partial.waterTargetMet).toBe(true);
    expect(partial.sleepTargetMet).toBe(false);
    expect(partial.mealsLogged).toBe(false);

    // All 4 met => 100
    const full = computePhysicalHealthScore('2026-12-06', {
      workouts,
      meals,
      waterLogs,
      sleepLogs,
      targets,
    });
    expect(full.score).toBe(100);
    expect(full.metCount).toBe(4);
  });

  it('computes personal bests per exercise across workouts', () => {
    const workouts: Workout[] = [
      {
        id: '1',
        date: '2026-12-01',
        type: 'strength',
        durationMinutes: 50,
        exercises: [
          { id: 'a', name: 'Bench Press', sets: 3, reps: 8, weightKg: 70 },
          { id: 'b', name: 'Squat', sets: 3, reps: 5, weightKg: 100 },
        ],
        notes: '',
        createdAt: TS,
        updatedAt: TS,
      },
      {
        id: '2',
        date: '2026-12-05',
        type: 'strength',
        durationMinutes: 55,
        exercises: [
          { id: 'c', name: 'bench press', sets: 3, reps: 5, weightKg: 80 },
        ],
        notes: '',
        createdAt: TS,
        updatedAt: TS,
      },
    ];

    const pbs = computePersonalBests(workouts);
    expect(pbs).toHaveLength(2);
    const bench = pbs.find((p) => p.exerciseName.toLowerCase() === 'bench press');
    expect(bench?.maxWeightKg).toBe(80);
    expect(bench?.bestReps).toBe(5);
    expect(bench?.bestVolumeKg).toBe(1680); // 3 * 8 * 70
    expect(bench?.achievedDate).toBe('2026-12-05');
  });

  it('formats durations, builds 7-day sleep chart series, and filters workouts', () => {
    expect(formatDurationMinutes(0)).toBe('0h 00m');
    expect(formatDurationMinutes(465)).toBe('7h 45m');

    const sleepLogs: SleepLog[] = [
      {
        id: 's1',
        date: '2026-12-06',
        bedtime: '23:00',
        wakeTime: '07:00',
        durationMinutes: 480,
        quality: 4,
        createdAt: TS,
        updatedAt: TS,
      },
      {
        id: 's2',
        date: '2026-12-06',
        bedtime: '13:30',
        wakeTime: '14:00',
        durationMinutes: 30,
        quality: 4,
        createdAt: TS,
        updatedAt: TS,
      },
    ];
    const series = buildSevenDaySleepSeries(sleepLogs, '2026-12-06');
    expect(series).toHaveLength(7);
    expect(series[0].date).toBe('2026-11-30');
    expect(series[6]).toEqual({ date: '2026-12-06', label: 'Sun', hours: 8.5 });

    const workouts: Workout[] = [
      {
        id: 'w1',
        date: '2026-12-06',
        type: 'strength',
        durationMinutes: 45,
        exercises: [{ id: 'e1', name: 'Deadlift', sets: 3, reps: 5, weightKg: 120 }],
        notes: 'Felt strong',
        createdAt: TS,
        updatedAt: TS,
      },
      {
        id: 'w2',
        date: '2026-12-05',
        type: 'cardio',
        durationMinutes: 30,
        exercises: [],
        notes: 'Zone 2 run',
        createdAt: TS,
        updatedAt: TS,
      },
    ];
    expect(filterWorkouts(workouts, 'deadlift', 'all').map((w) => w.id)).toEqual(['w1']);
    expect(filterWorkouts(workouts, 'zone 2', 'cardio').map((w) => w.id)).toEqual(['w2']);
    expect(filterWorkouts(workouts, 'zone 2', 'strength')).toEqual([]);
  });

  it('computes nutrition, hydration, and body weight trend summaries', () => {
    const meals: MealEntry[] = [
      {
        id: 'm1',
        date: '2026-12-06',
        name: 'Oats',
        mealType: 'breakfast',
        calories: 400,
        proteinG: 15,
        carbsG: 60,
        fatG: 10,
        createdAt: TS,
        updatedAt: TS,
      },
      {
        id: 'm2',
        date: '2026-12-06',
        name: 'Salad',
        mealType: 'lunch',
        calories: 600,
        proteinG: null,
        carbsG: null,
        fatG: null,
        createdAt: TS,
        updatedAt: TS,
      },
    ];
    expect(computeDailyNutritionSummary(meals, '2026-12-06', 2000)).toEqual({
      dayMeals: meals,
      calories: 1000,
      protein: 15,
      carbs: 60,
      fat: 10,
      progressPct: 50,
      diff: 1000,
    });

    const waterLogs: WaterLog[] = [
      { id: 'wa1', date: '2026-12-06', amountMl: 500, createdAt: TS, updatedAt: TS },
      { id: 'wa2', date: '2026-12-06', amountMl: 1000, createdAt: TS, updatedAt: TS },
    ];
    expect(computeDailyHydrationSummary(waterLogs, '2026-12-06', 2000)).toEqual({
      dayLogs: waterLogs,
      totalMl: 1500,
      ratio: 0.75,
      percent: 75,
      remainingMl: 500,
    });

    const metrics: BodyMetric[] = [
      {
        id: 'bm2',
        date: '2026-12-06',
        weightKg: 74.2,
        waistCm: 80,
        chestCm: null,
        armsCm: null,
        notes: '',
        createdAt: TS,
        updatedAt: TS,
      },
      {
        id: 'bm1',
        date: '2026-11-30',
        weightKg: 75.5,
        waistCm: 81,
        chestCm: null,
        armsCm: null,
        notes: '',
        createdAt: TS,
        updatedAt: TS,
      },
    ];
    const trend = computeWeightTrendSummary(metrics);
    expect(trend.chronological.map((m) => m.id)).toEqual(['bm1', 'bm2']);
    expect(trend.latestWeight).toBe(74.2);
    expect(trend.weightDelta).toBe(-1.3);
  });
});
