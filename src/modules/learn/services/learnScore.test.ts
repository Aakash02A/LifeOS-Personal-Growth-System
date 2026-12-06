import { describe, expect, it } from 'vitest';
import type { Course, ReadingItem, StudySession } from '../types';
import {
  computeBooksFinishedInYear,
  computeCourseProgressPercent,
  computeKnowledgeScore,
  computeWeeklyStudyHours,
} from './learnScore';

const TS = '2026-12-06T09:00:00.000Z';

describe('learnScore service', () => {
  it('computes Knowledge score from daily study target met and reading done', () => {
    const studySessions: StudySession[] = [
      {
        id: '1',
        date: '2026-12-06',
        durationMinutes: 20,
        mode: 'timer',
        skillId: null,
        courseId: null,
        notes: '',
        createdAt: TS,
        updatedAt: TS,
      },
      {
        id: '2',
        date: '2026-12-06',
        durationMinutes: 15,
        mode: 'manual',
        skillId: null,
        courseId: null,
        notes: '',
        createdAt: TS,
        updatedAt: TS,
      },
    ];

    const readingItems: ReadingItem[] = [
      {
        id: 'r1',
        title: 'Designing Data-Intensive Applications',
        author: 'Martin Kleppmann',
        totalPages: 616,
        pagesRead: 120,
        status: 'reading',
        rating: null,
        notes: '',
        finishedDate: null,
        readDates: ['2026-12-06'],
        createdAt: TS,
        updatedAt: TS,
      },
    ];

    expect(
      computeKnowledgeScore('2026-12-06', {
        studySessions: [],
        readingItems: [],
        dailyStudyTargetMinutes: 30,
      }),
    ).toEqual({
      score: 0,
      studyMinutes: 0,
      studyTargetMet: false,
      readingDone: false,
      metCount: 0,
    });

    // Only study target met (35 >= 30) => 50
    expect(
      computeKnowledgeScore('2026-12-06', {
        studySessions,
        readingItems: [],
        dailyStudyTargetMinutes: 30,
      }).score,
    ).toBe(50);

    // Both study target met and reading done => 100
    expect(
      computeKnowledgeScore('2026-12-06', {
        studySessions,
        readingItems,
        dailyStudyTargetMinutes: 30,
      }),
    ).toEqual({
      score: 100,
      studyMinutes: 35,
      studyTargetMet: true,
      readingDone: true,
      metCount: 2,
    });
  });

  it('computes 7-day weekly study hours aligned to weekStartDay', () => {
    const sessions: StudySession[] = [
      {
        id: '1',
        date: '2026-12-06', // Sunday
        durationMinutes: 90,
        mode: 'timer',
        skillId: null,
        courseId: null,
        notes: '',
        createdAt: TS,
        updatedAt: TS,
      },
      {
        id: '2',
        date: '2026-12-02', // Wednesday
        durationMinutes: 60,
        mode: 'manual',
        skillId: null,
        courseId: null,
        notes: '',
        createdAt: TS,
        updatedAt: TS,
      },
      {
        id: '3',
        date: '2026-11-29', // Previous week Sunday
        durationMinutes: 45,
        mode: 'manual',
        skillId: null,
        courseId: null,
        notes: '',
        createdAt: TS,
        updatedAt: TS,
      },
    ];

    const monWeek = computeWeeklyStudyHours(sessions, '2026-12-06', 'monday');
    expect(monWeek.points).toHaveLength(7);
    expect(monWeek.weekStart).toBe('2026-11-30');
    expect(monWeek.weekEnd).toBe('2026-12-06');
    expect(monWeek.totalMinutes).toBe(150);
    expect(monWeek.totalHours).toBe(2.5);
    expect(monWeek.points.find((p) => p.date === '2026-12-06')?.hours).toBe(1.5);

    const sunWeek = computeWeeklyStudyHours(sessions, '2026-12-06', 'sunday');
    expect(sunWeek.weekStart).toBe('2026-12-06');
    expect(sunWeek.totalMinutes).toBe(90);
  });

  it('counts books finished in target year and computes course percentage', () => {
    const books: ReadingItem[] = [
      {
        id: 'b1',
        title: 'Book 2026 A',
        author: 'A',
        totalPages: 200,
        pagesRead: 200,
        status: 'finished',
        rating: 5,
        notes: '',
        finishedDate: '2026-08-14',
        readDates: ['2026-08-14'],
        createdAt: TS,
        updatedAt: TS,
      },
      {
        id: 'b2',
        title: 'Book 2025',
        author: 'B',
        totalPages: 300,
        pagesRead: 300,
        status: 'finished',
        rating: 4,
        notes: '',
        finishedDate: '2025-11-20',
        readDates: [],
        createdAt: TS,
        updatedAt: TS,
      },
      {
        id: 'b3',
        title: 'Book Reading',
        author: 'C',
        totalPages: 250,
        pagesRead: 100,
        status: 'reading',
        rating: null,
        notes: '',
        finishedDate: null,
        readDates: [],
        createdAt: TS,
        updatedAt: TS,
      },
    ];

    expect(computeBooksFinishedInYear(books, 2026).map((b) => b.id)).toEqual(['b1']);
    expect(computeBooksFinishedInYear(books, 2025).map((b) => b.id)).toEqual(['b2']);

    const course: Pick<Course, 'completedLessons' | 'totalLessons'> = {
      completedLessons: 12,
      totalLessons: 25,
    };
    expect(computeCourseProgressPercent(course)).toBe(48);
  });
});
