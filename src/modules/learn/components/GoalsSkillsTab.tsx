import { Award, Check, Compass, Pencil, Plus, X } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { ConfirmDeleteButton } from '../../../components/ConfirmDeleteButton';
import { getLocalDateString } from '../../../utils/date';
import type { UpsertLearningGoalInput, UpsertSkillInput } from '../services/learnService';
import type { LearningGoal, Skill, SkillLevel } from '../types';

interface GoalsSkillsTabProps {
  learningGoals: LearningGoal[];
  skills: Skill[];
  onSaveGoal: (input: UpsertLearningGoalInput) => void;
  onToggleGoalCompleted: (id: string) => void;
  onDeleteGoal: (id: string) => void;
  onSaveSkill: (input: UpsertSkillInput) => void;
  onSetSkillLevel: (id: string, level: SkillLevel) => void;
  onDeleteSkill: (id: string) => void;
}

const LEVELS: SkillLevel[] = [1, 2, 3, 4, 5];

export function GoalsSkillsTab({
  learningGoals,
  skills,
  onSaveGoal,
  onToggleGoalCompleted,
  onDeleteGoal,
  onSaveSkill,
  onSetSkillLevel,
  onDeleteSkill,
}: GoalsSkillsTabProps) {
  const today = getLocalDateString();

  // Learning goal form state
  const [editingGoalId, setEditingGoalId] = useState<string | null>(null);
  const [goalTitle, setGoalTitle] = useState('');
  const [goalReason, setGoalReason] = useState('');
  const [goalTargetDate, setGoalTargetDate] = useState(today);
  const [goalError, setGoalError] = useState<string | null>(null);

  // Skill form state
  const [editingSkillId, setEditingSkillId] = useState<string | null>(null);
  const [skillName, setSkillName] = useState('');
  const [skillLevel, setSkillLevel] = useState<SkillLevel>(2);
  const [skillGoalId, setSkillGoalId] = useState<string>('');
  const [skillError, setSkillError] = useState<string | null>(null);

  const resetGoalForm = () => {
    setEditingGoalId(null);
    setGoalTitle('');
    setGoalReason('');
    setGoalTargetDate(today);
    setGoalError(null);
  };

  const resetSkillForm = () => {
    setEditingSkillId(null);
    setSkillName('');
    setSkillLevel(2);
    setSkillGoalId('');
    setSkillError(null);
  };

  const handleGoalSubmit = (event: FormEvent) => {
    event.preventDefault();
    const trimmed = goalTitle.trim();
    if (!trimmed) {
      setGoalError('Enter a learning goal title.');
      return;
    }
    if (!goalTargetDate) {
      setGoalError('Select a target date.');
      return;
    }

    onSaveGoal({
      id: editingGoalId ?? undefined,
      title: trimmed,
      reason: goalReason,
      targetDate: goalTargetDate,
    });
    resetGoalForm();
  };

  const handleSkillSubmit = (event: FormEvent) => {
    event.preventDefault();
    const trimmed = skillName.trim();
    if (!trimmed) {
      setSkillError('Enter a skill name.');
      return;
    }

    onSaveSkill({
      id: editingSkillId ?? undefined,
      name: trimmed,
      level: skillLevel,
      learningGoalId: skillGoalId || null,
    });
    resetSkillForm();
  };

  const goalById = new Map(learningGoals.map((g) => [g.id, g]));

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
      {/* Learning Goals Column */}
      <div className="space-y-4">
        <form
          onSubmit={handleGoalSubmit}
          className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4"
        >
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              {editingGoalId ? 'Edit Learning Goal' : 'Add Learning Goal'}
            </h2>
            {editingGoalId && (
              <button
                type="button"
                onClick={resetGoalForm}
                className="inline-flex items-center gap-1 text-xs font-medium text-slate-500 hover:text-slate-800 dark:hover:text-slate-200"
              >
                <X className="h-3.5 w-3.5" aria-hidden="true" />
                Cancel
              </button>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="sm:col-span-2">
              <label
                htmlFor="learn-goal-title"
                className="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-1"
              >
                Goal Title
              </label>
              <input
                id="learn-goal-title"
                type="text"
                maxLength={160}
                value={goalTitle}
                onChange={(e) => {
                  setGoalTitle(e.target.value);
                  if (goalError) setGoalError(null);
                }}
                placeholder="e.g. Build fluency in distributed systems"
                className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>

            <div>
              <label
                htmlFor="learn-goal-date"
                className="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-1"
              >
                Target Date
              </label>
              <input
                id="learn-goal-date"
                type="date"
                value={goalTargetDate}
                onChange={(e) => setGoalTargetDate(e.target.value)}
                className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 font-mono text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="learn-goal-reason"
              className="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-1"
            >
              Reason / Motivation (optional)
            </label>
            <textarea
              id="learn-goal-reason"
              rows={2}
              maxLength={500}
              value={goalReason}
              onChange={(e) => setGoalReason(e.target.value)}
              placeholder="Why does learning this matter right now?"
              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          {goalError && (
            <p className="text-xs font-medium text-red-600 dark:text-red-400">
              {goalError}
            </p>
          )}

          <button
            type="submit"
            className="min-h-[40px] inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 transition-colors"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            {editingGoalId ? 'Update Goal' : 'Save Goal'}
          </button>
        </form>

        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden">
          <div className="px-5 py-3.5 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
            <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              Learning Goals
            </h3>
            <span className="font-mono text-xs tabular-nums text-slate-500 dark:text-slate-400">
              {learningGoals.length}
            </span>
          </div>

          {learningGoals.length === 0 ? (
            <div className="p-8 text-center space-y-1">
              <p className="text-sm font-medium text-slate-700 dark:text-slate-300">
                No learning goals yet
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Define what you want to learn and why above, then link skills to it.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {learningGoals.map((goal) => {
                const linkedCount = skills.filter(
                  (s) => s.learningGoalId === goal.id,
                ).length;

                return (
                  <div key={goal.id} className="p-4 flex items-start justify-between gap-3">
                    <div className="flex items-start gap-3 min-w-0 flex-1">
                      <button
                        type="button"
                        onClick={() => onToggleGoalCompleted(goal.id)}
                        aria-pressed={goal.completed}
                        aria-label={
                          goal.completed
                            ? `Mark "${goal.title}" active`
                            : `Mark "${goal.title}" completed`
                        }
                        className={`mt-0.5 min-h-[34px] min-w-[34px] rounded-lg border flex items-center justify-center transition-colors shrink-0 ${
                          goal.completed
                            ? 'border-emerald-600 bg-emerald-600 text-white'
                            : 'border-slate-300 dark:border-slate-700 text-slate-400 hover:border-blue-500'
                        }`}
                      >
                        {goal.completed ? (
                          <Check className="h-4 w-4" aria-hidden="true" />
                        ) : (
                          <Compass className="h-4 w-4" aria-hidden="true" />
                        )}
                      </button>

                      <div className="min-w-0 space-y-1">
                        <p
                          className={`text-sm font-semibold break-words ${
                            goal.completed
                              ? 'line-through text-slate-400 dark:text-slate-500'
                              : 'text-slate-900 dark:text-slate-100'
                          }`}
                        >
                          {goal.title}
                        </p>
                        <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400 font-mono tabular-nums">
                          <span>Target: {goal.targetDate}</span>
                          <span>·</span>
                          <span>
                            {linkedCount} {linkedCount === 1 ? 'skill' : 'skills'}
                          </span>
                        </div>
                        {goal.reason && (
                          <p className="text-xs text-slate-600 dark:text-slate-400 break-words">
                            {goal.reason}
                          </p>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => {
                          setEditingGoalId(goal.id);
                          setGoalTitle(goal.title);
                          setGoalReason(goal.reason);
                          setGoalTargetDate(goal.targetDate);
                          setGoalError(null);
                        }}
                        aria-label={`Edit "${goal.title}"`}
                        className="min-h-[36px] min-w-[36px] inline-flex items-center justify-center rounded-md text-slate-400 hover:text-blue-600 dark:hover:text-blue-400 hover:bg-blue-50 dark:hover:bg-blue-950/30 transition-colors"
                      >
                        <Pencil className="h-4 w-4" aria-hidden="true" />
                      </button>
                      <ConfirmDeleteButton
                        onConfirm={() => {
                          if (editingGoalId === goal.id) resetGoalForm();
                          onDeleteGoal(goal.id);
                        }}
                        label={`Delete learning goal "${goal.title}"`}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Skills Column */}
      <div className="space-y-4">
        <form
          onSubmit={handleSkillSubmit}
          className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4"
        >
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              {editingSkillId ? 'Edit Skill' : 'Add Skill'}
            </h2>
            {editingSkillId && (
              <button
                type="button"
                onClick={resetSkillForm}
                className="inline-flex items-center gap-1 text-xs font-medium text-slate-500 hover:text-slate-800 dark:hover:text-slate-200"
              >
                <X className="h-3.5 w-3.5" aria-hidden="true" />
                Cancel
              </button>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label
                htmlFor="skill-name"
                className="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-1"
              >
                Skill Name
              </label>
              <input
                id="skill-name"
                type="text"
                maxLength={120}
                value={skillName}
                onChange={(e) => {
                  setSkillName(e.target.value);
                  if (skillError) setSkillError(null);
                }}
                placeholder="e.g. TypeScript, Spanish, SQL"
                className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>

            <div>
              <label
                htmlFor="skill-goal"
                className="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-1"
              >
                Linked Goal (optional)
              </label>
              <select
                id="skill-goal"
                value={skillGoalId}
                onChange={(e) => setSkillGoalId(e.target.value)}
                className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value="">No linked goal</option>
                {learningGoals.map((g) => (
                  <option key={g.id} value={g.id}>
                    {g.title}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="space-y-1.5">
            <span className="block text-xs font-medium text-slate-500 dark:text-slate-400">
              Current Level (1 = Beginner, 5 = Mastery)
            </span>
            <div role="group" aria-label="Skill level 1 to 5" className="grid grid-cols-5 gap-2">
              {LEVELS.map((lvl) => {
                const active = skillLevel === lvl;
                return (
                  <button
                    key={lvl}
                    type="button"
                    onClick={() => setSkillLevel(lvl)}
                    aria-pressed={active}
                    className={`min-h-[38px] rounded-lg border font-mono text-sm font-semibold tabular-nums transition-colors ${
                      active
                        ? 'border-blue-600 bg-blue-600 text-white'
                        : 'border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'
                    }`}
                  >
                    L{lvl}
                  </button>
                );
              })}
            </div>
          </div>

          {skillError && (
            <p className="text-xs font-medium text-red-600 dark:text-red-400">
              {skillError}
            </p>
          )}

          <button
            type="submit"
            className="min-h-[40px] inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 transition-colors"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            {editingSkillId ? 'Update Skill' : 'Save Skill'}
          </button>
        </form>

        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden">
          <div className="px-5 py-3.5 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
            <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              Skills
            </h3>
            <span className="font-mono text-xs tabular-nums text-slate-500 dark:text-slate-400">
              {skills.length}
            </span>
          </div>

          {skills.length === 0 ? (
            <div className="p-8 text-center space-y-1">
              <p className="text-sm font-medium text-slate-700 dark:text-slate-300">
                No skills tracked yet
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Add skills above to track level 1–5 mastery and tag study sessions.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {skills.map((skill) => {
                const linkedGoal = skill.learningGoalId
                  ? goalById.get(skill.learningGoalId) ?? null
                  : null;

                return (
                  <div key={skill.id} className="p-4 space-y-2.5">
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-start gap-2.5 min-w-0">
                        <Award
                          className="h-4 w-4 text-blue-600 dark:text-blue-400 mt-0.5 shrink-0"
                          aria-hidden="true"
                        />
                        <div className="min-w-0">
                          <p className="text-sm font-semibold text-slate-900 dark:text-slate-100 truncate">
                            {skill.name}
                          </p>
                          {linkedGoal && (
                            <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                              Goal: {linkedGoal.title}
                            </p>
                          )}
                        </div>
                      </div>

                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => {
                            setEditingSkillId(skill.id);
                            setSkillName(skill.name);
                            setSkillLevel(skill.level);
                            setSkillGoalId(skill.learningGoalId ?? '');
                            setSkillError(null);
                          }}
                          aria-label={`Edit skill "${skill.name}"`}
                          className="min-h-[36px] min-w-[36px] inline-flex items-center justify-center rounded-md text-slate-400 hover:text-blue-600 dark:hover:text-blue-400 hover:bg-blue-50 dark:hover:bg-blue-950/30 transition-colors"
                        >
                          <Pencil className="h-4 w-4" aria-hidden="true" />
                        </button>
                        <ConfirmDeleteButton
                          onConfirm={() => {
                            if (editingSkillId === skill.id) resetSkillForm();
                            onDeleteSkill(skill.id);
                          }}
                          label={`Delete skill "${skill.name}"`}
                        />
                      </div>
                    </div>

                    <div className="flex items-center justify-between gap-2">
                      <div
                        role="group"
                        aria-label={`Set level for ${skill.name}`}
                        className="flex items-center gap-1 flex-1"
                      >
                        {LEVELS.map((lvl) => {
                          const filled = lvl <= skill.level;
                          return (
                            <button
                              key={lvl}
                              type="button"
                              onClick={() => onSetSkillLevel(skill.id, lvl)}
                              aria-label={`Set ${skill.name} to level ${lvl}`}
                              aria-pressed={skill.level === lvl}
                              className={`h-2.5 flex-1 rounded-xs transition-colors ${
                                filled
                                  ? 'bg-blue-600 dark:bg-blue-500'
                                  : 'bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700'
                              }`}
                            />
                          );
                        })}
                      </div>
                      <span className="font-mono text-xs font-semibold tabular-nums text-slate-700 dark:text-slate-300 shrink-0">
                        L{skill.level}/5
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
