import { addDays, format, parseISO, startOfWeek } from 'date-fns';
import type { LocalDateString, WeekStartDay } from '../../../types/common';
import type {
  Course,
  LearnScoreBreakdown,
  ReadingItem,
  StudySession,
  WeeklyStudyPoint,
} from '../types';

export interface LearnScoreInputs {
  studySessions: StudySession[];
  readingItems: ReadingItem[];
  dailyStudyTargetMinutes: number;
}

/**
 * Computes the Knowledge & Learning score (0-100) for a given local date from:
 * 1) daily study-minutes target met (50 pts)
 * 2) reading done on that date (50 pts)
 */
export function computeKnowledgeScore(
  date: LocalDateString,
  inputs: LearnScoreInputs,
): LearnScoreBreakdown {
  const studyMinutes = inputs.studySessions
    .filter((s) => s.date === date)
    .reduce((sum, s) => sum + s.durationMinutes, 0);

  const studyTargetMet =
    studyMinutes >= Math.max(1, inputs.dailyStudyTargetMinutes);

  const readingDone = inputs.readingItems.some(
    (item) => item.readDates.includes(date) || item.finishedDate === date,
  );

  const metCount = Number(studyTargetMet) + Number(readingDone);

  return {
    score: metCount * 50,
    studyMinutes,
    studyTargetMet,
    readingDone,
    metCount,
  };
}

export function computeWeeklyStudyHours(
  studySessions: StudySession[],
  referenceDate: LocalDateString,
  weekStartDay: WeekStartDay = 'monday',
): {
  points: WeeklyStudyPoint[];
  totalMinutes: number;
  totalHours: number;
  weekStart: LocalDateString;
  weekEnd: LocalDateString;
} {
  const weekStartsOn = weekStartDay === 'monday' ? 1 : 0;
  const refObj = parseISO(referenceDate);
  const weekStartObj = startOfWeek(refObj, { weekStartsOn });

  const minutesByDate = new Map<LocalDateString, number>();
  for (const session of studySessions) {
    minutesByDate.set(
      session.date,
      (minutesByDate.get(session.date) ?? 0) + session.durationMinutes,
    );
  }

  const points: WeeklyStudyPoint[] = [];
  let totalMinutes = 0;

  for (let offset = 0; offset < 7; offset += 1) {
    const dayObj = addDays(weekStartObj, offset);
    const dateStr = format(dayObj, 'yyyy-MM-dd');
    const minutes = minutesByDate.get(dateStr) ?? 0;
    totalMinutes += minutes;
    points.push({
      date: dateStr,
      label: format(dayObj, 'EEE'),
      minutes,
      hours: Number((minutes / 60).toFixed(2)),
    });
  }

  return {
    points,
    totalMinutes,
    totalHours: Number((totalMinutes / 60).toFixed(1)),
    weekStart: points[0].date,
    weekEnd: points[6].date,
  };
}

export function computeBooksFinishedInYear(
  readingItems: ReadingItem[],
  year: number,
): ReadingItem[] {
  const yearPrefix = `${year}-`;
  return readingItems
    .filter((item) => {
      if (item.status !== 'finished') return false;
      const dateRef = item.finishedDate ?? item.updatedAt.slice(0, 10);
      return dateRef.startsWith(yearPrefix);
    })
    .sort((a, b) => {
      const dateA = a.finishedDate ?? a.updatedAt.slice(0, 10);
      const dateB = b.finishedDate ?? b.updatedAt.slice(0, 10);
      return dateB.localeCompare(dateA);
    });
}

export function computeCourseProgressPercent(
  course: Pick<Course, 'completedLessons' | 'totalLessons'>,
): number {
  const total = Math.max(1, course.totalLessons);
  const completed = Math.min(total, Math.max(0, course.completedLessons));
  return Math.round((completed / total) * 100);
}
