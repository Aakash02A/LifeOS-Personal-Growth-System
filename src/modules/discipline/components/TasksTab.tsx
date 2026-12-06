import { ArrowRight, Check, Plus } from 'lucide-react';
import { useMemo, useState, type FormEvent } from 'react';
import { getLocalDateString } from '../../../utils/date';
import { filterTasks, type CreateTaskInput } from '../services/disciplineService';
import type { Goal, Task, TaskFilter, TaskPriority } from '../types';
import { ConfirmDeleteButton } from '../../../components/ConfirmDeleteButton';

interface TasksTabProps {
  tasks: Task[];
  goals: Goal[];
  onAddTask: (input: CreateTaskInput) => void;
  onToggleTask: (taskId: string) => void;
  onDeleteTask: (taskId: string) => void;
  onCarryOver: () => number;
}

const PRIORITY_LABEL: Record<TaskPriority, string> = {
  high: 'High priority',
  medium: 'Medium priority',
  low: 'Low priority',
};

const PRIORITY_TEXT_CLASS: Record<TaskPriority, string> = {
  high: 'text-red-600 dark:text-red-400',
  medium: 'text-amber-600 dark:text-amber-400',
  low: 'text-slate-500 dark:text-slate-400',
};

export function TasksTab({
  tasks,
  goals,
  onAddTask,
  onToggleTask,
  onDeleteTask,
  onCarryOver,
}: TasksTabProps) {
  const today = getLocalDateString();
  const [filter, setFilter] = useState<TaskFilter>('today');

  const [title, setTitle] = useState('');
  const [priority, setPriority] = useState<TaskPriority>('medium');
  const [dueDate, setDueDate] = useState<string>(today);
  const [goalId, setGoalId] = useState<string>('');
  const [formError, setFormError] = useState<string | null>(null);
  const [carryMessage, setCarryMessage] = useState<string | null>(null);

  const goalLookup = useMemo(() => {
    const map = new Map<string, string>();
    for (const goal of goals) {
      map.set(goal.id, goal.title);
    }
    return map;
  }, [goals]);

  const { visible, overdue } = useMemo(
    () => filterTasks(tasks, filter, today),
    [tasks, filter, today],
  );

  const counts = useMemo(() => {
    return {
      today: filterTasks(tasks, 'today', today).visible.length,
      upcoming: filterTasks(tasks, 'upcoming', today).visible.length,
      done: filterTasks(tasks, 'done', today).visible.length,
    };
  }, [tasks, today]);

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    const trimmed = title.trim();
    if (!trimmed) {
      setFormError('Enter a task title before adding.');
      return;
    }

    onAddTask({
      title: trimmed,
      priority,
      dueDate: dueDate || null,
      goalId: goalId || null,
    });

    setTitle('');
    setFormError(null);
    setCarryMessage(null);
  };

  const handleCarryOver = () => {
    const moved = onCarryOver();
    if (moved > 0) {
      setCarryMessage(
        `Carried over ${moved} unfinished ${moved === 1 ? 'task' : 'tasks'} to today.`,
      );
      setFilter('today');
    }
  };

  const renderTaskRow = (task: Task, isOverdue = false) => {
    const isDone = task.status === 'done';
    const linkedGoalTitle = task.goalId ? goalLookup.get(task.goalId) : null;

    return (
      <div
        key={task.id}
        className="flex items-start justify-between gap-3 py-3.5 px-4 hover:bg-slate-50/70 dark:hover:bg-slate-800/40 transition-colors"
      >
        <div className="flex items-start gap-3 min-w-0 flex-1">
          <button
            type="button"
            onClick={() => onToggleTask(task.id)}
            aria-label={isDone ? `Mark "${task.title}" as unfinished` : `Complete "${task.title}"`}
            aria-pressed={isDone}
            className={`mt-0.5 h-6 w-6 min-h-[24px] min-w-[24px] rounded-md border flex items-center justify-center transition-colors shrink-0 ${
              isDone
                ? 'border-blue-600 bg-blue-600 text-white'
                : 'border-slate-300 dark:border-slate-600 hover:border-blue-500'
            }`}
          >
            {isDone && <Check className="h-3.5 w-3.5" aria-hidden="true" />}
          </button>

          <div className="min-w-0 flex-1">
            <p
              className={`text-sm font-medium break-words ${
                isDone
                  ? 'line-through text-slate-400 dark:text-slate-500'
                  : 'text-slate-900 dark:text-slate-100'
              }`}
            >
              {task.title}
            </p>
            <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs">
              <span className={`font-medium ${PRIORITY_TEXT_CLASS[task.priority]}`}>
                {PRIORITY_LABEL[task.priority]}
              </span>
              {task.dueDate && (
                <>
                  <span aria-hidden="true" className="text-slate-300 dark:text-slate-700">
                    ·
                  </span>
                  <span
                    className={`font-mono tabular-nums ${
                      isOverdue
                        ? 'text-red-600 dark:text-red-400 font-medium'
                        : 'text-slate-500 dark:text-slate-400'
                    }`}
                  >
                    {isOverdue ? `Overdue (${task.dueDate})` : task.dueDate}
                  </span>
                </>
              )}
              {linkedGoalTitle && (
                <>
                  <span aria-hidden="true" className="text-slate-300 dark:text-slate-700">
                    ·
                  </span>
                  <span className="text-blue-600 dark:text-blue-400 truncate max-w-[220px]">
                    Goal: {linkedGoalTitle}
                  </span>
                </>
              )}
            </div>
          </div>
        </div>

        <ConfirmDeleteButton
          onConfirm={() => onDeleteTask(task.id)}
          label={`Delete task ${task.title}`}
        />
      </div>
    );
  };

  return (
    <div className="space-y-6">
      {/* Quick-add form */}
      <form
        onSubmit={handleSubmit}
        className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 sm:p-5 space-y-3"
      >
        <div className="flex flex-col sm:flex-row gap-3">
          <input
            type="text"
            value={title}
            onChange={(e) => {
              setTitle(e.target.value);
              if (formError) setFormError(null);
            }}
            placeholder="Quick-add a task..."
            aria-label="New task title"
            maxLength={160}
            className="flex-1 min-w-0 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3.5 py-2.5 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
          <button
            type="submit"
            className="min-h-[42px] inline-flex items-center justify-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 transition-colors whitespace-nowrap shrink-0"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            Add Task
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div>
            <label
              htmlFor="task-priority"
              className="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-1"
            >
              Priority
            </label>
            <select
              id="task-priority"
              value={priority}
              onChange={(e) => setPriority(e.target.value as TaskPriority)}
              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="low">Low</option>
              <option value="medium">Medium</option>
              <option value="high">High</option>
            </select>
          </div>

          <div>
            <label
              htmlFor="task-due-date"
              className="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-1"
            >
              Due Date
            </label>
            <input
              id="task-due-date"
              type="date"
              value={dueDate}
              onChange={(e) => setDueDate(e.target.value)}
              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 font-mono text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          <div>
            <label
              htmlFor="task-goal-link"
              className="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-1"
            >
              Link to Goal (optional)
            </label>
            <select
              id="task-goal-link"
              value={goalId}
              onChange={(e) => setGoalId(e.target.value)}
              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="">No linked goal</option>
              {goals.map((goal) => (
                <option key={goal.id} value={goal.id}>
                  {goal.title}
                </option>
              ))}
            </select>
          </div>
        </div>

        {formError && (
          <p className="text-xs font-medium text-red-600 dark:text-red-400">{formError}</p>
        )}
      </form>

      {/* Filter & Carry-over toolbar */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div
          role="group"
          aria-label="Filter tasks"
          className="inline-flex p-1 rounded-lg bg-slate-100 dark:bg-slate-800 self-start"
        >
          {(
            [
              { key: 'today', label: 'Today' },
              { key: 'upcoming', label: 'Upcoming' },
              { key: 'done', label: 'Done' },
            ] as const
          ).map((item) => {
            const active = filter === item.key;
            return (
              <button
                key={item.key}
                type="button"
                onClick={() => setFilter(item.key)}
                className={`min-h-[36px] px-3.5 py-1.5 text-sm font-medium rounded-md transition-colors whitespace-nowrap ${
                  active
                    ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
                }`}
              >
                {item.label}{' '}
                <span className="ml-1 font-mono text-xs tabular-nums text-slate-400 dark:text-slate-500">
                  {counts[item.key]}
                </span>
              </button>
            );
          })}
        </div>

        <button
          type="button"
          onClick={handleCarryOver}
          disabled={overdue.length === 0}
          className="min-h-[40px] inline-flex items-center justify-center gap-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3.5 py-2 text-xs sm:text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-45 disabled:cursor-not-allowed transition-colors whitespace-nowrap self-start sm:self-auto"
        >
          <ArrowRight className="h-4 w-4" aria-hidden="true" />
          Carry over unfinished tasks to today ({overdue.length})
        </button>
      </div>

      {carryMessage && (
        <p className="text-xs font-medium text-emerald-600 dark:text-emerald-400">
          {carryMessage}
        </p>
      )}

      {/* Overdue section when viewing Today */}
      {filter === 'today' && overdue.length > 0 && (
        <div className="rounded-xl border border-amber-200 dark:border-amber-900/60 bg-white dark:bg-slate-900 overflow-hidden">
          <div className="px-4 py-2.5 border-b border-amber-200/80 dark:border-amber-900/50 bg-amber-50/70 dark:bg-amber-950/30 flex items-center justify-between gap-2">
            <span className="text-xs font-semibold text-amber-800 dark:text-amber-300">
              Unfinished from earlier days ({overdue.length})
            </span>
          </div>
          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {overdue.map((task) => renderTaskRow(task, true))}
          </div>
        </div>
      )}

      {/* Main filtered task list */}
      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden">
        {visible.length === 0 ? (
          <div className="p-8 text-center space-y-1.5">
            <p className="text-sm font-medium text-slate-800 dark:text-slate-200">
              {filter === 'today'
                ? 'No tasks scheduled for today'
                : filter === 'upcoming'
                  ? 'No upcoming tasks'
                  : 'No completed tasks yet'}
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {filter === 'done'
                ? 'Complete a task to see it logged here.'
                : 'Use the quick-add bar above to schedule your next action.'}
            </p>
          </div>
        ) : (
          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {visible.map((task) => renderTaskRow(task, false))}
          </div>
        )}
      </div>
    </div>
  );
}
