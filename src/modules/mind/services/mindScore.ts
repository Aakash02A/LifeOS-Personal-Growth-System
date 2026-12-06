import { addDays, endOfWeek, format, parseISO, startOfWeek, subDays } from 'date-fns';
import type { LocalDateString, WeekStartDay } from '../../../types/common';
import type {
  JournalEntry,
  MeditationSession,
  MindScoreBreakdown,
  MoodHeatmapDay,
  MoodLog,
  MoodScore,
  MoodTrendPoint,
} from '../types';

export interface MindScoreInputs {
  moodLogs: MoodLog[];
  journalEntries: JournalEntry[];
  meditations: MeditationSession[];
  dailyMeditationTargetMinutes?: number;
}

/**
 * Computes the Mental Health score (0-100) for a given local date from:
 * 1) mood logged
 * 2) journal written
 * 3) meditation target met (defaults to at least 1 minute when target omitted)
 */
export function computeMentalHealthScore(
  date: LocalDateString,
  inputs: MindScoreInputs,
): MindScoreBreakdown {
  const moodLogged = inputs.moodLogs.some((m) => m.date === date);
  const journalWritten = inputs.journalEntries.some((j) => j.date === date);

  const meditationMinutes = inputs.meditations
    .filter((m) => m.date === date)
    .reduce((sum, s) => sum + s.durationMinutes, 0);
  const targetMinutes = Math.max(1, inputs.dailyMeditationTargetMinutes ?? 1);
  const meditationDone = meditationMinutes >= targetMinutes;

  const metCount =
    Number(moodLogged) + Number(journalWritten) + Number(meditationDone);

  return {
    score: Math.round((metCount / 3) * 100),
    moodLogged,
    journalWritten,
    meditationDone,
    metCount,
  };
}

export interface MoodHeatmapGrid {
  weekdayLabels: string[];
  weeks: MoodHeatmapDay[][];
}

/**
 * Builds a calendar heat map grid of `weekCount` weeks aligned to `weekStartDay`
 * ending with the week that contains `referenceDate`.
 */
export function buildMoodHeatmapGrid(
  moodLogs: MoodLog[],
  referenceDate: LocalDateString,
  weekStartDay: WeekStartDay = 'monday',
  weekCount = 12,
): MoodHeatmapGrid {
  const weekStartsOn = weekStartDay === 'monday' ? 1 : 0;
  const weekdayLabels =
    weekStartDay === 'monday'
      ? ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']
      : ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

  const byDate = new Map<LocalDateString, MoodLog>();
  for (const log of moodLogs) {
    byDate.set(log.date, log);
  }

  const refObj = parseISO(referenceDate);
  const currentWeekStart = startOfWeek(refObj, { weekStartsOn });
  const firstWeekStart = subDays(currentWeekStart, (Math.max(1, weekCount) - 1) * 7);

  const weeks: MoodHeatmapDay[][] = [];
  for (let w = 0; w < weekCount; w += 1) {
    const weekDays: MoodHeatmapDay[] = [];
    for (let d = 0; d < 7; d += 1) {
      const dayObj = addDays(firstWeekStart, w * 7 + d);
      const dateStr = format(dayObj, 'yyyy-MM-dd');
      const entry = byDate.get(dateStr);
      weekDays.push({
        date: dateStr,
        score: (entry?.score as MoodScore | undefined) ?? null,
        tags: entry?.tags ?? [],
        note: entry?.note ?? '',
        isFuture: dateStr > referenceDate,
      });
    }
    weeks.push(weekDays);
  }

  return { weekdayLabels, weeks };
}

export function buildMoodTrendSeries(
  moodLogs: MoodLog[],
  referenceDate: LocalDateString,
  days = 30,
): MoodTrendPoint[] {
  const byDate = new Map<LocalDateString, MoodLog>();
  for (const log of moodLogs) {
    byDate.set(log.date, log);
  }

  const refObj = parseISO(referenceDate);
  const series: MoodTrendPoint[] = [];

  for (let offset = days - 1; offset >= 0; offset -= 1) {
    const dayObj = subDays(refObj, offset);
    const dateStr = format(dayObj, 'yyyy-MM-dd');
    const entry = byDate.get(dateStr);
    series.push({
      date: dateStr,
      label: format(dayObj, 'MMM d'),
      score: (entry?.score as MoodScore | undefined) ?? null,
    });
  }

  return series;
}

export function computeWeeklyMeditationStats(
  meditations: MeditationSession[],
  referenceDate: LocalDateString,
  weekStartDay: WeekStartDay = 'monday',
): { totalMinutes: number; sessionCount: number; weekStart: LocalDateString; weekEnd: LocalDateString } {
  const weekStartsOn = weekStartDay === 'monday' ? 1 : 0;
  const refObj = parseISO(referenceDate);
  const weekStart = format(startOfWeek(refObj, { weekStartsOn }), 'yyyy-MM-dd');
  const weekEnd = format(endOfWeek(refObj, { weekStartsOn }), 'yyyy-MM-dd');

  const inWeek = meditations.filter(
    (s) => s.date >= weekStart && s.date <= weekEnd,
  );
  const totalMinutes = inWeek.reduce((sum, s) => sum + s.durationMinutes, 0);

  return {
    totalMinutes,
    sessionCount: inWeek.length,
    weekStart,
    weekEnd,
  };
}

export function getAllJournalTags(entries: JournalEntry[]): string[] {
  const set = new Set<string>();
  for (const entry of entries) {
    for (const tag of entry.tags) {
      const cleaned = tag.trim().toLowerCase();
      if (cleaned) set.add(cleaned);
    }
  }
  return Array.from(set).sort((a, b) => a.localeCompare(b));
}

export function filterJournalEntries(
  entries: JournalEntry[],
  keyword: string,
  selectedTag: string,
): JournalEntry[] {
  const q = keyword.trim().toLowerCase();
  const tag = selectedTag.trim().toLowerCase();

  return entries
    .filter((entry) => {
      if (tag && !entry.tags.some((t) => t.toLowerCase() === tag)) {
        return false;
      }
      if (!q) return true;
      const haystacks = [
        entry.title.toLowerCase(),
        entry.body.toLowerCase(),
        ...entry.tags.map((t) => t.toLowerCase()),
      ];
      return haystacks.some((h) => h.includes(q));
    })
    .sort((a, b) => {
      if (a.date !== b.date) return b.date.localeCompare(a.date);
      return b.createdAt.localeCompare(a.createdAt);
    });
}
