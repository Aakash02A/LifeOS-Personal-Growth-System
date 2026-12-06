import { describe, expect, it } from 'vitest';
import type { MealEntry, SleepLog, WaterLog, Workout } from '../types';
import {
  computePersonalBests,
  computePhysicalHealthScore,
  computeSleepDurationMinutes,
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
});
