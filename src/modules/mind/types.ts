import type { BaseRecord, LocalDateString } from '../../types/common';

export type MoodScore = 1 | 2 | 3 | 4 | 5;

export interface MoodLog extends BaseRecord {
  date: LocalDateString;
  score: MoodScore;
  tags: string[];
  note: string;
}

export interface JournalEntry extends BaseRecord {
  date: LocalDateString;
  title: string;
  body: string;
  tags: string[];
}

export type MeditationMode = 'timer' | 'manual';

export interface MeditationSession extends BaseRecord {
  date: LocalDateString;
  durationMinutes: number;
  mode: MeditationMode;
  notes: string;
}

export interface StressActivity extends BaseRecord {
  title: string;
  completedDates: LocalDateString[];
}

export interface MindScoreBreakdown {
  score: number;
  moodLogged: boolean;
  journalWritten: boolean;
  meditationDone: boolean;
  metCount: number;
}

export interface MoodHeatmapDay {
  date: LocalDateString;
  score: MoodScore | null;
  tags: string[];
  note: string;
  isFuture: boolean;
}

export interface MoodTrendPoint {
  date: LocalDateString;
  label: string;
  score: MoodScore | null;
}
