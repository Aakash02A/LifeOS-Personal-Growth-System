import { STORAGE_KEYS, storageClient } from '../../../storage';
import type { LocalDateString } from '../../../types/common';
import { getIsoTimestamp } from '../../../utils/date';
import { generateId } from '../../../utils/id';
import {
  journalEntriesArraySchema,
  meditationsArraySchema,
  moodLogsArraySchema,
  stressActivitiesArraySchema,
} from '../schemas';
import type {
  JournalEntry,
  MeditationMode,
  MeditationSession,
  MoodLog,
  MoodScore,
  StressActivity,
} from '../types';

export interface UpsertMoodInput {
  date: LocalDateString;
  score: MoodScore;
  tags: string[];
  note: string;
}

export interface UpsertJournalInput {
  id?: string;
  date: LocalDateString;
  title: string;
  body: string;
  tags: string[];
}

export interface CreateMeditationInput {
  date: LocalDateString;
  durationMinutes: number;
  mode: MeditationMode;
  notes: string;
}

const DEFAULT_COPING_TITLES = [
  'Deep breathing (4-7-8)',
  '10-minute walk outside',
  'Neck & shoulder stretching',
];

function normalizeTags(tags: string[]): string[] {
  const seen = new Set<string>();
  const cleaned: string[] = [];
  for (const raw of tags) {
    const tag = raw.trim().toLowerCase();
    if (!tag || seen.has(tag)) continue;
    seen.add(tag);
    cleaned.push(tag.slice(0, 32));
    if (cleaned.length >= 12) break;
  }
  return cleaned;
}

function sortMoods(list: MoodLog[]): MoodLog[] {
  return [...list].sort((a, b) => b.date.localeCompare(a.date));
}

function sortJournal(list: JournalEntry[]): JournalEntry[] {
  return [...list].sort((a, b) => {
    if (a.date !== b.date) return b.date.localeCompare(a.date);
    return b.createdAt.localeCompare(a.createdAt);
  });
}

function sortMeditations(list: MeditationSession[]): MeditationSession[] {
  return [...list].sort((a, b) => {
    if (a.date !== b.date) return b.date.localeCompare(a.date);
    return b.createdAt.localeCompare(a.createdAt);
  });
}

export const mindService = {
  // --- Mood Logs (one editable entry per day) ---
  getMoodLogs(): MoodLog[] {
    return sortMoods(
      storageClient.get(STORAGE_KEYS.MOOD_LOGS, moodLogsArraySchema, []),
    );
  },

  upsertMoodLog(input: UpsertMoodInput): MoodLog[] {
    const now = getIsoTimestamp();
    const cleanedTags = normalizeTags(input.tags);
    const cleanedNote = input.note.trim();

    const updated = storageClient.update(
      STORAGE_KEYS.MOOD_LOGS,
      moodLogsArraySchema,
      [],
      (prev) => {
        const existingIndex = prev.findIndex((item) => item.date === input.date);
        if (existingIndex >= 0) {
          const existing = prev[existingIndex];
          return prev.map((item, idx) =>
            idx === existingIndex
              ? {
                  ...existing,
                  score: input.score,
                  tags: cleanedTags,
                  note: cleanedNote,
                  updatedAt: now,
                }
              : item,
          );
        }

        const entry: MoodLog = {
          id: generateId(),
          date: input.date,
          score: input.score,
          tags: cleanedTags,
          note: cleanedNote,
          createdAt: now,
          updatedAt: now,
        };
        return [entry, ...prev];
      },
    );

    return sortMoods(updated);
  },

  deleteMoodLog(id: string): MoodLog[] {
    return sortMoods(
      storageClient.update(STORAGE_KEYS.MOOD_LOGS, moodLogsArraySchema, [], (prev) =>
        prev.filter((m) => m.id !== id),
      ),
    );
  },

  // --- Journal Entries ---
  getJournalEntries(): JournalEntry[] {
    return sortJournal(
      storageClient.get(STORAGE_KEYS.JOURNAL_ENTRIES, journalEntriesArraySchema, []),
    );
  },

  upsertJournalEntry(input: UpsertJournalInput): JournalEntry[] {
    const now = getIsoTimestamp();
    const cleanedTags = normalizeTags(input.tags);
    const updated = storageClient.update(
      STORAGE_KEYS.JOURNAL_ENTRIES,
      journalEntriesArraySchema,
      [],
      (prev) => {
        if (input.id) {
          const exists = prev.some((e) => e.id === input.id);
          if (exists) {
            return prev.map((entry) =>
              entry.id === input.id
                ? {
                    ...entry,
                    date: input.date,
                    title: input.title.trim(),
                    body: input.body.trim(),
                    tags: cleanedTags,
                    updatedAt: now,
                  }
                : entry,
            );
          }
        }

        const created: JournalEntry = {
          id: generateId(),
          date: input.date,
          title: input.title.trim(),
          body: input.body.trim(),
          tags: cleanedTags,
          createdAt: now,
          updatedAt: now,
        };
        return [created, ...prev];
      },
    );

    return sortJournal(updated);
  },

  deleteJournalEntry(id: string): JournalEntry[] {
    return sortJournal(
      storageClient.update(
        STORAGE_KEYS.JOURNAL_ENTRIES,
        journalEntriesArraySchema,
        [],
        (prev) => prev.filter((e) => e.id !== id),
      ),
    );
  },

  // --- Meditation Sessions ---
  getMeditations(): MeditationSession[] {
    return sortMeditations(
      storageClient.get(STORAGE_KEYS.MEDITATIONS, meditationsArraySchema, []),
    );
  },

  addMeditation(input: CreateMeditationInput): MeditationSession[] {
    const now = getIsoTimestamp();
    const session: MeditationSession = {
      id: generateId(),
      date: input.date,
      durationMinutes: Math.max(1, Math.min(600, Math.round(input.durationMinutes))),
      mode: input.mode,
      notes: input.notes.trim(),
      createdAt: now,
      updatedAt: now,
    };

    return sortMeditations(
      storageClient.update(STORAGE_KEYS.MEDITATIONS, meditationsArraySchema, [], (prev) => [
        session,
        ...prev,
      ]),
    );
  },

  deleteMeditation(id: string): MeditationSession[] {
    return sortMeditations(
      storageClient.update(STORAGE_KEYS.MEDITATIONS, meditationsArraySchema, [], (prev) =>
        prev.filter((s) => s.id !== id),
      ),
    );
  },

  // --- Stress Coping Activities ---
  getStressActivities(): StressActivity[] {
    if (!storageClient.hasKey(STORAGE_KEYS.STRESS_ACTIVITIES)) {
      const now = getIsoTimestamp();
      const seeded: StressActivity[] = DEFAULT_COPING_TITLES.map((title) => ({
        id: generateId(),
        title,
        completedDates: [],
        createdAt: now,
        updatedAt: now,
      }));
      return storageClient.set(
        STORAGE_KEYS.STRESS_ACTIVITIES,
        stressActivitiesArraySchema,
        seeded,
      );
    }

    return storageClient.get(
      STORAGE_KEYS.STRESS_ACTIVITIES,
      stressActivitiesArraySchema,
      [],
    );
  },

  addStressActivity(title: string): StressActivity[] {
    const now = getIsoTimestamp();
    const activity: StressActivity = {
      id: generateId(),
      title: title.trim(),
      completedDates: [],
      createdAt: now,
      updatedAt: now,
    };
    return storageClient.update(
      STORAGE_KEYS.STRESS_ACTIVITIES,
      stressActivitiesArraySchema,
      [],
      (prev) => [...prev, activity],
    );
  },

  updateStressActivityTitle(id: string, title: string): StressActivity[] {
    const now = getIsoTimestamp();
    const trimmed = title.trim();
    if (!trimmed) return this.getStressActivities();

    return storageClient.update(
      STORAGE_KEYS.STRESS_ACTIVITIES,
      stressActivitiesArraySchema,
      [],
      (prev) =>
        prev.map((item) =>
          item.id === id ? { ...item, title: trimmed, updatedAt: now } : item,
        ),
    );
  },

  toggleStressActivityDate(id: string, date: LocalDateString): StressActivity[] {
    const now = getIsoTimestamp();
    return storageClient.update(
      STORAGE_KEYS.STRESS_ACTIVITIES,
      stressActivitiesArraySchema,
      [],
      (prev) =>
        prev.map((item) => {
          if (item.id !== id) return item;
          const exists = item.completedDates.includes(date);
          const nextDates = exists
            ? item.completedDates.filter((d) => d !== date)
            : [...item.completedDates, date].sort((a, b) => b.localeCompare(a));
          return {
            ...item,
            completedDates: nextDates,
            updatedAt: now,
          };
        }),
    );
  },

  deleteStressActivity(id: string): StressActivity[] {
    return storageClient.update(
      STORAGE_KEYS.STRESS_ACTIVITIES,
      stressActivitiesArraySchema,
      [],
      (prev) => prev.filter((item) => item.id !== id),
    );
  },
};
