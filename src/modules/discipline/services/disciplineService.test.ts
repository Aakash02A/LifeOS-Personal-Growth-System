import { describe, expect, it } from 'vitest';
import type { Goal, Task } from '../types';
import {
  computeGoalProgress,
  filterTasks,
  getWeekStartDate,
} from './disciplineService';

const TS = '2026-12-06T09:00:00.000Z';

describe('disciplineService pure logic', () => {
  it('computes week start date respecting monday and sunday start preferences', () => {
    // 2026-12-06 is a Sunday
    const sunday = new Date('2026-12-06T12:00:00');
    expect(getWeekStartDate(sunday, 'monday')).toBe('2026-11-30');
    expect(getWeekStartDate(sunday, 'sunday')).toBe('2026-12-06');

    // 2026-12-02 is a Wednesday
    const wednesday = new Date('2026-12-02T12:00:00');
    expect(getWeekStartDate(wednesday, 'monday')).toBe('2026-11-30');
    expect(getWeekStartDate(wednesday, 'sunday')).toBe('2026-11-29');
  });

  it('computes goal progress from milestones and linked tasks', () => {
    const emptyActiveGoal: Goal = {
      id: 'g1',
      title: 'Empty Active Goal',
      description: '',
      targetDate: '2026-12-31',
      milestones: [],
      status: 'active',
      createdAt: TS,
      updatedAt: TS,
    };
    expect(computeGoalProgress(emptyActiveGoal, [])).toEqual({
      completedMilestones: 0,
      totalMilestones: 0,
      completedTasks: 0,
      totalTasks: 0,
      percent: 0,
    });

    const emptyCompletedGoal: Goal = {
      ...emptyActiveGoal,
      id: 'g2',
      status: 'completed',
    };
    expect(computeGoalProgress(emptyCompletedGoal, []).percent).toBe(100);

    const mixedGoal: Goal = {
      id: 'g3',
      title: 'Ship v1',
      description: '',
      targetDate: '2026-12-31',
      milestones: [
        { id: 'm1', title: 'Schema', completed: true },
        { id: 'm2', title: 'UI', completed: false },
      ],
      status: 'active',
      createdAt: TS,
      updatedAt: TS,
    };

    const tasks: Task[] = [
      {
        id: 't1',
        title: 'Write tests',
        priority: 'high',
        dueDate: '2026-12-06',
        status: 'done',
        goalId: 'g3',
        createdAt: TS,
        updatedAt: TS,
      },
      {
        id: 't2',
        title: 'Deploy',
        priority: 'medium',
        dueDate: '2026-12-07',
        status: 'todo',
        goalId: 'g3',
        createdAt: TS,
        updatedAt: TS,
      },
      {
        id: 't3',
        title: 'Unrelated task',
        priority: 'low',
        dueDate: '2026-12-06',
        status: 'done',
        goalId: 'other',
        createdAt: TS,
        updatedAt: TS,
      },
    ];

    // 1/2 milestones + 1/2 linked tasks = 2/4 = 50%
    expect(computeGoalProgress(mixedGoal, tasks)).toEqual({
      completedMilestones: 1,
      totalMilestones: 2,
      completedTasks: 1,
      totalTasks: 2,
      percent: 50,
    });
  });

  it('filters tasks by today, upcoming, done, and identifies overdue tasks sorted by dueDate and priority', () => {
    const today = '2026-12-06';
    const tasks: Task[] = [
      {
        id: 't-today-low',
        title: 'Low today',
        priority: 'low',
        dueDate: '2026-12-06',
        status: 'todo',
        goalId: null,
        createdAt: TS,
        updatedAt: TS,
      },
      {
        id: 't-today-high',
        title: 'High today',
        priority: 'high',
        dueDate: '2026-12-06',
        status: 'todo',
        goalId: null,
        createdAt: TS,
        updatedAt: TS,
      },
      {
        id: 't-overdue',
        title: 'Overdue',
        priority: 'medium',
        dueDate: '2026-12-04',
        status: 'todo',
        goalId: null,
        createdAt: TS,
        updatedAt: TS,
      },
      {
        id: 't-upcoming',
        title: 'Future',
        priority: 'medium',
        dueDate: '2026-12-10',
        status: 'todo',
        goalId: null,
        createdAt: TS,
        updatedAt: TS,
      },
      {
        id: 't-unscheduled',
        title: 'No date',
        priority: 'high',
        dueDate: null,
        status: 'todo',
        goalId: null,
        createdAt: TS,
        updatedAt: TS,
      },
      {
        id: 't-done-old',
        title: 'Done old',
        priority: 'low',
        dueDate: '2026-12-05',
        status: 'done',
        goalId: null,
        createdAt: TS,
        updatedAt: '2026-12-05T10:00:00.000Z',
      },
      {
        id: 't-done-new',
        title: 'Done new',
        priority: 'high',
        dueDate: '2026-12-06',
        status: 'done',
        goalId: null,
        createdAt: TS,
        updatedAt: '2026-12-06T15:00:00.000Z',
      },
    ];

    const todayResult = filterTasks(tasks, 'today', today);
    expect(todayResult.visible.map((t) => t.id)).toEqual([
      't-today-high',
      't-today-low',
    ]);
    expect(todayResult.overdue.map((t) => t.id)).toEqual(['t-overdue']);

    const upcomingResult = filterTasks(tasks, 'upcoming', today);
    expect(upcomingResult.visible.map((t) => t.id)).toEqual([
      't-upcoming',
      't-unscheduled',
    ]);

    const doneResult = filterTasks(tasks, 'done', today);
    expect(doneResult.visible.map((t) => t.id)).toEqual([
      't-done-new',
      't-done-old',
    ]);
  });
});
