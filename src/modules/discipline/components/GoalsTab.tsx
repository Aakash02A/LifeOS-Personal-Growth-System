import { Check, Plus, Target, X } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { getLocalDateString } from '../../../utils/date';
import { computeGoalProgress, type CreateGoalInput } from '../services/disciplineService';
import type { Goal, Task } from '../types';
import { ConfirmDeleteButton } from '../../../components/ConfirmDeleteButton';

interface GoalsTabProps {
  goals: Goal[];
  tasks: Task[];
  onAddGoal: (input: CreateGoalInput) => void;
  onToggleMilestone: (goalId: string, milestoneId: string) => void;
  onAddMilestone: (goalId: string, title: string) => void;
  onDeleteMilestone: (goalId: string, milestoneId: string) => void;
  onToggleGoalStatus: (goalId: string) => void;
  onDeleteGoal: (goalId: string) => void;
}

export function GoalsTab({
  goals,
  tasks,
  onAddGoal,
  onToggleMilestone,
  onAddMilestone,
  onDeleteMilestone,
  onToggleGoalStatus,
  onDeleteGoal,
}: GoalsTabProps) {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [targetDate, setTargetDate] = useState(getLocalDateString());
  const [milestoneDraft, setMilestoneDraft] = useState('');
  const [draftMilestones, setDraftMilestones] = useState<string[]>([]);
  const [formError, setFormError] = useState<string | null>(null);

  const [newMilestoneByGoal, setNewMilestoneByGoal] = useState<Record<string, string>>({});

  const addDraftMilestone = () => {
    const trimmed = milestoneDraft.trim();
    if (!trimmed) return;
    setDraftMilestones((prev) => [...prev, trimmed]);
    setMilestoneDraft('');
  };

  const handleSubmitGoal = (event: FormEvent) => {
    event.preventDefault();
    const trimmedTitle = title.trim();
    if (!trimmedTitle) {
      setFormError('Goal title is required.');
      return;
    }
    if (!targetDate) {
      setFormError('Target date is required.');
      return;
    }

    const pendingMilestone = milestoneDraft.trim();
    const allMilestones = pendingMilestone
      ? [...draftMilestones, pendingMilestone]
      : draftMilestones;

    onAddGoal({
      title: trimmedTitle,
      description,
      targetDate,
      milestoneTitles: allMilestones,
    });

    setTitle('');
    setDescription('');
    setMilestoneDraft('');
    setDraftMilestones([]);
    setFormError(null);
  };

  const handleAddInlineMilestone = (goalId: string, event: FormEvent) => {
    event.preventDefault();
    const trimmed = (newMilestoneByGoal[goalId] ?? '').trim();
    if (!trimmed) return;
    onAddMilestone(goalId, trimmed);
    setNewMilestoneByGoal((prev) => ({ ...prev, [goalId]: '' }));
  };

  return (
    <div className="space-y-6">
      <form
        onSubmit={handleSubmitGoal}
        className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4"
      >
        <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
          Create Goal
        </h2>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="sm:col-span-2">
            <label
              htmlFor="goal-title"
              className="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-1"
            >
              Goal Title
            </label>
            <input
              id="goal-title"
              type="text"
              value={title}
              onChange={(e) => {
                setTitle(e.target.value);
                if (formError) setFormError(null);
              }}
              placeholder="e.g., Run a half marathon, Launch side project"
              maxLength={140}
              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3.5 py-2 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          <div>
            <label
              htmlFor="goal-target-date"
              className="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-1"
            >
              Target Date
            </label>
            <input
              id="goal-target-date"
              type="date"
              value={targetDate}
              onChange={(e) => setTargetDate(e.target.value)}
              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3.5 py-2 font-mono text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
        </div>

        <div>
          <label
            htmlFor="goal-description"
            className="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-1"
          >
            Notes (optional)
          </label>
          <input
            id="goal-description"
            type="text"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Why this matters or definition of done..."
            maxLength={500}
            className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3.5 py-2 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>

        <div className="space-y-2">
          <label
            htmlFor="goal-milestone-draft"
            className="block text-xs font-medium text-slate-500 dark:text-slate-400"
          >
            Initial Milestones (optional)
          </label>
          <div className="flex items-center gap-2">
            <input
              id="goal-milestone-draft"
              type="text"
              value={milestoneDraft}
              onChange={(e) => setMilestoneDraft(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  addDraftMilestone();
                }
              }}
              placeholder="Add a milestone step..."
              maxLength={140}
              className="flex-1 min-w-0 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3.5 py-2 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
            <button
              type="button"
              onClick={addDraftMilestone}
              className="min-h-[38px] px-3.5 py-2 rounded-lg border border-slate-300 dark:border-slate-700 text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors whitespace-nowrap"
            >
              Add Step
            </button>
          </div>

          {draftMilestones.length > 0 && (
            <ul className="divide-y divide-slate-100 dark:divide-slate-800 pt-1">
              {draftMilestones.map((item, idx) => (
                <li
                  key={`${item}-${idx}`}
                  className="py-1.5 flex items-center justify-between gap-2 text-xs text-slate-700 dark:text-slate-300"
                >
                  <span>
                    {idx + 1}. {item}
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      setDraftMilestones((prev) => prev.filter((_, i) => i !== idx))
                    }
                    aria-label={`Remove milestone ${item}`}
                    className="text-slate-400 hover:text-red-600"
                  >
                    <X className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>

        {formError && (
          <p className="text-xs font-medium text-red-600 dark:text-red-400">{formError}</p>
        )}

        <div>
          <button
            type="submit"
            className="min-h-[40px] inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 transition-colors whitespace-nowrap"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            Save Goal
          </button>
        </div>
      </form>

      {goals.length === 0 ? (
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-8 text-center space-y-1.5">
          <p className="text-sm font-medium text-slate-800 dark:text-slate-200">
            No goals set yet
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Create a goal with milestones and link tasks to automatically track progress.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {goals.map((goal) => {
            const progress = computeGoalProgress(goal, tasks);
            const linkedTasks = tasks.filter((t) => t.goalId === goal.id);

            return (
              <div
                key={goal.id}
                className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4"
              >
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                  <div className="min-w-0 space-y-1">
                    <div className="flex items-center gap-2.5">
                      <Target
                        className="h-4 w-4 text-blue-600 dark:text-blue-400 shrink-0"
                        aria-hidden="true"
                      />
                      <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                        {goal.title}
                      </h3>
                    </div>
                    {goal.description && (
                      <p className="text-sm text-slate-600 dark:text-slate-400">
                        {goal.description}
                      </p>
                    )}
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-slate-500 dark:text-slate-400">
                      <span className="font-mono tabular-nums">
                        Target: {goal.targetDate}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="tabular-nums">
                        {progress.completedMilestones}/{progress.totalMilestones} milestones
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="tabular-nums">
                        {progress.completedTasks}/{progress.totalTasks} linked tasks
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => onToggleGoalStatus(goal.id)}
                      className={`min-h-[36px] px-3 py-1.5 rounded-lg border text-xs font-medium transition-colors whitespace-nowrap ${
                        goal.status === 'completed'
                          ? 'border-emerald-200 dark:border-emerald-900 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300'
                          : 'border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'
                      }`}
                    >
                      {goal.status === 'completed' ? 'Completed' : 'Mark Complete'}
                    </button>
                    <ConfirmDeleteButton
                      onConfirm={() => onDeleteGoal(goal.id)}
                      label={`Delete goal ${goal.title}`}
                    />
                  </div>
                </div>

                {/* Progress Bar */}
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium text-slate-600 dark:text-slate-400">
                      Progress
                    </span>
                    <span className="font-mono tabular-nums font-semibold text-slate-900 dark:text-slate-100">
                      {progress.percent}%
                    </span>
                  </div>
                  <div
                    role="progressbar"
                    aria-valuenow={progress.percent}
                    aria-valuemin={0}
                    aria-valuemax={100}
                    aria-label={`${goal.title} progress`}
                    className="h-2 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800"
                  >
                    <div
                      className="h-full bg-blue-600 transition-all duration-200"
                      style={{ width: `${progress.percent}%` }}
                    />
                  </div>
                </div>

                {/* Milestones */}
                <div className="pt-2 border-t border-slate-100 dark:border-slate-800 space-y-2.5">
                  <h4 className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                    Milestones
                  </h4>

                  {goal.milestones.length > 0 && (
                    <ul className="divide-y divide-slate-100 dark:divide-slate-800">
                      {goal.milestones.map((milestone) => (
                        <li
                          key={milestone.id}
                          className="py-2 flex items-center justify-between gap-2"
                        >
                          <div className="flex items-center gap-2.5 min-w-0">
                            <button
                              type="button"
                              onClick={() => onToggleMilestone(goal.id, milestone.id)}
                              aria-pressed={milestone.completed}
                              aria-label={
                                milestone.completed
                                  ? `Uncheck milestone ${milestone.title}`
                                  : `Complete milestone ${milestone.title}`
                              }
                              className={`h-5 w-5 rounded border flex items-center justify-center shrink-0 transition-colors ${
                                milestone.completed
                                  ? 'border-blue-600 bg-blue-600 text-white'
                                  : 'border-slate-300 dark:border-slate-600 hover:border-blue-500'
                              }`}
                            >
                              {milestone.completed && (
                                <Check className="h-3 w-3" aria-hidden="true" />
                              )}
                            </button>
                            <span
                              className={`text-sm break-words ${
                                milestone.completed
                                  ? 'line-through text-slate-400 dark:text-slate-500'
                                  : 'text-slate-800 dark:text-slate-200'
                              }`}
                            >
                              {milestone.title}
                            </span>
                          </div>
                          <button
                            type="button"
                            onClick={() => onDeleteMilestone(goal.id, milestone.id)}
                            aria-label={`Remove milestone ${milestone.title}`}
                            className="p-1 text-slate-400 hover:text-red-600 transition-colors"
                          >
                            <X className="h-3.5 w-3.5" aria-hidden="true" />
                          </button>
                        </li>
                      ))}
                    </ul>
                  )}

                  <form
                    onSubmit={(e) => handleAddInlineMilestone(goal.id, e)}
                    className="flex items-center gap-2"
                  >
                    <input
                      type="text"
                      value={newMilestoneByGoal[goal.id] ?? ''}
                      onChange={(e) =>
                        setNewMilestoneByGoal((prev) => ({
                          ...prev,
                          [goal.id]: e.target.value,
                        }))
                      }
                      placeholder="Add milestone..."
                      aria-label={`Add milestone to ${goal.title}`}
                      maxLength={140}
                      className="flex-1 min-w-0 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-1.5 text-xs sm:text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                    <button
                      type="submit"
                      className="min-h-[34px] px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors whitespace-nowrap"
                    >
                      Add
                    </button>
                  </form>
                </div>

                {linkedTasks.length > 0 && (
                  <div className="pt-2 border-t border-slate-100 dark:border-slate-800 space-y-1.5">
                    <h4 className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                      Linked Tasks
                    </h4>
                    <ul className="space-y-1">
                      {linkedTasks.map((task) => (
                        <li
                          key={task.id}
                          className="text-xs flex items-center justify-between gap-2 text-slate-600 dark:text-slate-300"
                        >
                          <span
                            className={
                              task.status === 'done'
                                ? 'line-through text-slate-400 dark:text-slate-500'
                                : ''
                            }
                          >
                            {task.title}
                          </span>
                          <span className="font-mono text-[11px] text-slate-400 dark:text-slate-500">
                            {task.status === 'done' ? 'Done' : task.dueDate ?? 'Open'}
                          </span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
