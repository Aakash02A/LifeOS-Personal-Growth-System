import { describe, expect, it } from 'vitest';
import { generatePinSalt, hashPin, isValidPinFormat, verifyPin } from '../../../utils/pin';
import type { JournalEntry, MeditationSession, MoodLog } from '../types';
import {
  buildMoodHeatmapGrid,
  buildMoodTrendSeries,
  computeMentalHealthScore,
  computeWeeklyMeditationStats,
  filterJournalEntries,
  getAllJournalTags,
} from './mindScore';

const TS = '2026-12-06T09:00:00.000Z';

describe('mindScore & pin utilities', () => {
  it('computes Mental Health score from mood logged, journal written, and meditation done', () => {
    const moodLogs: MoodLog[] = [
      {
        id: '1',
        date: '2026-12-06',
        score: 4,
        tags: ['calm'],
        note: '',
        createdAt: TS,
        updatedAt: TS,
      },
    ];
    const journalEntries: JournalEntry[] = [
      {
        id: '2',
        date: '2026-12-06',
        title: 'Reflection',
        body: 'Steady day.',
        tags: ['clarity'],
        createdAt: TS,
        updatedAt: TS,
      },
    ];
    const meditations: MeditationSession[] = [
      {
        id: '3',
        date: '2026-12-06',
        durationMinutes: 10,
        mode: 'timer',
        notes: '',
        createdAt: TS,
        updatedAt: TS,
      },
    ];

    expect(
      computeMentalHealthScore('2026-12-06', {
        moodLogs: [],
        journalEntries: [],
        meditations: [],
      }),
    ).toEqual({
      score: 0,
      moodLogged: false,
      journalWritten: false,
      meditationDone: false,
      metCount: 0,
    });

    expect(
      computeMentalHealthScore('2026-12-06', {
        moodLogs,
        journalEntries: [],
        meditations: [],
      }).score,
    ).toBe(33);

    expect(
      computeMentalHealthScore('2026-12-06', {
        moodLogs,
        journalEntries,
        meditations: [],
      }).score,
    ).toBe(67);

    expect(
      computeMentalHealthScore('2026-12-06', {
        moodLogs,
        journalEntries,
        meditations,
      }).score,
    ).toBe(100);

    // Respects explicit dailyMeditationTargetMinutes from settings
    expect(
      computeMentalHealthScore('2026-12-06', {
        moodLogs,
        journalEntries,
        meditations,
        dailyMeditationTargetMinutes: 15,
      }).meditationDone,
    ).toBe(false);
  });

  it('builds 12-week calendar heatmap and 30-day mood trend series', () => {
    const moodLogs: MoodLog[] = [
      {
        id: '1',
        date: '2026-12-06',
        score: 5,
        tags: ['energized'],
        note: 'Great morning',
        createdAt: TS,
        updatedAt: TS,
      },
      {
        id: '2',
        date: '2026-11-10',
        score: 2,
        tags: ['tired'],
        note: '',
        createdAt: TS,
        updatedAt: TS,
      },
    ];

    const grid = buildMoodHeatmapGrid(moodLogs, '2026-12-06', 'monday', 12);
    expect(grid.weekdayLabels[0]).toBe('Mon');
    expect(grid.weeks).toHaveLength(12);
    expect(grid.weeks[11][6].date).toBe('2026-12-06');
    expect(grid.weeks[11][6].score).toBe(5);

    const trend = buildMoodTrendSeries(moodLogs, '2026-12-06', 30);
    expect(trend).toHaveLength(30);
    expect(trend[0].date).toBe('2026-11-07');
    expect(trend[29].date).toBe('2026-12-06');
    expect(trend[29].score).toBe(5);
    expect(trend.find((p) => p.date === '2026-11-10')?.score).toBe(2);
    expect(trend.find((p) => p.date === '2026-12-05')?.score).toBeNull();
  });

  it('computes weekly meditation minutes respecting weekStartDay and filters journal entries', () => {
    const sessions: MeditationSession[] = [
      {
        id: '1',
        date: '2026-12-06', // Sunday
        durationMinutes: 15,
        mode: 'timer',
        notes: '',
        createdAt: TS,
        updatedAt: TS,
      },
      {
        id: '2',
        date: '2026-12-02', // Wednesday
        durationMinutes: 10,
        mode: 'manual',
        notes: '',
        createdAt: TS,
        updatedAt: TS,
      },
      {
        id: '3',
        date: '2026-11-29', // Previous Sunday
        durationMinutes: 20,
        mode: 'timer',
        notes: '',
        createdAt: TS,
        updatedAt: TS,
      },
    ];

    // Monday start: week is 2026-11-30..2026-12-06 => 15 + 10 = 25
    const monStats = computeWeeklyMeditationStats(sessions, '2026-12-06', 'monday');
    expect(monStats.totalMinutes).toBe(25);
    expect(monStats.sessionCount).toBe(2);

    // Sunday start on 2026-12-06: week is 2026-12-06..2026-12-12 => 15
    const sunStats = computeWeeklyMeditationStats(sessions, '2026-12-06', 'sunday');
    expect(sunStats.totalMinutes).toBe(15);
    expect(sunStats.sessionCount).toBe(1);

    const entries: JournalEntry[] = [
      {
        id: 'a',
        date: '2026-12-05',
        title: 'Morning Walk Thoughts',
        body: 'Felt clear and focused after stretching.',
        tags: ['clarity', 'morning'],
        createdAt: TS,
        updatedAt: TS,
      },
      {
        id: 'b',
        date: '2026-12-06',
        title: 'Evening Unwind',
        body: 'Quiet tea before sleep.',
        tags: ['calm'],
        createdAt: TS,
        updatedAt: TS,
      },
    ];

    expect(filterJournalEntries(entries, 'stretching', '').map((e) => e.id)).toEqual(['a']);
    expect(filterJournalEntries(entries, '', 'calm').map((e) => e.id)).toEqual(['b']);
    expect(filterJournalEntries(entries, '', '').map((e) => e.id)).toEqual(['b', 'a']);
    expect(
      getAllJournalTags([
        ...entries,
        {
          id: 'c',
          date: '2026-12-04',
          title: 'Extra',
          body: 'More notes',
          tags: ['Calm', ' focus ', ''],
          createdAt: TS,
          updatedAt: TS,
        },
      ]),
    ).toEqual(['calm', 'clarity', 'focus', 'morning']);
  });

  it('hashes and verifies screen-lock PINs with per-user salt', async () => {
    expect(isValidPinFormat('1234')).toBe(true);
    expect(isValidPinFormat('12345678')).toBe(true);
    expect(isValidPinFormat('123')).toBe(false);
    expect(isValidPinFormat('abcd')).toBe(false);

    const salt = generatePinSalt();
    const hash = await hashPin('2580', salt);
    expect(hash).toHaveLength(64);
    expect(await verifyPin('2580', hash, salt)).toBe(true);
    expect(await verifyPin('9999', hash, salt)).toBe(false);
    expect(await verifyPin('2580', null, salt)).toBe(false);
  });
});
