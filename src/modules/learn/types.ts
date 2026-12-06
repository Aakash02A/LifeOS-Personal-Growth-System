import type { BaseRecord, LocalDateString } from '../../types/common';

export type SkillLevel = 1 | 2 | 3 | 4 | 5;

export interface LearningGoal extends BaseRecord {
  title: string;
  reason: string;
  targetDate: LocalDateString;
  completed: boolean;
}

export interface Skill extends BaseRecord {
  name: string;
  level: SkillLevel;
  learningGoalId: string | null;
}

export type CourseStatus = 'not_started' | 'in_progress' | 'completed';

export interface Course extends BaseRecord {
  name: string;
  provider: string;
  totalLessons: number;
  completedLessons: number;
  status: CourseStatus;
}

export type ReadingStatus = 'to_read' | 'reading' | 'finished';

export interface ReadingItem extends BaseRecord {
  title: string;
  author: string;
  totalPages: number;
  pagesRead: number;
  status: ReadingStatus;
  rating: SkillLevel | null;
  notes: string;
  finishedDate: LocalDateString | null;
  readDates: LocalDateString[];
}

export type StudyMode = 'timer' | 'manual';

export interface StudySession extends BaseRecord {
  date: LocalDateString;
  durationMinutes: number;
  mode: StudyMode;
  skillId: string | null;
  courseId: string | null;
  notes: string;
}

export interface LearnScoreBreakdown {
  score: number;
  studyMinutes: number;
  studyTargetMet: boolean;
  readingDone: boolean;
  metCount: number;
}

export interface WeeklyStudyPoint {
  date: LocalDateString;
  label: string;
  minutes: number;
  hours: number;
}
