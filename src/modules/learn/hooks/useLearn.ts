import { useCallback, useState } from 'react';
import { useSettings } from '../../../app/useSettings';
import type { LocalDateString } from '../../../types/common';
import { getLocalDateString } from '../../../utils/date';
import {
  learnService,
  type CreateStudySessionInput,
  type UpsertCourseInput,
  type UpsertLearningGoalInput,
  type UpsertReadingInput,
  type UpsertSkillInput,
} from '../services/learnService';
import type {
  Course,
  LearningGoal,
  ReadingItem,
  Skill,
  SkillLevel,
  StudySession,
} from '../types';

export function useLearn() {
  const { settings, refreshUsage } = useSettings();

  const [learningGoals, setLearningGoals] = useState<LearningGoal[]>(() =>
    learnService.getLearningGoals(),
  );
  const [skills, setSkills] = useState<Skill[]>(() => learnService.getSkills());
  const [courses, setCourses] = useState<Course[]>(() => learnService.getCourses());
  const [readingItems, setReadingItems] = useState<ReadingItem[]>(() =>
    learnService.getReadingItems(),
  );
  const [studySessions, setStudySessions] = useState<StudySession[]>(() =>
    learnService.getStudySessions(),
  );

  const upsertLearningGoal = useCallback(
    (input: UpsertLearningGoalInput) => {
      setLearningGoals(learnService.upsertLearningGoal(input));
      refreshUsage();
    },
    [refreshUsage],
  );

  const toggleLearningGoalCompleted = useCallback(
    (id: string) => {
      setLearningGoals(learnService.toggleLearningGoalCompleted(id));
      refreshUsage();
    },
    [refreshUsage],
  );

  const deleteLearningGoal = useCallback(
    (id: string) => {
      const res = learnService.deleteLearningGoal(id);
      setLearningGoals(res.goals);
      setSkills(res.skills);
      refreshUsage();
    },
    [refreshUsage],
  );

  const upsertSkill = useCallback(
    (input: UpsertSkillInput) => {
      setSkills(learnService.upsertSkill(input));
      refreshUsage();
    },
    [refreshUsage],
  );

  const setSkillLevel = useCallback(
    (id: string, level: SkillLevel) => {
      setSkills(learnService.setSkillLevel(id, level));
      refreshUsage();
    },
    [refreshUsage],
  );

  const deleteSkill = useCallback(
    (id: string) => {
      const res = learnService.deleteSkill(id);
      setSkills(res.skills);
      setStudySessions(res.studySessions);
      refreshUsage();
    },
    [refreshUsage],
  );

  const upsertCourse = useCallback(
    (input: UpsertCourseInput) => {
      setCourses(learnService.upsertCourse(input));
      refreshUsage();
    },
    [refreshUsage],
  );

  const incrementCourseLesson = useCallback(
    (id: string, delta = 1) => {
      setCourses(learnService.incrementCourseLesson(id, delta));
      refreshUsage();
    },
    [refreshUsage],
  );

  const deleteCourse = useCallback(
    (id: string) => {
      const res = learnService.deleteCourse(id);
      setCourses(res.courses);
      setStudySessions(res.studySessions);
      refreshUsage();
    },
    [refreshUsage],
  );

  const upsertReadingItem = useCallback(
    (input: UpsertReadingInput, today: LocalDateString = getLocalDateString()) => {
      setReadingItems(learnService.upsertReadingItem(input, today));
      refreshUsage();
    },
    [refreshUsage],
  );

  const logReadingProgress = useCallback(
    (id: string, pagesRead: number, today: LocalDateString = getLocalDateString()) => {
      setReadingItems(learnService.logReadingProgress(id, pagesRead, today));
      refreshUsage();
    },
    [refreshUsage],
  );

  const toggleReadToday = useCallback(
    (id: string, today: LocalDateString = getLocalDateString()) => {
      setReadingItems(learnService.toggleReadToday(id, today));
      refreshUsage();
    },
    [refreshUsage],
  );

  const deleteReadingItem = useCallback(
    (id: string) => {
      setReadingItems(learnService.deleteReadingItem(id));
      refreshUsage();
    },
    [refreshUsage],
  );

  const addStudySession = useCallback(
    (input: CreateStudySessionInput) => {
      setStudySessions(learnService.addStudySession(input));
      refreshUsage();
    },
    [refreshUsage],
  );

  const deleteStudySession = useCallback(
    (id: string) => {
      setStudySessions(learnService.deleteStudySession(id));
      refreshUsage();
    },
    [refreshUsage],
  );

  return {
    theme: settings.theme,
    weekStartDay: settings.weekStartDay,
    dailyStudyTargetMinutes: settings.dailyStudyTargetMinutes,
    learningGoals,
    skills,
    courses,
    readingItems,
    studySessions,
    upsertLearningGoal,
    toggleLearningGoalCompleted,
    deleteLearningGoal,
    upsertSkill,
    setSkillLevel,
    deleteSkill,
    upsertCourse,
    incrementCourseLesson,
    deleteCourse,
    upsertReadingItem,
    logReadingProgress,
    toggleReadToday,
    deleteReadingItem,
    addStudySession,
    deleteStudySession,
  };
}
