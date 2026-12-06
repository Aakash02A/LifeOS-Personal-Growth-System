import { useCallback, useState } from 'react';
import { useSettings } from '../../../app/useSettings';
import type { LocalDateString } from '../../../types/common';
import {
  mindService,
  type CreateMeditationInput,
  type UpsertJournalInput,
  type UpsertMoodInput,
} from '../services/mindService';
import type {
  JournalEntry,
  MeditationSession,
  MoodLog,
  StressActivity,
} from '../types';

export function useMind() {
  const { settings, refreshUsage, isAppLocked } = useSettings();

  const [moodLogs, setMoodLogs] = useState<MoodLog[]>(() => mindService.getMoodLogs());
  const [journalEntries, setJournalEntries] = useState<JournalEntry[]>(() =>
    mindService.getJournalEntries(),
  );
  const [meditations, setMeditations] = useState<MeditationSession[]>(() =>
    mindService.getMeditations(),
  );
  const [stressActivities, setStressActivities] = useState<StressActivity[]>(() =>
    mindService.getStressActivities(),
  );

  const upsertMoodLog = useCallback(
    (input: UpsertMoodInput) => {
      setMoodLogs(mindService.upsertMoodLog(input));
      refreshUsage();
    },
    [refreshUsage],
  );

  const deleteMoodLog = useCallback(
    (id: string) => {
      setMoodLogs(mindService.deleteMoodLog(id));
      refreshUsage();
    },
    [refreshUsage],
  );

  const upsertJournalEntry = useCallback(
    (input: UpsertJournalInput) => {
      setJournalEntries(mindService.upsertJournalEntry(input));
      refreshUsage();
    },
    [refreshUsage],
  );

  const deleteJournalEntry = useCallback(
    (id: string) => {
      setJournalEntries(mindService.deleteJournalEntry(id));
      refreshUsage();
    },
    [refreshUsage],
  );

  const addMeditation = useCallback(
    (input: CreateMeditationInput) => {
      setMeditations(mindService.addMeditation(input));
      refreshUsage();
    },
    [refreshUsage],
  );

  const deleteMeditation = useCallback(
    (id: string) => {
      setMeditations(mindService.deleteMeditation(id));
      refreshUsage();
    },
    [refreshUsage],
  );

  const addStressActivity = useCallback(
    (title: string) => {
      setStressActivities(mindService.addStressActivity(title));
      refreshUsage();
    },
    [refreshUsage],
  );

  const updateStressActivityTitle = useCallback(
    (id: string, title: string) => {
      setStressActivities(mindService.updateStressActivityTitle(id, title));
      refreshUsage();
    },
    [refreshUsage],
  );

  const toggleStressActivityDate = useCallback(
    (id: string, date: LocalDateString) => {
      setStressActivities(mindService.toggleStressActivityDate(id, date));
      refreshUsage();
    },
    [refreshUsage],
  );

  const deleteStressActivity = useCallback(
    (id: string) => {
      setStressActivities(mindService.deleteStressActivity(id));
      refreshUsage();
    },
    [refreshUsage],
  );

  return {
    theme: settings.theme,
    weekStartDay: settings.weekStartDay,
    isAppLocked,
    moodLogs,
    journalEntries,
    meditations,
    stressActivities,
    upsertMoodLog,
    deleteMoodLog,
    upsertJournalEntry,
    deleteJournalEntry,
    addMeditation,
    deleteMeditation,
    addStressActivity,
    updateStressActivityTitle,
    toggleStressActivityDate,
    deleteStressActivity,
  };
}
