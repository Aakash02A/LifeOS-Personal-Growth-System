import { AlertTriangle, Check, Pencil, Plus } from 'lucide-react';
import { useMemo, useState, type FormEvent } from 'react';
import { ConfirmDeleteButton } from '../../../components/ConfirmDeleteButton';
import { getLocalDateString } from '../../../utils/date';
import {
  centsToMajorInputString,
  formatCurrencyCents,
  parseMajorInputToCents,
  type CurrencyCode,
} from '../../../utils/format';
import { computeBudgetStatuses } from '../services/moneyScore';
import type { UpsertBudgetInput } from '../services/moneyService';
import type { Budget, Transaction } from '../types';

interface BudgetsTabProps {
  budgets: Budget[];
  transactions: Transaction[];
  categories: string[];
  defaultCurrency: CurrencyCode;
  onSaveBudget: (input: UpsertBudgetInput) => void;
  onDeleteBudget: (id: string) => void;
}

export function BudgetsTab({
  budgets,
  transactions,
  categories,
  defaultCurrency,
  onSaveBudget,
  onDeleteBudget,
}: BudgetsTabProps) {
  const currentMonth = getLocalDateString().slice(0, 7);

  const [month, setMonth] = useState(currentMonth);
  const [category, setCategory] = useState(categories[0] ?? 'Food');
  const [limitInput, setLimitInput] = useState('');
  const [isEditingExisting, setIsEditingExisting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const selectableCategories = useMemo(() => {
    const set = new Set(categories);
    if (category && !set.has(category)) {
      set.add(category);
    }
    return Array.from(set);
  }, [categories, category]);

  const statuses = useMemo(
    () => computeBudgetStatuses(month, budgets, transactions),
    [month, budgets, transactions],
  );

  const summary = useMemo(() => {
    const totalLimitCents = statuses.reduce((s, item) => s + item.budget.limitCents, 0);
    const totalSpentCents = statuses.reduce((s, item) => s + item.spentCents, 0);
    return {
      totalLimitCents,
      totalSpentCents,
      remainingCents: totalLimitCents - totalSpentCents,
    };
  }, [statuses]);

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    if (!/^\d{4}-\d{2}$/.test(month)) {
      setError('Select a valid month.');
      return;
    }
    if (!category.trim()) {
      setError('Select a category.');
      return;
    }
    const limitCents = parseMajorInputToCents(limitInput);
    if (limitCents === null || limitCents <= 0) {
      setError('Enter a valid monthly limit greater than 0.');
      return;
    }

    onSaveBudget({
      month,
      category,
      limitCents,
    });
    setLimitInput('');
    setIsEditingExisting(false);
    setError(null);
  };

  const handleEdit = (budget: Budget) => {
    setMonth(budget.month);
    setCategory(budget.category);
    setLimitInput(centsToMajorInputString(budget.limitCents));
    setIsEditingExisting(true);
    setError(null);
  };

  return (
    <div className="space-y-6">
      {/* Month Selection & Budget Form */}
      <form
        onSubmit={handleSubmit}
        className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4"
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              {isEditingExisting ? 'Update Category Budget' : 'Set Monthly Category Budget'}
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Progress bars turn amber at 80% and red at 100% of your monthly limit.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <label
              htmlFor="budget-month"
              className="text-xs font-medium text-slate-500 dark:text-slate-400"
            >
              Month
            </label>
            <input
              id="budget-month"
              type="month"
              value={month}
              onChange={(e) => {
                if (e.target.value) setMonth(e.target.value);
              }}
              className="rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-1.5 font-mono text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-end">
          <div className="sm:col-span-5">
            <label
              htmlFor="budget-category"
              className="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-1"
            >
              Category
            </label>
            <select
              id="budget-category"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              {selectableCategories.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>

          <div className="sm:col-span-4">
            <label
              htmlFor="budget-limit"
              className="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-1"
            >
              Monthly Limit ({defaultCurrency})
            </label>
            <input
              id="budget-limit"
              type="text"
              inputMode="decimal"
              value={limitInput}
              onChange={(e) => {
                setLimitInput(e.target.value);
                if (error) setError(null);
              }}
              placeholder="500.00"
              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 font-mono text-sm tabular-nums text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          <div className="sm:col-span-3 flex items-center gap-2">
            <button
              type="submit"
              className="flex-1 min-h-[40px] inline-flex items-center justify-center gap-1.5 rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 transition-colors whitespace-nowrap"
            >
              {isEditingExisting ? (
                <>
                  <Check className="h-4 w-4" aria-hidden="true" />
                  Update
                </>
              ) : (
                <>
                  <Plus className="h-4 w-4" aria-hidden="true" />
                  Save Budget
                </>
              )}
            </button>
            {isEditingExisting && (
              <button
                type="button"
                onClick={() => {
                  setIsEditingExisting(false);
                  setLimitInput('');
                  setError(null);
                }}
                className="min-h-[40px] px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800"
              >
                Cancel
              </button>
            )}
          </div>
        </div>

        {error && (
          <p className="text-xs font-medium text-red-600 dark:text-red-400">
            {error}
          </p>
        )}
      </form>

      {/* Monthly Budget Summary */}
      {statuses.length > 0 && (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 space-y-1">
            <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
              Total Budgeted ({month})
            </span>
            <p className="font-mono text-xl font-semibold tabular-nums text-slate-900 dark:text-slate-100">
              {formatCurrencyCents(summary.totalLimitCents, defaultCurrency)}
            </p>
          </div>
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 space-y-1">
            <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
              Spent in Budgeted Categories
            </span>
            <p className="font-mono text-xl font-semibold tabular-nums text-slate-900 dark:text-slate-100">
              {formatCurrencyCents(summary.totalSpentCents, defaultCurrency)}
            </p>
          </div>
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 space-y-1">
            <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
              Remaining
            </span>
            <p
              className={`font-mono text-xl font-semibold tabular-nums ${
                summary.remainingCents < 0
                  ? 'text-red-600 dark:text-red-400'
                  : 'text-emerald-600 dark:text-emerald-400'
              }`}
            >
              {formatCurrencyCents(summary.remainingCents, defaultCurrency)}
            </p>
          </div>
        </div>
      )}

      {/* Budget List */}
      {statuses.length === 0 ? (
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-8 text-center space-y-1">
          <p className="text-sm font-medium text-slate-700 dark:text-slate-300">
            No category budgets set for {month}
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Add a monthly category limit above to track your spending pace.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {statuses.map(({ budget, spentCents, remainingCents, percent, level }) => {
            const barWidth = Math.min(100, percent);
            const barColorClass =
              level === 'exceeded'
                ? 'bg-red-600 dark:bg-red-500'
                : level === 'warning'
                  ? 'bg-amber-500 dark:bg-amber-400'
                  : 'bg-blue-600 dark:bg-blue-500';
            const badgeTextClass =
              level === 'exceeded'
                ? 'text-red-600 dark:text-red-400'
                : level === 'warning'
                  ? 'text-amber-600 dark:text-amber-400'
                  : 'text-slate-600 dark:text-slate-300';

            return (
              <div
                key={budget.id}
                className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-3"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                      {budget.category}
                    </h3>
                    {level !== 'ok' && (
                      <span
                        className={`inline-flex items-center gap-1 text-xs font-medium ${badgeTextClass}`}
                      >
                        <AlertTriangle className="h-3.5 w-3.5" aria-hidden="true" />
                        {level === 'exceeded' ? 'Over limit' : '80%+ used'}
                      </span>
                    )}
                  </div>

                  <div className="flex items-center gap-2">
                    <span className="font-mono text-xs tabular-nums text-slate-600 dark:text-slate-300">
                      {formatCurrencyCents(spentCents, defaultCurrency)} /{' '}
                      {formatCurrencyCents(budget.limitCents, defaultCurrency)} ({percent}%)
                    </span>

                    <button
                      type="button"
                      onClick={() => handleEdit(budget)}
                      aria-label={`Edit ${budget.category} budget`}
                      className="min-h-[36px] min-w-[36px] inline-flex items-center justify-center rounded-md text-slate-400 hover:text-blue-600 dark:hover:text-blue-400 hover:bg-blue-50 dark:hover:bg-blue-950/30 transition-colors"
                    >
                      <Pencil className="h-4 w-4" aria-hidden="true" />
                    </button>

                    <ConfirmDeleteButton
                      onConfirm={() => onDeleteBudget(budget.id)}
                      label={`Delete ${budget.category} budget for ${budget.month}`}
                    />
                  </div>
                </div>

                <div
                  role="progressbar"
                  aria-valuenow={percent}
                  aria-valuemin={0}
                  aria-valuemax={100}
                  aria-label={`${budget.category} budget usage`}
                  className="h-2.5 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800"
                >
                  <div
                    className={`h-full transition-all duration-200 ${barColorClass}`}
                    style={{ width: `${barWidth}%` }}
                  />
                </div>

                <p className="font-mono text-xs tabular-nums text-slate-500 dark:text-slate-400">
                  {remainingCents >= 0
                    ? `${formatCurrencyCents(remainingCents, defaultCurrency)} remaining`
                    : `${formatCurrencyCents(Math.abs(remainingCents), defaultCurrency)} over budget`}
                </p>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
