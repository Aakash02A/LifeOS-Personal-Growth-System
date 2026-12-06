import { addDays, format, parseISO, startOfWeek, subDays } from 'date-fns';
import { goalsArraySchema, habitLogsArraySchema, habitsArraySchema, routinesArraySchema, tasksArraySchema, weeklyReviewsArraySchema } from '../modules/discipline/schemas';
import type { Goal, Habit, HabitLog, Routine, Task, WeeklyReview } from '../modules/discipline/types';
import { bodyMetricsArraySchema, mealsArraySchema, sleepLogsArraySchema, waterLogsArraySchema, workoutsArraySchema } from '../modules/health/schemas';
import type { BodyMetric, MealEntry, SleepLog, WaterLog, Workout } from '../modules/health/types';
import { coursesArraySchema, learningGoalsArraySchema, readingItemsArraySchema, skillsArraySchema, studySessionsArraySchema } from '../modules/learn/schemas';
import type { Course, LearningGoal, ReadingItem, Skill, StudySession } from '../modules/learn/types';
import { journalEntriesArraySchema, meditationsArraySchema, moodLogsArraySchema, stressActivitiesArraySchema } from '../modules/mind/schemas';
import type { JournalEntry, MeditationSession, MoodLog, MoodScore, StressActivity } from '../modules/mind/types';
import { budgetsArraySchema, savingsGoalsArraySchema, transactionsArraySchema } from '../modules/money/schemas';
import type { Budget, SavingsGoal, Transaction } from '../modules/money/types';
import type { LocalDateString } from '../types/common';
import { getIsoTimestamp, getLocalDateString } from '../utils/date';
import { STORAGE_KEYS } from './keys';
import { collectionArraySchema, createDefaultSettings, settingsSchema } from './schemas';
import { storageClient, type StorageClient } from './storageClient';

const SAMPLE_UUID_PREFIX = '5a110000-0000-4000-8000-';

export function isSampleId(id: string): boolean {
  return id.startsWith(SAMPLE_UUID_PREFIX);
}

function makeSampleId(seq: number): string {
  return `${SAMPLE_UUID_PREFIX}${seq.toString(16).padStart(12, '0')}`;
}

function makeTimestamp(dateStr: LocalDateString, time = '09:00:00.000Z'): string {
  return `${dateStr}T${time}`;
}

export function hasSampleData(client: StorageClient = storageClient): boolean {
  const collectionKeys = [
    STORAGE_KEYS.TASKS,
    STORAGE_KEYS.HABITS,
    STORAGE_KEYS.WORKOUTS,
    STORAGE_KEYS.MOOD_LOGS,
    STORAGE_KEYS.TRANSACTIONS,
    STORAGE_KEYS.STUDY_SESSIONS,
  ];
  for (const key of collectionKeys) {
    const items = client.get(key, collectionArraySchema, []);
    if (items.some((item) => isSampleId(item.id))) {
      return true;
    }
  }
  const routines = client.get(STORAGE_KEYS.ROUTINES, routinesArraySchema, []);
  return routines.some((routine) => routine.items.some((item) => isSampleId(item.id)));
}

/**
 * Generates 365 days of realistic sample data across all five LifeOS pillars
 * ending on `referenceDate`, merged without overwriting unrelated user records.
 */
export function loadSampleData(
  client: StorageClient = storageClient,
  referenceDate: LocalDateString = getLocalDateString(),
): { recordsCreated: number } {
  // Replace any prior sample records cleanly before inserting fresh 1-year data
  clearSampleData(client);

  let seq = 1;
  const nextId = () => {
    const id = makeSampleId(seq);
    seq += 1;
    return id;
  };

  const refObj = parseISO(referenceDate);
  const settings = client.get(STORAGE_KEYS.SETTINGS, settingsSchema, createDefaultSettings());

  // 1. Habits
  const habitWaterId = nextId();
  const habitFocusId = nextId();
  const habitMoveId = nextId();
  const habitReflectId = nextId();

  const sampleHabits: Habit[] = [
    {
      id: habitWaterId,
      name: 'Morning Hydration (500 ml)',
      frequencyType: 'daily',
      weeklyTarget: 7,
      weekdays: [],
      createdAt: makeTimestamp(format(subDays(refObj, 364), 'yyyy-MM-dd')),
      updatedAt: makeTimestamp(referenceDate),
    },
    {
      id: habitFocusId,
      name: 'Deep Focus Block (45m)',
      frequencyType: 'specific_weekdays',
      weeklyTarget: 5,
      weekdays: [1, 2, 3, 4, 5],
      createdAt: makeTimestamp(format(subDays(refObj, 364), 'yyyy-MM-dd')),
      updatedAt: makeTimestamp(referenceDate),
    },
    {
      id: habitMoveId,
      name: 'Active Exercise',
      frequencyType: 'weekly_target',
      weeklyTarget: 4,
      weekdays: [],
      createdAt: makeTimestamp(format(subDays(refObj, 364), 'yyyy-MM-dd')),
      updatedAt: makeTimestamp(referenceDate),
    },
    {
      id: habitReflectId,
      name: 'Evening Shutdown & Review',
      frequencyType: 'daily',
      weeklyTarget: 7,
      weekdays: [],
      createdAt: makeTimestamp(format(subDays(refObj, 364), 'yyyy-MM-dd')),
      updatedAt: makeTimestamp(referenceDate),
    },
  ];

  // 2. Goals
  const goalHealthId = nextId();
  const goalLearnId = nextId();
  const goalMoneyId = nextId();

  const sampleGoals: Goal[] = [
    {
      id: goalHealthId,
      title: 'Run a Sub-50 Minute 10K',
      description: 'Build aerobic base and race-pace stamina over 12 weeks.',
      targetDate: format(addDays(refObj, 45), 'yyyy-MM-dd'),
      status: 'active',
      milestones: [
        { id: nextId(), title: 'Complete 4 weeks of base mileage', completed: true },
        { id: nextId(), title: 'Run 8K tempo under 41 minutes', completed: true },
        { id: nextId(), title: 'Race-pace 10K time trial', completed: false },
      ],
      createdAt: makeTimestamp(format(subDays(refObj, 60), 'yyyy-MM-dd')),
      updatedAt: makeTimestamp(referenceDate),
    },
    {
      id: goalLearnId,
      title: 'Finish Systems Architecture Curriculum',
      description: 'Complete distributed systems readings and build a local-first prototype.',
      targetDate: format(addDays(refObj, 24), 'yyyy-MM-dd'),
      status: 'active',
      milestones: [
        { id: nextId(), title: 'Complete distributed storage module', completed: true },
        { id: nextId(), title: 'Build local-first sync prototype', completed: false },
      ],
      createdAt: makeTimestamp(format(subDays(refObj, 45), 'yyyy-MM-dd')),
      updatedAt: makeTimestamp(referenceDate),
    },
    {
      id: goalMoneyId,
      title: 'Build 6-Month Emergency Reserve',
      description: 'Automate monthly transfers until the reserve covers 6 months of expenses.',
      targetDate: format(addDays(refObj, 90), 'yyyy-MM-dd'),
      status: 'active',
      milestones: [
        { id: nextId(), title: 'Reach 50% milestone', completed: true },
        { id: nextId(), title: 'Reach 75% milestone', completed: true },
        { id: nextId(), title: 'Fund full 6 months', completed: false },
      ],
      createdAt: makeTimestamp(format(subDays(refObj, 180), 'yyyy-MM-dd')),
      updatedAt: makeTimestamp(referenceDate),
    },
  ];

  // 3. Learning goals, skills, courses, reading items
  const learnGoalId = nextId();
  const sampleLearningGoals: LearningGoal[] = [
    {
      id: learnGoalId,
      title: 'Master TypeScript & Local-First Web Architecture',
      reason: 'Build fast, resilient software that respects user privacy.',
      targetDate: format(addDays(refObj, 60), 'yyyy-MM-dd'),
      completed: false,
      createdAt: makeTimestamp(format(subDays(refObj, 120), 'yyyy-MM-dd')),
      updatedAt: makeTimestamp(referenceDate),
    },
  ];

  const skillTsId = nextId();
  const skillSysId = nextId();
  const skillWritingId = nextId();
  const sampleSkills: Skill[] = [
    {
      id: skillTsId,
      name: 'TypeScript & Zod Modeling',
      level: 4,
      learningGoalId: learnGoalId,
      createdAt: makeTimestamp(format(subDays(refObj, 120), 'yyyy-MM-dd')),
      updatedAt: makeTimestamp(referenceDate),
    },
    {
      id: skillSysId,
      name: 'Distributed Systems Design',
      level: 3,
      learningGoalId: learnGoalId,
      createdAt: makeTimestamp(format(subDays(refObj, 90), 'yyyy-MM-dd')),
      updatedAt: makeTimestamp(referenceDate),
    },
    {
      id: skillWritingId,
      name: 'Technical Writing',
      level: 4,
      learningGoalId: null,
      createdAt: makeTimestamp(format(subDays(refObj, 200), 'yyyy-MM-dd')),
      updatedAt: makeTimestamp(referenceDate),
    },
  ];

  const courseArchId = nextId();
  const coursePerfId = nextId();
  const sampleCourses: Course[] = [
    {
      id: courseArchId,
      name: 'Designing Data-Intensive Apps',
      provider: 'Self-Paced Study',
      totalLessons: 24,
      completedLessons: 18,
      status: 'in_progress',
      createdAt: makeTimestamp(format(subDays(refObj, 90), 'yyyy-MM-dd')),
      updatedAt: makeTimestamp(referenceDate),
    },
    {
      id: coursePerfId,
      name: 'Web Accessibility & Performance',
      provider: 'Frontend Masters',
      totalLessons: 14,
      completedLessons: 14,
      status: 'completed',
      createdAt: makeTimestamp(format(subDays(refObj, 160), 'yyyy-MM-dd')),
      updatedAt: makeTimestamp(format(subDays(refObj, 40), 'yyyy-MM-dd')),
    },
  ];

  const finishedBook1Date = format(subDays(refObj, 120), 'yyyy-MM-dd');
  const finishedBook2Date = format(subDays(refObj, 45), 'yyyy-MM-dd');
  const sampleReading: ReadingItem[] = [
    {
      id: nextId(),
      title: 'Atomic Habits',
      author: 'James Clear',
      totalPages: 320,
      pagesRead: 320,
      status: 'finished',
      rating: 5,
      notes: 'Small daily systems compound dramatically.',
      finishedDate: finishedBook1Date,
      readDates: [format(subDays(refObj, 125), 'yyyy-MM-dd'), finishedBook1Date],
      createdAt: makeTimestamp(format(subDays(refObj, 240), 'yyyy-MM-dd')),
      updatedAt: makeTimestamp(finishedBook1Date),
    },
    {
      id: nextId(),
      title: 'Deep Work',
      author: 'Cal Newport',
      totalPages: 296,
      pagesRead: 296,
      status: 'finished',
      rating: 5,
      notes: 'Protected morning blocks doubled output.',
      finishedDate: finishedBook2Date,
      readDates: [format(subDays(refObj, 48), 'yyyy-MM-dd'), finishedBook2Date],
      createdAt: makeTimestamp(format(subDays(refObj, 100), 'yyyy-MM-dd')),
      updatedAt: makeTimestamp(finishedBook2Date),
    },
    {
      id: nextId(),
      title: 'The Psychology of Money',
      author: 'Morgan Housel',
      totalPages: 256,
      pagesRead: 164,
      status: 'reading',
      rating: null,
      notes: 'Focus on savings rate and room for error.',
      finishedDate: null,
      readDates: [
        format(subDays(refObj, 3), 'yyyy-MM-dd'),
        format(subDays(refObj, 1), 'yyyy-MM-dd'),
        referenceDate,
      ],
      createdAt: makeTimestamp(format(subDays(refObj, 28), 'yyyy-MM-dd')),
      updatedAt: makeTimestamp(referenceDate),
    },
  ];

  // 4. Daily / Periodic collections over 365 days
  const habitLogs: HabitLog[] = [];
  const tasks: Task[] = [];
  const workouts: Workout[] = [];
  const meals: MealEntry[] = [];
  const waterLogs: WaterLog[] = [];
  const sleepLogs: SleepLog[] = [];
  const bodyMetrics: BodyMetric[] = [];
  const moodLogs: MoodLog[] = [];
  const journalEntries: JournalEntry[] = [];
  const meditations: MeditationSession[] = [];
  const studySessions: StudySession[] = [];
  const transactions: Transaction[] = [];

  const seenMonths = new Set<string>();
  const journalTitles = [
    'Steady momentum on weekly goals',
    'Clear head after morning run',
    'Reflections on energy and focus',
    'Good balance between work and rest',
    'Resetting priorities for the week ahead',
  ];
  const stressCompletedDates: LocalDateString[] = [];

  for (let offset = 364; offset >= 0; offset -= 1) {
    const dayObj = subDays(refObj, offset);
    const dateStr = format(dayObj, 'yyyy-MM-dd');
    const dayOfWeek = dayObj.getDay();
    const monthStr = dateStr.slice(0, 7);
    const ts = makeTimestamp(dateStr, '20:00:00.000Z');

    // Habits (~78% completion)
    if ((offset * 7 + 3) % 10 !== 0) {
      habitLogs.push({ id: nextId(), habitId: habitWaterId, date: dateStr, completed: true, createdAt: ts, updatedAt: ts });
    }
    if (dayOfWeek >= 1 && dayOfWeek <= 5 && (offset + 1) % 6 !== 0) {
      habitLogs.push({ id: nextId(), habitId: habitFocusId, date: dateStr, completed: true, createdAt: ts, updatedAt: ts });
    }
    if (dayOfWeek === 1 || dayOfWeek === 3 || dayOfWeek === 5 || dayOfWeek === 6) {
      if ((offset + 2) % 7 !== 0) {
        habitLogs.push({ id: nextId(), habitId: habitMoveId, date: dateStr, completed: true, createdAt: ts, updatedAt: ts });
      }
    }
    if ((offset * 3 + 1) % 5 !== 0) {
      habitLogs.push({ id: nextId(), habitId: habitReflectId, date: dateStr, completed: true, createdAt: ts, updatedAt: ts });
    }

    // Tasks: 1-2 tasks every 2 days, plus 3 tasks today
    if (offset === 0) {
      tasks.push(
        { id: nextId(), title: 'Review weekly pillar trends', priority: 'high', dueDate: dateStr, status: 'done', goalId: goalLearnId, createdAt: ts, updatedAt: ts },
        { id: nextId(), title: 'Prepare meal prep list for the week', priority: 'medium', dueDate: dateStr, status: 'done', goalId: goalHealthId, createdAt: ts, updatedAt: ts },
        { id: nextId(), title: 'Complete 30-min reading block', priority: 'medium', dueDate: dateStr, status: 'todo', goalId: goalLearnId, createdAt: ts, updatedAt: ts },
      );
    } else if (offset % 2 === 0) {
      tasks.push({
        id: nextId(),
        title: offset % 4 === 0 ? 'Ship sprint deliverable' : 'Clear inbox & review calendar',
        priority: offset % 6 === 0 ? 'high' : 'medium',
        dueDate: dateStr,
        status: offset % 7 === 0 ? 'todo' : 'done',
        goalId: offset % 4 === 0 ? goalLearnId : null,
        createdAt: ts,
        updatedAt: ts,
      });
    }

    // Workouts (~3.5x per week)
    if (dayOfWeek === 1 || dayOfWeek === 3 || dayOfWeek === 5 || (dayOfWeek === 6 && offset % 2 === 0)) {
      const isStrength = dayOfWeek === 1 || dayOfWeek === 5;
      workouts.push({
        id: nextId(),
        date: dateStr,
        type: isStrength ? 'strength' : 'cardio',
        durationMinutes: isStrength ? 50 : 35,
        exercises: isStrength
          ? [
              { id: nextId(), name: 'Barbell Squat', sets: 4, reps: 6, weightKg: 85 + Math.floor((364 - offset) / 45) * 2.5 },
              { id: nextId(), name: 'Bench Press', sets: 4, reps: 8, weightKg: 65 + Math.floor((364 - offset) / 60) * 2.5 },
            ]
          : [],
        notes: isStrength ? 'Solid progressive overload session' : 'Zone 2 endurance run',
        createdAt: ts,
        updatedAt: ts,
      });
    }

    // Meals (2 per day)
    meals.push(
      {
        id: nextId(),
        date: dateStr,
        name: offset % 2 === 0 ? 'Oatmeal, berries & Greek yogurt' : 'Eggs, avocado & sourdough',
        mealType: 'breakfast',
        calories: 520,
        proteinG: 32,
        carbsG: 54,
        fatG: 18,
        createdAt: ts,
        updatedAt: ts,
      },
      {
        id: nextId(),
        date: dateStr,
        name: offset % 3 === 0 ? 'Grilled salmon, quinoa & greens' : 'Chicken grain bowl with vegetables',
        mealType: 'dinner',
        calories: 780,
        proteinG: 52,
        carbsG: 68,
        fatG: 26,
        createdAt: ts,
        updatedAt: ts,
      },
    );

    // Water logs
    waterLogs.push({
      id: nextId(),
      date: dateStr,
      amountMl: offset % 5 === 0 ? 2000 : 2600,
      createdAt: ts,
      updatedAt: ts,
    });

    // Sleep logs (missing 1 out of every 14 days for realism)
    if (offset % 14 !== 6) {
      const goodSleep = offset % 4 !== 0;
      sleepLogs.push({
        id: nextId(),
        date: dateStr,
        bedtime: goodSleep ? '22:45' : '23:45',
        wakeTime: '06:55',
        durationMinutes: goodSleep ? 490 : 430,
        quality: goodSleep ? 4 : 3,
        createdAt: ts,
        updatedAt: ts,
      });
    }

    // Body metrics weekly
    if (offset % 7 === 0) {
      const weeksProgressed = Math.floor((364 - offset) / 7);
      bodyMetrics.push({
        id: nextId(),
        date: dateStr,
        weightKg: Number((76.5 - weeksProgressed * 0.08).toFixed(1)),
        waistCm: Number((84.0 - weeksProgressed * 0.06).toFixed(1)),
        chestCm: null,
        armsCm: null,
        notes: '',
        createdAt: ts,
        updatedAt: ts,
      });
    }

    // Mood logs (~90% of days)
    if (offset % 9 !== 4) {
      const score = (((offset * 3 + 2) % 3) + 3) as MoodScore; // 3..5 range
      moodLogs.push({
        id: nextId(),
        date: dateStr,
        score,
        tags: score >= 4 ? ['productive', 'calm'] : ['tired'],
        note: '',
        createdAt: ts,
        updatedAt: ts,
      });
    }

    // Journal (~every 4 days + today)
    if (offset === 0 || offset % 4 === 0) {
      journalEntries.push({
        id: nextId(),
        date: dateStr,
        title: journalTitles[offset % journalTitles.length],
        body: 'Kept priorities clear today, protected deep focus time, and took a short walk in the afternoon to reset energy.',
        tags: offset % 2 === 0 ? ['clarity', 'routine'] : ['gratitude'],
        createdAt: ts,
        updatedAt: ts,
      });
    }

    // Meditations (~55% of days + today)
    if (offset === 0 || offset % 2 === 0 || offset % 5 === 0) {
      meditations.push({
        id: nextId(),
        date: dateStr,
        durationMinutes: offset % 3 === 0 ? 15 : 10,
        mode: 'timer',
        notes: 'Box breathing and body scan',
        createdAt: ts,
        updatedAt: ts,
      });
    }

    if (offset % 3 === 0) {
      stressCompletedDates.push(dateStr);
    }

    // Study sessions (~4x per week + today)
    if (offset === 0 || dayOfWeek === 1 || dayOfWeek === 2 || dayOfWeek === 4 || dayOfWeek === 6) {
      studySessions.push({
        id: nextId(),
        date: dateStr,
        durationMinutes: offset % 3 === 0 ? 60 : 40,
        mode: 'timer',
        skillId: offset % 2 === 0 ? skillTsId : skillSysId,
        courseId: courseArchId,
        notes: 'Worked through module notes and implementation exercises',
        createdAt: ts,
        updatedAt: ts,
      });
    }

    // Monthly Salary & Rent + regular expenses
    if (!seenMonths.has(monthStr)) {
      seenMonths.add(monthStr);
      const firstOfMonth = `${monthStr}-01`;
      transactions.push(
        {
          id: nextId(),
          type: 'income',
          amountCents: 540000,
          category: 'Salary',
          date: firstOfMonth,
          note: 'Monthly salary deposit',
          createdAt: makeTimestamp(firstOfMonth),
          updatedAt: makeTimestamp(firstOfMonth),
        },
        {
          id: nextId(),
          type: 'expense',
          amountCents: 165000,
          category: 'Rent',
          date: firstOfMonth,
          note: 'Apartment rent',
          createdAt: makeTimestamp(firstOfMonth),
          updatedAt: makeTimestamp(firstOfMonth),
        },
        {
          id: nextId(),
          type: 'expense',
          amountCents: 18500,
          category: 'Bills',
          date: `${monthStr}-05` <= referenceDate ? `${monthStr}-05` : firstOfMonth,
          note: 'Utilities & internet',
          createdAt: makeTimestamp(firstOfMonth),
          updatedAt: makeTimestamp(firstOfMonth),
        },
      );
    }

    // Daily / frequent expenses
    if (offset === 0 || offset % 2 === 1) {
      transactions.push({
        id: nextId(),
        type: 'expense',
        amountCents: offset % 3 === 0 ? 2450 : 1480,
        category: offset % 4 === 0 ? 'Transport' : 'Food',
        date: dateStr,
        note: offset % 4 === 0 ? 'Transit & commute' : 'Groceries & lunch',
        createdAt: ts,
        updatedAt: ts,
      });
    }
    if (offset % 9 === 0) {
      transactions.push({
        id: nextId(),
        type: 'expense',
        amountCents: 3800,
        category: offset % 18 === 0 ? 'Health' : 'Fun',
        date: dateStr,
        note: offset % 18 === 0 ? 'Supplements / gym' : 'Weekend coffee & cinema',
        createdAt: ts,
        updatedAt: ts,
      });
    }
  }

  // Upcoming tasks for next 3 days
  for (let future = 1; future <= 3; future += 1) {
    const fDate = format(addDays(refObj, future), 'yyyy-MM-dd');
    const fTs = makeTimestamp(referenceDate);
    tasks.push({
      id: nextId(),
      title:
        future === 1
          ? 'Book annual health checkup'
          : future === 2
            ? 'Reconcile monthly category budgets'
            : 'Outline next systems design chapter',
      priority: future === 2 ? 'high' : 'medium',
      dueDate: fDate,
      status: 'todo',
      goalId: future === 3 ? goalLearnId : null,
      createdAt: fTs,
      updatedAt: fTs,
    });
  }

  // Weekly reviews for past 52 weeks
  const weeklyReviews: WeeklyReview[] = [];
  const weekStartsOn = settings.weekStartDay === 'monday' ? 1 : 0;
  const currentWeekStartObj = startOfWeek(refObj, { weekStartsOn });
  for (let w = 1; w <= 52; w += 1) {
    const wkStart = format(subDays(currentWeekStartObj, w * 7), 'yyyy-MM-dd');
    const wkTs = makeTimestamp(wkStart, '21:00:00.000Z');
    weeklyReviews.push({
      id: nextId(),
      weekStartDate: wkStart,
      wins: 'Stayed consistent with morning hydration and workouts.',
      lessons: 'Protecting deep work before checking messages improved completion.',
      changes: 'Aim for earlier lights-out on weeknights.',
      ratings: {
        health: 4,
        mind: 4,
        learn: w % 3 === 0 ? 5 : 4,
        money: 4,
        discipline: w % 4 === 0 ? 5 : 4,
      },
      createdAt: wkTs,
      updatedAt: wkTs,
    });
  }

  // Budgets for current month & previous month
  const currentMonth = referenceDate.slice(0, 7);
  const sampleBudgets: Budget[] = [
    { id: nextId(), category: 'Food', month: currentMonth, limitCents: 60000, createdAt: makeTimestamp(referenceDate), updatedAt: makeTimestamp(referenceDate) },
    { id: nextId(), category: 'Rent', month: currentMonth, limitCents: 170000, createdAt: makeTimestamp(referenceDate), updatedAt: makeTimestamp(referenceDate) },
    { id: nextId(), category: 'Transport', month: currentMonth, limitCents: 20000, createdAt: makeTimestamp(referenceDate), updatedAt: makeTimestamp(referenceDate) },
    { id: nextId(), category: 'Fun', month: currentMonth, limitCents: 25000, createdAt: makeTimestamp(referenceDate), updatedAt: makeTimestamp(referenceDate) },
  ];

  // Savings goals
  const contribDate1 = format(subDays(refObj, 35), 'yyyy-MM-dd');
  const contribDate2 = format(subDays(refObj, 5), 'yyyy-MM-dd');
  const sampleSavingsGoals: SavingsGoal[] = [
    {
      id: nextId(),
      title: 'Emergency Reserve',
      targetCents: 1500000,
      currentCents: 1120000,
      deadline: format(addDays(refObj, 120), 'yyyy-MM-dd'),
      contributions: [
        {
          id: nextId(),
          amountCents: 120000,
          date: contribDate1,
          note: 'Monthly transfer',
          createdAt: makeTimestamp(contribDate1),
        },
        {
          id: nextId(),
          amountCents: 120000,
          date: contribDate2,
          note: 'Monthly transfer',
          createdAt: makeTimestamp(contribDate2),
        },
      ],
      createdAt: makeTimestamp(format(subDays(refObj, 240), 'yyyy-MM-dd')),
      updatedAt: makeTimestamp(referenceDate),
    },
  ];

  // Routines (append sample items into morning & evening routines)
  const sampleMorningItems: Routine['items'] = [
    { id: nextId(), title: 'Drink 500 ml water', order: 0 },
    { id: nextId(), title: '10 min sunlight & stretching', order: 1 },
    { id: nextId(), title: 'Review top 3 priorities', order: 2 },
  ];
  const sampleEveningItems: Routine['items'] = [
    { id: nextId(), title: 'Log daily mood & spending', order: 0 },
    { id: nextId(), title: 'Read 20 pages before sleep', order: 1 },
  ];

  const existingRoutines = client.get(STORAGE_KEYS.ROUTINES, routinesArraySchema, []);
  const nowIso = getIsoTimestamp();
  const upsertRoutinePeriod = (
    period: 'morning' | 'evening',
    itemsToAdd: Routine['items'],
  ): Routine => {
    const existing = existingRoutines.find((r) => r.period === period);
    const completedForToday =
      period === 'morning' ? [itemsToAdd[0].id, itemsToAdd[1].id] : [];
    if (existing) {
      const startOrder = existing.items.length;
      const existingCompleted =
        existing.lastCompletedDate === referenceDate ? existing.completedItemIdsForDate : [];
      return {
        ...existing,
        items: [
          ...existing.items,
          ...itemsToAdd.map((item, idx) => ({ ...item, order: startOrder + idx })),
        ],
        lastCompletedDate:
          period === 'morning' ? referenceDate : existing.lastCompletedDate,
        completedItemIdsForDate:
          period === 'morning'
            ? [...existingCompleted, ...completedForToday]
            : existing.completedItemIdsForDate,
        updatedAt: nowIso,
      };
    }
    return {
      id: nextId(),
      name: period === 'morning' ? 'Morning Routine' : 'Evening Routine',
      period,
      items: itemsToAdd,
      lastCompletedDate: period === 'morning' ? referenceDate : null,
      completedItemIdsForDate: completedForToday,
      createdAt: nowIso,
      updatedAt: nowIso,
    };
  };
  const nextRoutines = [
    upsertRoutinePeriod('morning', sampleMorningItems),
    upsertRoutinePeriod('evening', sampleEveningItems),
  ];

  // Stress activities
  const sampleStressActivities: StressActivity[] = [
    {
      id: nextId(),
      title: '15-min walk outside',
      completedDates: stressCompletedDates.slice(0, 40),
      createdAt: makeTimestamp(format(subDays(refObj, 120), 'yyyy-MM-dd')),
      updatedAt: makeTimestamp(referenceDate),
    },
    {
      id: nextId(),
      title: '4-7-8 breathing exercise',
      completedDates: stressCompletedDates.slice(0, 25),
      createdAt: makeTimestamp(format(subDays(refObj, 120), 'yyyy-MM-dd')),
      updatedAt: makeTimestamp(referenceDate),
    },
  ];

  // Merge with any existing user-created records across collections
  const appendToCollection = <T>(
    key: (typeof STORAGE_KEYS)[keyof typeof STORAGE_KEYS],
    schema: Parameters<StorageClient['get']>[1],
    items: T[],
  ) => {
    const existing = client.get(key, schema, []) as T[];
    client.set(key, schema, [...existing, ...items]);
  };

  appendToCollection(STORAGE_KEYS.HABITS, habitsArraySchema, sampleHabits);
  appendToCollection(STORAGE_KEYS.HABIT_LOGS, habitLogsArraySchema, habitLogs);
  appendToCollection(STORAGE_KEYS.TASKS, tasksArraySchema, tasks);
  appendToCollection(STORAGE_KEYS.GOALS, goalsArraySchema, sampleGoals);
  appendToCollection(STORAGE_KEYS.WEEKLY_REVIEWS, weeklyReviewsArraySchema, weeklyReviews);
  client.set(STORAGE_KEYS.ROUTINES, routinesArraySchema, nextRoutines);

  appendToCollection(STORAGE_KEYS.WORKOUTS, workoutsArraySchema, workouts);
  appendToCollection(STORAGE_KEYS.MEALS, mealsArraySchema, meals);
  appendToCollection(STORAGE_KEYS.WATER_LOGS, waterLogsArraySchema, waterLogs);
  appendToCollection(STORAGE_KEYS.SLEEP_LOGS, sleepLogsArraySchema, sleepLogs);
  appendToCollection(STORAGE_KEYS.BODY_METRICS, bodyMetricsArraySchema, bodyMetrics);

  appendToCollection(STORAGE_KEYS.MOOD_LOGS, moodLogsArraySchema, moodLogs);
  appendToCollection(STORAGE_KEYS.JOURNAL_ENTRIES, journalEntriesArraySchema, journalEntries);
  appendToCollection(STORAGE_KEYS.MEDITATIONS, meditationsArraySchema, meditations);
  appendToCollection(STORAGE_KEYS.STRESS_ACTIVITIES, stressActivitiesArraySchema, sampleStressActivities);

  appendToCollection(STORAGE_KEYS.LEARNING_GOALS, learningGoalsArraySchema, sampleLearningGoals);
  appendToCollection(STORAGE_KEYS.SKILLS, skillsArraySchema, sampleSkills);
  appendToCollection(STORAGE_KEYS.COURSES, coursesArraySchema, sampleCourses);
  appendToCollection(STORAGE_KEYS.READING_ITEMS, readingItemsArraySchema, sampleReading);
  appendToCollection(STORAGE_KEYS.STUDY_SESSIONS, studySessionsArraySchema, studySessions);

  appendToCollection(STORAGE_KEYS.TRANSACTIONS, transactionsArraySchema, transactions);
  appendToCollection(STORAGE_KEYS.BUDGETS, budgetsArraySchema, sampleBudgets);
  appendToCollection(STORAGE_KEYS.SAVINGS_GOALS, savingsGoalsArraySchema, sampleSavingsGoals);

  const recordsCreated =
    sampleHabits.length +
    habitLogs.length +
    tasks.length +
    sampleGoals.length +
    weeklyReviews.length +
    sampleMorningItems.length +
    sampleEveningItems.length +
    workouts.length +
    meals.length +
    waterLogs.length +
    sleepLogs.length +
    bodyMetrics.length +
    moodLogs.length +
    journalEntries.length +
    meditations.length +
    sampleStressActivities.length +
    sampleLearningGoals.length +
    sampleSkills.length +
    sampleCourses.length +
    sampleReading.length +
    studySessions.length +
    transactions.length +
    sampleBudgets.length +
    sampleSavingsGoals.length;

  return { recordsCreated };
}

/**
 * Removes all records generated by `loadSampleData` while leaving user-created records intact.
 */
export function clearSampleData(client: StorageClient = storageClient): void {
  const collectionDescriptors = [
    { key: STORAGE_KEYS.TASKS, schema: tasksArraySchema },
    { key: STORAGE_KEYS.HABITS, schema: habitsArraySchema },
    { key: STORAGE_KEYS.HABIT_LOGS, schema: habitLogsArraySchema },
    { key: STORAGE_KEYS.GOALS, schema: goalsArraySchema },
    { key: STORAGE_KEYS.WEEKLY_REVIEWS, schema: weeklyReviewsArraySchema },
    { key: STORAGE_KEYS.WORKOUTS, schema: workoutsArraySchema },
    { key: STORAGE_KEYS.MEALS, schema: mealsArraySchema },
    { key: STORAGE_KEYS.WATER_LOGS, schema: waterLogsArraySchema },
    { key: STORAGE_KEYS.SLEEP_LOGS, schema: sleepLogsArraySchema },
    { key: STORAGE_KEYS.BODY_METRICS, schema: bodyMetricsArraySchema },
    { key: STORAGE_KEYS.MOOD_LOGS, schema: moodLogsArraySchema },
    { key: STORAGE_KEYS.JOURNAL_ENTRIES, schema: journalEntriesArraySchema },
    { key: STORAGE_KEYS.MEDITATIONS, schema: meditationsArraySchema },
    { key: STORAGE_KEYS.STRESS_ACTIVITIES, schema: stressActivitiesArraySchema },
    { key: STORAGE_KEYS.LEARNING_GOALS, schema: learningGoalsArraySchema },
    { key: STORAGE_KEYS.SKILLS, schema: skillsArraySchema },
    { key: STORAGE_KEYS.COURSES, schema: coursesArraySchema },
    { key: STORAGE_KEYS.READING_ITEMS, schema: readingItemsArraySchema },
    { key: STORAGE_KEYS.STUDY_SESSIONS, schema: studySessionsArraySchema },
    { key: STORAGE_KEYS.TRANSACTIONS, schema: transactionsArraySchema },
    { key: STORAGE_KEYS.BUDGETS, schema: budgetsArraySchema },
    { key: STORAGE_KEYS.SAVINGS_GOALS, schema: savingsGoalsArraySchema },
  ] as const;

  for (const { key, schema } of collectionDescriptors) {
    if (!client.hasKey(key)) continue;
    const current = client.get(key, schema as never, []) as Array<{ id: string }>;
    const filtered = current.filter((item) => !isSampleId(item.id));
    if (filtered.length !== current.length) {
      client.set(key, schema as never, filtered as never);
    }
  }

  if (client.hasKey(STORAGE_KEYS.ROUTINES)) {
    const routines = client.get(STORAGE_KEYS.ROUTINES, routinesArraySchema, []);
    const cleanedRoutines = routines.map((routine) => {
      const remainingItems = routine.items
        .filter((item) => !isSampleId(item.id))
        .map((item, idx) => ({ ...item, order: idx }));
      const remainingIds = new Set(remainingItems.map((item) => item.id));
      return {
        ...routine,
        items: remainingItems,
        completedItemIdsForDate: routine.completedItemIdsForDate.filter((id) =>
          remainingIds.has(id),
        ),
      };
    });
    client.set(STORAGE_KEYS.ROUTINES, routinesArraySchema, cleanedRoutines);
  }
}
