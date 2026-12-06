import { describe, expect, it } from 'vitest';
import { computeHabitStreaks } from './streaks';

describe('computeHabitStreaks', () => {
  it('computes daily streak with today completed and preserves streak on day rollover', () => {
    const dailyHabit = {
      frequencyType: 'daily' as const,
      weeklyTarget: 7,
      weekdays: [],
    };

    // Completed Dec 3, Dec 4, Dec 5; checking on Dec 5
    const logs = ['2026-12-03', '2026-12-04', '2026-12-05'];
    const onDec5 = computeHabitStreaks(dailyHabit, logs, '2026-12-05');
    expect(onDec5.current).toBe(3);
    expect(onDec5.longest).toBe(3);
    expect(onDec5.completedOnReferenceDate).toBe(true);

    // Day rollover to Dec 6 before tapping today: streak remains 3
    const onDec6Morning = computeHabitStreaks(dailyHabit, logs, '2026-12-06');
    expect(onDec6Morning.current).toBe(3);
    expect(onDec6Morning.longest).toBe(3);
    expect(onDec6Morning.completedOnReferenceDate).toBe(false);

    // Missed Dec 6 entirely -> rolled over to Dec 7: current streak resets to 0, longest remains 3
    const onDec7Missed = computeHabitStreaks(dailyHabit, logs, '2026-12-07');
    expect(onDec7Missed.current).toBe(0);
    expect(onDec7Missed.longest).toBe(3);
  });

  it('tracks longest daily streak separately from a newer shorter streak', () => {
    const dailyHabit = {
      frequencyType: 'daily' as const,
      weeklyTarget: 7,
      weekdays: [],
    };

    const logs = [
      '2026-11-20',
      '2026-11-21',
      '2026-11-22',
      '2026-11-23',
      '2026-11-24',
      // Missed Nov 25
      '2026-12-05',
      '2026-12-06',
    ];

    const result = computeHabitStreaks(dailyHabit, logs, '2026-12-06');
    expect(result.current).toBe(2);
    expect(result.longest).toBe(5);
  });

  it('handles specific_weekdays habits without breaking on unscheduled days', () => {
    // Mon (1), Wed (3), Fri (5)
    // 2026-11-30 = Mon, 2026-12-02 = Wed, 2026-12-04 = Fri, 2026-12-07 = Mon
    const mwfHabit = {
      frequencyType: 'specific_weekdays' as const,
      weeklyTarget: 3,
      weekdays: [1, 3, 5],
    };

    const logs = ['2026-11-30', '2026-12-02', '2026-12-04'];

    // On Sunday Dec 6 (non-scheduled day): streak is intact at 3
    const onSunday = computeHabitStreaks(mwfHabit, logs, '2026-12-06');
    expect(onSunday.current).toBe(3);
    expect(onSunday.longest).toBe(3);

    // On Monday Dec 7 before tapping today (scheduled day rollover grace): streak still 3
    const onMonMorning = computeHabitStreaks(mwfHabit, logs, '2026-12-07');
    expect(onMonMorning.current).toBe(3);
    expect(onMonMorning.longest).toBe(3);

    // Missed Monday Dec 7 -> on Wednesday Dec 9 before tapping: current streak is 0
    const onWedAfterMiss = computeHabitStreaks(mwfHabit, logs, '2026-12-09');
    expect(onWedAfterMiss.current).toBe(0);
    expect(onWedAfterMiss.longest).toBe(3);
  });

  it('computes weekly_target streaks across week boundaries and missed weeks', () => {
    const weeklyHabit = {
      frequencyType: 'weekly_target' as const,
      weeklyTarget: 3,
      weekdays: [],
    };

    // Week of Nov 16 (Mon): 3 logs
    // Week of Nov 23 (Mon): 3 logs
    // Week of Nov 30 (Mon): 2 logs (not yet met as of Sun Dec 6)
    const logs = [
      '2026-11-16',
      '2026-11-18',
      '2026-11-20',
      '2026-11-23',
      '2026-11-25',
      '2026-11-28',
      '2026-12-01',
      '2026-12-03',
    ];

    // During week of Nov 30 (on Dec 6): 2/3 done, previous 2 weeks met -> current streak = 2 weeks
    const midWeek = computeHabitStreaks(weeklyHabit, logs, '2026-12-06', 'monday');
    expect(midWeek.unit).toBe('weeks');
    expect(midWeek.weekCompletions).toBe(2);
    expect(midWeek.weekTarget).toBe(3);
    expect(midWeek.current).toBe(2);
    expect(midWeek.longest).toBe(2);

    // Complete 3rd log on Dec 6 -> current streak becomes 3 weeks
    const metWeek = computeHabitStreaks(
      weeklyHabit,
      [...logs, '2026-12-06'],
      '2026-12-06',
      'monday',
    );
    expect(metWeek.current).toBe(3);
    expect(metWeek.longest).toBe(3);

    // Week of Nov 30 missed (only 2 logs), now in week of Dec 7 -> current streak resets to 0
    const nextWeekMissed = computeHabitStreaks(weeklyHabit, logs, '2026-12-08', 'monday');
    expect(nextWeekMissed.current).toBe(0);
    expect(nextWeekMissed.longest).toBe(2);
  });
});
