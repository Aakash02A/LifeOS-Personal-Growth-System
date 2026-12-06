import {
  addDays,
  addWeeks,
  differenceInCalendarDays,
  format,
  parseISO,
  startOfWeek,
  subDays,
  subWeeks,
} from 'date-fns';
import type { LocalDateString, WeekStartDay } from '../../../types/common';
import type { Habit, StreakResult } from '../types';

function toDateString(date: Date): LocalDateString {
  return format(date, 'yyyy-MM-dd');
}

function getWeekStartKey(date: Date, weekStartsOn: 0 | 1): LocalDateString {
  return toDateString(startOfWeek(date, { weekStartsOn }));
}

/**
 * Computes current and longest streaks for a habit given its completed YYYY-MM-DD dates.
 * Handles day/week rollover gracefully (an unfinished today does not break yesterday's streak).
 */
export function computeHabitStreaks(
  habit: Pick<Habit, 'frequencyType' | 'weeklyTarget' | 'weekdays'>,
  completedDates: Iterable<LocalDateString>,
  referenceDate: LocalDateString,
  weekStartDay: WeekStartDay = 'monday',
): StreakResult {
  const refDateObj = parseISO(referenceDate);
  const completedSet = new Set<LocalDateString>();
  for (const d of completedDates) {
    if (d <= referenceDate) {
      completedSet.add(d);
    }
  }

  const completedOnReferenceDate = completedSet.has(referenceDate);

  if (habit.frequencyType === 'weekly_target') {
    const weekStartsOn: 0 | 1 = weekStartDay === 'monday' ? 1 : 0;
    const weekCounts = new Map<LocalDateString, number>();

    for (const dateStr of completedSet) {
      const wk = getWeekStartKey(parseISO(dateStr), weekStartsOn);
      weekCounts.set(wk, (weekCounts.get(wk) ?? 0) + 1);
    }

    const currentWeekStart = startOfWeek(refDateObj, { weekStartsOn });
    const currentWeekKey = toDateString(currentWeekStart);
    const weekCompletions = weekCounts.get(currentWeekKey) ?? 0;
    const target = Math.max(1, habit.weeklyTarget);

    // Current streak: include current week if target already met; otherwise allow grace from previous week
    let current = 0;
    let cursor =
      weekCompletions >= target
        ? currentWeekStart
        : subWeeks(currentWeekStart, 1);

    while ((weekCounts.get(toDateString(cursor)) ?? 0) >= target) {
      current += 1;
      cursor = subWeeks(cursor, 1);
    }

    // Longest streak across all logged weeks up to current week
    let longest = 0;
    const sortedWeeks = Array.from(weekCounts.keys()).sort();
    if (sortedWeeks.length > 0) {
      let iter = parseISO(sortedWeeks[0]);
      let run = 0;
      while (toDateString(iter) <= currentWeekKey) {
        if ((weekCounts.get(toDateString(iter)) ?? 0) >= target) {
          run += 1;
          if (run > longest) longest = run;
        } else {
          run = 0;
        }
        iter = addWeeks(iter, 1);
      }
    }

    return {
      current,
      longest,
      unit: 'weeks',
      completedOnReferenceDate,
      weekCompletions,
      weekTarget: target,
    };
  }

  if (habit.frequencyType === 'specific_weekdays') {
    const weekdaySet = new Set(habit.weekdays);
    if (weekdaySet.size === 0 || completedSet.size === 0) {
      return {
        current: 0,
        longest: 0,
        unit: 'days',
        completedOnReferenceDate,
      };
    }

    const sortedDates = Array.from(completedSet).sort();
    const earliestDate = parseISO(sortedDates[0]);

    // Find starting cursor for current streak: walk back to most recent scheduled day <= referenceDate
    let cursor = refDateObj;
    while (!weekdaySet.has(cursor.getDay()) && cursor >= earliestDate) {
      cursor = subDays(cursor, 1);
    }

    // Day rollover grace: if today is scheduled and not yet completed, check from previous scheduled day
    if (
      toDateString(cursor) === referenceDate &&
      !completedSet.has(referenceDate)
    ) {
      cursor = subDays(cursor, 1);
      while (!weekdaySet.has(cursor.getDay()) && cursor >= earliestDate) {
        cursor = subDays(cursor, 1);
      }
    }

    let current = 0;
    while (cursor >= earliestDate) {
      if (weekdaySet.has(cursor.getDay())) {
        if (completedSet.has(toDateString(cursor))) {
          current += 1;
        } else {
          break;
        }
      }
      cursor = subDays(cursor, 1);
    }

    // Longest streak walking forward over scheduled days
    let longest = 0;
    let run = 0;
    let forward = earliestDate;
    while (forward <= refDateObj) {
      if (weekdaySet.has(forward.getDay())) {
        if (completedSet.has(toDateString(forward))) {
          run += 1;
          if (run > longest) longest = run;
        } else {
          run = 0;
        }
      }
      forward = addDays(forward, 1);
    }

    return {
      current,
      longest,
      unit: 'days',
      completedOnReferenceDate,
    };
  }

  // Daily habit
  if (completedSet.size === 0) {
    return {
      current: 0,
      longest: 0,
      unit: 'days',
      completedOnReferenceDate,
    };
  }

  let cursor = completedOnReferenceDate ? refDateObj : subDays(refDateObj, 1);
  let current = 0;
  while (completedSet.has(toDateString(cursor))) {
    current += 1;
    cursor = subDays(cursor, 1);
  }

  const sortedDates = Array.from(completedSet).sort();
  let longest = 0;
  let run = 0;
  let prevDate: Date | null = null;

  for (const dateStr of sortedDates) {
    const currDate = parseISO(dateStr);
    if (prevDate && differenceInCalendarDays(currDate, prevDate) === 1) {
      run += 1;
    } else {
      run = 1;
    }
    if (run > longest) {
      longest = run;
    }
    prevDate = currDate;
  }

  return {
    current,
    longest,
    unit: 'days',
    completedOnReferenceDate,
  };
}
