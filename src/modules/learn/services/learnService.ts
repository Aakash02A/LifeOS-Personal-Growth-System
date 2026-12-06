import { STORAGE_KEYS, storageClient } from '../../../storage';
import type { LocalDateString } from '../../../types/common';
import { getIsoTimestamp, getLocalDateString } from '../../../utils/date';
import { generateId } from '../../../utils/id';
import {
  coursesArraySchema,
  learningGoalsArraySchema,
  readingItemsArraySchema,
  skillsArraySchema,
  studySessionsArraySchema,
} from '../schemas';
import type {
  Course,
  CourseStatus,
  LearningGoal,
  ReadingItem,
  ReadingStatus,
  Skill,
  SkillLevel,
  StudyMode,
  StudySession,
} from '../types';

export interface UpsertLearningGoalInput {
  id?: string;
  title: string;
  reason: string;
  targetDate: LocalDateString;
}

export interface UpsertSkillInput {
  id?: string;
  name: string;
  level: SkillLevel;
  learningGoalId: string | null;
}

export interface UpsertCourseInput {
  id?: string;
  name: string;
  provider: string;
  totalLessons: number;
  completedLessons: number;
  status: CourseStatus;
}

export interface UpsertReadingInput {
  id?: string;
  title: string;
  author: string;
  totalPages: number;
  pagesRead: number;
  status: ReadingStatus;
  rating: SkillLevel | null;
  notes: string;
  finishedDate: LocalDateString | null;
}

export interface CreateStudySessionInput {
  date: LocalDateString;
  durationMinutes: number;
  mode: StudyMode;
  skillId: string | null;
  courseId: string | null;
  notes: string;
}

function sortCourses(list: Course[]): Course[] {
  return [...list].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
}

function sortStudySessions(list: StudySession[]): StudySession[] {
  return [...list].sort((a, b) => {
    if (a.date !== b.date) return b.date.localeCompare(a.date);
    return b.createdAt.localeCompare(a.createdAt);
  });
}

export const learnService = {
  // --- Learning Goals ---
  getLearningGoals(): LearningGoal[] {
    return [...storageClient.get(STORAGE_KEYS.LEARNING_GOALS, learningGoalsArraySchema, [])].sort(
      (a, b) => a.targetDate.localeCompare(b.targetDate),
    );
  },

  upsertLearningGoal(input: UpsertLearningGoalInput): LearningGoal[] {
    const now = getIsoTimestamp();
    const updated = storageClient.update(
      STORAGE_KEYS.LEARNING_GOALS,
      learningGoalsArraySchema,
      [],
      (prev) => {
        if (input.id && prev.some((g) => g.id === input.id)) {
          return prev.map((goal) =>
            goal.id === input.id
              ? {
                  ...goal,
                  title: input.title.trim(),
                  reason: input.reason.trim(),
                  targetDate: input.targetDate,
                  updatedAt: now,
                }
              : goal,
          );
        }
        const created: LearningGoal = {
          id: generateId(),
          title: input.title.trim(),
          reason: input.reason.trim(),
          targetDate: input.targetDate,
          completed: false,
          createdAt: now,
          updatedAt: now,
        };
        return [created, ...prev];
      },
    );
    return [...updated].sort((a, b) => a.targetDate.localeCompare(b.targetDate));
  },

  toggleLearningGoalCompleted(id: string): LearningGoal[] {
    const now = getIsoTimestamp();
    return [
      ...storageClient.update(
        STORAGE_KEYS.LEARNING_GOALS,
        learningGoalsArraySchema,
        [],
        (prev) =>
          prev.map((goal) =>
            goal.id === id ? { ...goal, completed: !goal.completed, updatedAt: now } : goal,
          ),
      ),
    ].sort((a, b) => a.targetDate.localeCompare(b.targetDate));
  },

  deleteLearningGoal(id: string): { goals: LearningGoal[]; skills: Skill[] } {
    const now = getIsoTimestamp();
    const goals = [
      ...storageClient.update(
        STORAGE_KEYS.LEARNING_GOALS,
        learningGoalsArraySchema,
        [],
        (prev) => prev.filter((g) => g.id !== id),
      ),
    ].sort((a, b) => a.targetDate.localeCompare(b.targetDate));

    const skills = storageClient.update(STORAGE_KEYS.SKILLS, skillsArraySchema, [], (prev) =>
      prev.map((skill) =>
        skill.learningGoalId === id
          ? { ...skill, learningGoalId: null, updatedAt: now }
          : skill,
      ),
    );
    return { goals, skills };
  },

  // --- Skills ---
  getSkills(): Skill[] {
    return storageClient.get(STORAGE_KEYS.SKILLS, skillsArraySchema, []);
  },

  upsertSkill(input: UpsertSkillInput): Skill[] {
    const now = getIsoTimestamp();
    return storageClient.update(STORAGE_KEYS.SKILLS, skillsArraySchema, [], (prev) => {
      if (input.id && prev.some((s) => s.id === input.id)) {
        return prev.map((skill) =>
          skill.id === input.id
            ? {
                ...skill,
                name: input.name.trim(),
                level: input.level,
                learningGoalId: input.learningGoalId,
                updatedAt: now,
              }
            : skill,
        );
      }
      const created: Skill = {
        id: generateId(),
        name: input.name.trim(),
        level: input.level,
        learningGoalId: input.learningGoalId,
        createdAt: now,
        updatedAt: now,
      };
      return [created, ...prev];
    });
  },

  setSkillLevel(id: string, level: SkillLevel): Skill[] {
    const now = getIsoTimestamp();
    return storageClient.update(STORAGE_KEYS.SKILLS, skillsArraySchema, [], (prev) =>
      prev.map((skill) =>
        skill.id === id ? { ...skill, level, updatedAt: now } : skill,
      ),
    );
  },

  deleteSkill(id: string): { skills: Skill[]; studySessions: StudySession[] } {
    const now = getIsoTimestamp();
    const skills = storageClient.update(STORAGE_KEYS.SKILLS, skillsArraySchema, [], (prev) =>
      prev.filter((s) => s.id !== id),
    );
    const studySessions = sortStudySessions(
      storageClient.update(
        STORAGE_KEYS.STUDY_SESSIONS,
        studySessionsArraySchema,
        [],
        (prev) =>
          prev.map((session) =>
            session.skillId === id
              ? { ...session, skillId: null, updatedAt: now }
              : session,
          ),
      ),
    );
    return { skills, studySessions };
  },

  // --- Courses ---
  getCourses(): Course[] {
    return sortCourses(storageClient.get(STORAGE_KEYS.COURSES, coursesArraySchema, []));
  },

  upsertCourse(input: UpsertCourseInput): Course[] {
    const now = getIsoTimestamp();
    const totalLessons = Math.max(1, Math.round(input.totalLessons));
    const completedLessons = Math.min(totalLessons, Math.max(0, Math.round(input.completedLessons)));
    const status: CourseStatus =
      completedLessons >= totalLessons ? 'completed' : input.status;

    return sortCourses(
      storageClient.update(STORAGE_KEYS.COURSES, coursesArraySchema, [], (prev) => {
        if (input.id && prev.some((c) => c.id === input.id)) {
          return prev.map((course) =>
            course.id === input.id
              ? {
                  ...course,
                  name: input.name.trim(),
                  provider: input.provider.trim(),
                  totalLessons,
                  completedLessons,
                  status,
                  updatedAt: now,
                }
              : course,
          );
        }
        const created: Course = {
          id: generateId(),
          name: input.name.trim(),
          provider: input.provider.trim(),
          totalLessons,
          completedLessons,
          status,
          createdAt: now,
          updatedAt: now,
        };
        return [created, ...prev];
      }),
    );
  },

  incrementCourseLesson(id: string, delta = 1): Course[] {
    const now = getIsoTimestamp();
    return sortCourses(
      storageClient.update(STORAGE_KEYS.COURSES, coursesArraySchema, [], (prev) =>
        prev.map((course) => {
          if (course.id !== id) return course;
          const nextCompleted = Math.min(
            course.totalLessons,
            Math.max(0, course.completedLessons + delta),
          );
          const nextStatus: CourseStatus =
            nextCompleted >= course.totalLessons
              ? 'completed'
              : nextCompleted > 0
                ? 'in_progress'
                : 'not_started';
          return {
            ...course,
            completedLessons: nextCompleted,
            status: nextStatus,
            updatedAt: now,
          };
        }),
      ),
    );
  },

  deleteCourse(id: string): { courses: Course[]; studySessions: StudySession[] } {
    const now = getIsoTimestamp();
    const courses = sortCourses(
      storageClient.update(STORAGE_KEYS.COURSES, coursesArraySchema, [], (prev) =>
        prev.filter((c) => c.id !== id),
      ),
    );
    const studySessions = sortStudySessions(
      storageClient.update(
        STORAGE_KEYS.STUDY_SESSIONS,
        studySessionsArraySchema,
        [],
        (prev) =>
          prev.map((session) =>
            session.courseId === id
              ? { ...session, courseId: null, updatedAt: now }
              : session,
          ),
      ),
    );
    return { courses, studySessions };
  },

  // --- Reading List ---
  getReadingItems(): ReadingItem[] {
    return [
      ...storageClient.get(STORAGE_KEYS.READING_ITEMS, readingItemsArraySchema, []),
    ].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  },

  upsertReadingItem(
    input: UpsertReadingInput,
    today: LocalDateString = getLocalDateString(),
  ): ReadingItem[] {
    const now = getIsoTimestamp();
    const totalPages = Math.max(1, Math.round(input.totalPages));
    const pagesRead =
      input.status === 'finished'
        ? totalPages
        : Math.min(totalPages, Math.max(0, Math.round(input.pagesRead)));
    const finishedDate =
      input.status === 'finished' ? (input.finishedDate ?? today) : null;

    const updated = storageClient.update(
      STORAGE_KEYS.READING_ITEMS,
      readingItemsArraySchema,
      [],
      (prev) => {
        if (input.id) {
          const existing = prev.find((b) => b.id === input.id);
          if (existing) {
            const progressed =
              pagesRead > existing.pagesRead ||
              (input.status === 'finished' && existing.status !== 'finished');
            const readDates =
              progressed && !existing.readDates.includes(today)
                ? [...existing.readDates, today]
                : existing.readDates;
            return prev.map((book) =>
              book.id === input.id
                ? {
                    ...book,
                    title: input.title.trim(),
                    author: input.author.trim(),
                    totalPages,
                    pagesRead,
                    status: input.status,
                    rating: input.rating,
                    notes: input.notes.trim(),
                    finishedDate,
                    readDates,
                    updatedAt: now,
                  }
                : book,
            );
          }
        }

        const initialReadDates =
          pagesRead > 0 || input.status === 'finished' ? [today] : [];
        const created: ReadingItem = {
          id: generateId(),
          title: input.title.trim(),
          author: input.author.trim(),
          totalPages,
          pagesRead,
          status: input.status,
          rating: input.rating,
          notes: input.notes.trim(),
          finishedDate,
          readDates: initialReadDates,
          createdAt: now,
          updatedAt: now,
        };
        return [created, ...prev];
      },
    );

    return [...updated].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  },

  logReadingProgress(
    id: string,
    nextPagesRead: number,
    today: LocalDateString = getLocalDateString(),
  ): ReadingItem[] {
    const now = getIsoTimestamp();
    return [
      ...storageClient.update(
        STORAGE_KEYS.READING_ITEMS,
        readingItemsArraySchema,
        [],
        (prev) =>
          prev.map((book) => {
            if (book.id !== id) return book;
            const clamped = Math.min(book.totalPages, Math.max(0, Math.round(nextPagesRead)));
            const finished = clamped >= book.totalPages;
            const readDates = book.readDates.includes(today)
              ? book.readDates
              : [...book.readDates, today];
            return {
              ...book,
              pagesRead: clamped,
              status: finished ? 'finished' : clamped > 0 ? 'reading' : 'to_read',
              finishedDate: finished ? (book.finishedDate ?? today) : null,
              readDates,
              updatedAt: now,
            };
          }),
      ),
    ].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  },

  toggleReadToday(
    id: string,
    today: LocalDateString = getLocalDateString(),
  ): ReadingItem[] {
    const now = getIsoTimestamp();
    return [
      ...storageClient.update(
        STORAGE_KEYS.READING_ITEMS,
        readingItemsArraySchema,
        [],
        (prev) =>
          prev.map((book) => {
            if (book.id !== id) return book;
            const hasToday = book.readDates.includes(today);
            const readDates = hasToday
              ? book.readDates.filter((d) => d !== today)
              : [...book.readDates, today];
            return {
              ...book,
              readDates,
              status: !hasToday && book.status === 'to_read' ? 'reading' : book.status,
              updatedAt: now,
            };
          }),
      ),
    ].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  },

  deleteReadingItem(id: string): ReadingItem[] {
    return [
      ...storageClient.update(
        STORAGE_KEYS.READING_ITEMS,
        readingItemsArraySchema,
        [],
        (prev) => prev.filter((b) => b.id !== id),
      ),
    ].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  },

  // --- Study Sessions ---
  getStudySessions(): StudySession[] {
    return sortStudySessions(
      storageClient.get(STORAGE_KEYS.STUDY_SESSIONS, studySessionsArraySchema, []),
    );
  },

  addStudySession(input: CreateStudySessionInput): StudySession[] {
    const now = getIsoTimestamp();
    const session: StudySession = {
      id: generateId(),
      date: input.date,
      durationMinutes: Math.max(1, Math.min(720, Math.round(input.durationMinutes))),
      mode: input.mode,
      skillId: input.skillId,
      courseId: input.courseId,
      notes: input.notes.trim(),
      createdAt: now,
      updatedAt: now,
    };

    return sortStudySessions(
      storageClient.update(
        STORAGE_KEYS.STUDY_SESSIONS,
        studySessionsArraySchema,
        [],
        (prev) => [session, ...prev],
      ),
    );
  },

  deleteStudySession(id: string): StudySession[] {
    return sortStudySessions(
      storageClient.update(
        STORAGE_KEYS.STUDY_SESSIONS,
        studySessionsArraySchema,
        [],
        (prev) => prev.filter((s) => s.id !== id),
      ),
    );
  },
};
