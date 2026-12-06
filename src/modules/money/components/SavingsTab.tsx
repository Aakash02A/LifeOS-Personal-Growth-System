import { Check, Pencil, PiggyBank, Plus, X } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { ConfirmDeleteButton } from '../../../components/ConfirmDeleteButton';
import { getLocalDateString } from '../../../utils/date';
import {
  centsToMajorInputString,
  formatCurrencyCents,
  parseMajorInputToCents,
  type CurrencyCode,
} from '../../../utils/format';
import type {
  AddSavingsContributionInput,
  UpsertSavingsGoalInput,
} from '../services/moneyService';
import type { SavingsGoal } from '../types';

interface SavingsTabProps {
  savingsGoals: SavingsGoal[];
  defaultCurrency: CurrencyCode;
  onSaveGoal: (input: UpsertSavingsGoalInput) => void;
  onAddContribution: (input: AddSavingsContributionInput) => void;
  onDeleteContribution: (goalId: string, contributionId: string) => void;
  onDeleteGoal: (id: string) => void;
}

export function SavingsTab({
  savingsGoals,
  defaultCurrency,
  onSaveGoal,
  onAddContribution,
  onDeleteContribution,
  onDeleteGoal,
}: SavingsTabProps) {
  const today = getLocalDateString();

  // Goal create/edit state
  const [editingGoalId, setEditingGoalId] = useState<string | null>(null);
  const [title, setTitle] = useState('');
  const [targetInput, setTargetInput] = useState('');
  const [currentInput, setCurrentInput] = useState('0.00');
  const [deadline, setDeadline] = useState(today);
  const [goalError, setGoalError] = useState<string | null>(null);

  // Per-goal contribution state
  const [activeContribGoalId, setActiveContribGoalId] = useState<string | null>(null);
  const [contribAmount, setContribAmount] = useState('');
  const [contribDate, setContribDate] = useState(today);
  const [contribNote, setContribNote] = useState('');
  const [contribError, setContribError] = useState<string | null>(null);

  const resetGoalForm = () => {
    setEditingGoalId(null);
    setTitle('');
    setTargetInput('');
    setCurrentInput('0.00');
    setDeadline(today);
    setGoalError(null);
  };

  const handleEditGoal = (goal: SavingsGoal) => {
    setEditingGoalId(goal.id);
    setTitle(goal.title);
    setTargetInput(centsToMajorInputString(goal.targetCents));
    setCurrentInput(centsToMajorInputString(goal.currentCents));
    setDeadline(goal.deadline);
    setGoalError(null);
  };

  const handleGoalSubmit = (event: FormEvent) => {
    event.preventDefault();
    const trimmedTitle = title.trim();
    if (!trimmedTitle) {
      setGoalError('Enter a savings goal title.');
      return;
    }
    const targetCents = parseMajorInputToCents(targetInput);
    if (targetCents === null || targetCents <= 0) {
      setGoalError('Enter a valid target amount greater than 0.');
      return;
    }
    const currentCents = parseMajorInputToCents(currentInput || '0');
    if (currentCents === null || currentCents < 0) {
      setGoalError('Enter a valid current amount (0 or more).');
      return;
    }
    if (!deadline) {
      setGoalError('Select a deadline date.');
      return;
    }

    onSaveGoal({
      id: editingGoalId ?? undefined,
      title: trimmedTitle,
      targetCents,
      currentCents,
      deadline,
    });
    resetGoalForm();
  };

  const openContribForm = (goalId: string) => {
    if (activeContribGoalId === goalId) {
      setActiveContribGoalId(null);
      return;
    }
    setActiveContribGoalId(goalId);
    setContribAmount('');
    setContribDate(today);
    setContribNote('');
    setContribError(null);
  };

  const handleContribSubmit = (event: FormEvent, goalId: string) => {
    event.preventDefault();
    const amountCents = parseMajorInputToCents(contribAmount);
    if (amountCents === null || amountCents <= 0) {
      setContribError('Enter a contribution greater than 0.');
      return;
    }
    if (!contribDate) {
      setContribError('Select a contribution date.');
      return;
    }

    onAddContribution({
      goalId,
      amountCents,
      date: contribDate,
      note: contribNote,
    });
    setContribAmount('');
    setContribNote('');
    setContribError(null);
    setActiveContribGoalId(null);
  };

  return (
    <div className="space-y-6">
      {/* Add / Edit Savings Goal Form */}
      <form
        onSubmit={handleGoalSubmit}
        className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4"
      >
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
            {editingGoalId ? 'Edit Savings Goal' : 'New Savings Goal'}
          </h2>
          {editingGoalId && (
            <button
              type="button"
              onClick={resetGoalForm}
              className="inline-flex items-center gap-1 text-xs font-medium text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200"
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
              Cancel edit
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-3 items-end">
          <div className="lg:col-span-4">
            <label
              htmlFor="sg-title"
              className="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-1"
            >
              Goal Title
            </label>
            <input
              id="sg-title"
              type="text"
              maxLength={120}
              value={title}
              onChange={(e) => {
                setTitle(e.target.value);
                if (goalError) setGoalError(null);
              }}
              placeholder="Emergency Fund"
              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          <div className="lg:col-span-2">
            <label
              htmlFor="sg-target"
              className="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-1"
            >
              Target ({defaultCurrency})
            </label>
            <input
              id="sg-target"
              type="text"
              inputMode="decimal"
              value={targetInput}
              onChange={(e) => {
                setTargetInput(e.target.value);
                if (goalError) setGoalError(null);
              }}
              placeholder="5000.00"
              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 font-mono text-sm tabular-nums text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          <div className="lg:col-span-2">
            <label
              htmlFor="sg-current"
              className="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-1"
            >
              Current ({defaultCurrency})
            </label>
            <input
              id="sg-current"
              type="text"
              inputMode="decimal"
              value={currentInput}
              onChange={(e) => {
                setCurrentInput(e.target.value);
                if (goalError) setGoalError(null);
              }}
              placeholder="0.00"
              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 font-mono text-sm tabular-nums text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          <div className="lg:col-span-2">
            <label
              htmlFor="sg-deadline"
              className="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-1"
            >
              Deadline
            </label>
            <input
              id="sg-deadline"
              type="date"
              value={deadline}
              onChange={(e) => setDeadline(e.target.value)}
              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 font-mono text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          <div className="lg:col-span-2">
            <button
              type="submit"
              className="w-full min-h-[40px] inline-flex items-center justify-center gap-1.5 rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 transition-colors whitespace-nowrap"
            >
              {editingGoalId ? (
                <>
                  <Check className="h-4 w-4" aria-hidden="true" />
                  Save
                </>
              ) : (
                <>
                  <Plus className="h-4 w-4" aria-hidden="true" />
                  Add Goal
                </>
              )}
            </button>
          </div>
        </div>

        {goalError && (
          <p className="text-xs font-medium text-red-600 dark:text-red-400">
            {goalError}
          </p>
        )}
      </form>

      {/* Savings Goals List */}
      {savingsGoals.length === 0 ? (
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-8 text-center space-y-1">
          <p className="text-sm font-medium text-slate-700 dark:text-slate-300">
            No savings goals yet
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Create a target above and log contributions to track progress over time.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {savingsGoals.map((goal) => {
            const percent = Math.min(
              100,
              Math.round((goal.currentCents / Math.max(1, goal.targetCents)) * 100),
            );
            const remainingCents = Math.max(0, goal.targetCents - goal.currentCents);
            const contribOpen = activeContribGoalId === goal.id;

            return (
              <div
                key={goal.id}
                className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="space-y-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <PiggyBank
                        className="h-4 w-4 text-emerald-600 dark:text-emerald-400 shrink-0"
                        aria-hidden="true"
                      />
                      <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100 truncate">
                        {goal.title}
                      </h3>
                    </div>
                    <p className="font-mono text-xs tabular-nums text-slate-500 dark:text-slate-400">
                      Target date: {goal.deadline} ·{' '}
                      {remainingCents === 0
                        ? 'Goal reached'
                        : `${formatCurrencyCents(remainingCents, defaultCurrency)} to go`}
                    </p>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => openContribForm(goal.id)}
                      className="min-h-[36px] inline-flex items-center gap-1 rounded-lg border border-emerald-300 dark:border-emerald-800 bg-emerald-50/70 dark:bg-emerald-950/30 px-3 py-1.5 text-xs font-medium text-emerald-800 dark:text-emerald-300 hover:bg-emerald-100 dark:hover:bg-emerald-950/60 transition-colors whitespace-nowrap"
                    >
                      <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                      Add Contribution
                    </button>

                    <button
                      type="button"
                      onClick={() => handleEditGoal(goal)}
                      aria-label={`Edit savings goal ${goal.title}`}
                      className="min-h-[36px] min-w-[36px] inline-flex items-center justify-center rounded-md text-slate-400 hover:text-blue-600 dark:hover:text-blue-400 hover:bg-blue-50 dark:hover:bg-blue-950/30 transition-colors"
                    >
                      <Pencil className="h-4 w-4" aria-hidden="true" />
                    </button>

                    <ConfirmDeleteButton
                      onConfirm={() => onDeleteGoal(goal.id)}
                      label={`Delete savings goal ${goal.title}`}
                    />
                  </div>
                </div>

                {/* Progress Bar */}
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs font-mono tabular-nums">
                    <span className="text-slate-700 dark:text-slate-300 font-medium">
                      {formatCurrencyCents(goal.currentCents, defaultCurrency)} /{' '}
                      {formatCurrencyCents(goal.targetCents, defaultCurrency)}
                    </span>
                    <span className="font-semibold text-slate-900 dark:text-slate-100">
                      {percent}%
                    </span>
                  </div>
                  <div
                    role="progressbar"
                    aria-valuenow={percent}
                    aria-valuemin={0}
                    aria-valuemax={100}
                    aria-label={`${goal.title} savings progress`}
                    className="h-2.5 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800"
                  >
                    <div
                      className={`h-full transition-all duration-200 ${
                        percent >= 100
                          ? 'bg-emerald-600 dark:bg-emerald-500'
                          : 'bg-blue-600 dark:bg-blue-500'
                      }`}
                      style={{ width: `${percent}%` }}
                    />
                  </div>
                </div>

                {/* Inline Add Contribution Form */}
                {contribOpen && (
                  <form
                    onSubmit={(e) => handleContribSubmit(e, goal.id)}
                    className="rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/60 p-4 space-y-3"
                  >
                    <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-end">
                      <div className="sm:col-span-3">
                        <label
                          htmlFor={`contrib-amt-${goal.id}`}
                          className="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-1"
                        >
                          Amount ({defaultCurrency})
                        </label>
                        <input
                          id={`contrib-amt-${goal.id}`}
                          type="text"
                          inputMode="decimal"
                          value={contribAmount}
                          onChange={(e) => {
                            setContribAmount(e.target.value);
                            if (contribError) setContribError(null);
                          }}
                          placeholder="100.00"
                          className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 font-mono text-sm tabular-nums text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
                        />
                      </div>

                      <div className="sm:col-span-3">
                        <label
                          htmlFor={`contrib-date-${goal.id}`}
                          className="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-1"
                        >
                          Date
                        </label>
                        <input
                          id={`contrib-date-${goal.id}`}
                          type="date"
                          value={contribDate}
                          onChange={(e) => setContribDate(e.target.value)}
                          className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 font-mono text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
                        />
                      </div>

                      <div className="sm:col-span-4">
                        <label
                          htmlFor={`contrib-note-${goal.id}`}
                          className="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-1"
                        >
                          Note (optional)
                        </label>
                        <input
                          id={`contrib-note-${goal.id}`}
                          type="text"
                          maxLength={200}
                          value={contribNote}
                          onChange={(e) => setContribNote(e.target.value)}
                          placeholder="Monthly transfer"
                          className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
                        />
                      </div>

                      <div className="sm:col-span-2">
                        <button
                          type="submit"
                          className="w-full min-h-[38px] rounded-lg bg-emerald-600 px-3 py-2 text-xs font-medium text-white hover:bg-emerald-700 transition-colors"
                        >
                          Save
                        </button>
                      </div>
                    </div>

                    {contribError && (
                      <p className="text-xs font-medium text-red-600 dark:text-red-400">
                        {contribError}
                      </p>
                    )}
                  </form>
                )}

                {/* Contribution History */}
                <div className="pt-2 border-t border-slate-100 dark:border-slate-800 space-y-2">
                  <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                    Contribution History ({goal.contributions.length})
                  </h4>
                  {goal.contributions.length === 0 ? (
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      No contributions logged yet.
                    </p>
                  ) : (
                    <ul className="divide-y divide-slate-100 dark:divide-slate-800">
                      {goal.contributions.map((contrib) => (
                        <li
                          key={contrib.id}
                          className="py-2 flex items-center justify-between gap-3"
                        >
                          <div className="min-w-0 flex flex-wrap items-center gap-2 text-xs">
                            <span className="font-mono tabular-nums text-slate-500 dark:text-slate-400">
                              {contrib.date}
                            </span>
                            <span className="font-mono font-semibold tabular-nums text-emerald-600 dark:text-emerald-400">
                              +{formatCurrencyCents(contrib.amountCents, defaultCurrency)}
                            </span>
                            {contrib.note && (
                              <span className="text-slate-600 dark:text-slate-300 truncate">
                                {contrib.note}
                              </span>
                            )}
                          </div>

                          <ConfirmDeleteButton
                            onConfirm={() => onDeleteContribution(goal.id, contrib.id)}
                            label={`Delete contribution on ${contrib.date}`}
                          />
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
