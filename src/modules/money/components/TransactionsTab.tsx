import { Check, Pencil, Plus, X } from 'lucide-react';
import { useMemo, useState, type FormEvent } from 'react';
import { ConfirmDeleteButton } from '../../../components/ConfirmDeleteButton';
import { getLocalDateString } from '../../../utils/date';
import {
  centsToMajorInputString,
  formatCurrencyCents,
  parseMajorInputToCents,
  type CurrencyCode,
} from '../../../utils/format';
import type { UpsertTransactionInput } from '../services/moneyService';
import type { Transaction, TransactionType } from '../types';

interface TransactionsTabProps {
  transactions: Transaction[];
  categories: string[];
  defaultCurrency: CurrencyCode;
  onSaveTransaction: (input: UpsertTransactionInput) => void;
  onDeleteTransaction: (id: string) => void;
}

export function TransactionsTab({
  transactions,
  categories,
  defaultCurrency,
  onSaveTransaction,
  onDeleteTransaction,
}: TransactionsTabProps) {
  const today = getLocalDateString();
  const currentMonth = today.slice(0, 7);

  const [editingId, setEditingId] = useState<string | null>(null);
  const [type, setType] = useState<TransactionType>('expense');
  const [amountInput, setAmountInput] = useState('');
  const [category, setCategory] = useState<string>(categories[0] ?? 'Other');
  const [date, setDate] = useState(today);
  const [note, setNote] = useState('');
  const [error, setError] = useState<string | null>(null);

  const [filterMonth, setFilterMonth] = useState<string>(currentMonth);
  const [filterCategory, setFilterCategory] = useState<string>('all');

  const selectableCategories = useMemo(() => {
    const set = new Set(categories);
    if (category && !set.has(category)) {
      set.add(category);
    }
    return Array.from(set);
  }, [categories, category]);

  const filterCategoryOptions = useMemo(() => {
    const set = new Set(categories);
    for (const tx of transactions) {
      if (tx.category) set.add(tx.category);
    }
    return Array.from(set);
  }, [categories, transactions]);

  const resetForm = () => {
    setEditingId(null);
    setType('expense');
    setAmountInput('');
    setCategory(categories[0] ?? 'Other');
    setDate(today);
    setNote('');
    setError(null);
  };

  const startEdit = (tx: Transaction) => {
    setEditingId(tx.id);
    setType(tx.type);
    setAmountInput(centsToMajorInputString(tx.amountCents));
    setCategory(tx.category);
    setDate(tx.date);
    setNote(tx.note);
    setError(null);
  };

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    const amountCents = parseMajorInputToCents(amountInput);
    if (amountCents === null || amountCents <= 0) {
      setError('Enter a valid amount greater than 0 (up to 2 decimal places).');
      return;
    }
    if (!category.trim()) {
      setError('Select a category.');
      return;
    }
    if (!date) {
      setError('Select a date.');
      return;
    }

    onSaveTransaction({
      id: editingId ?? undefined,
      type,
      amountCents,
      category,
      date,
      note,
    });

    if (editingId) {
      resetForm();
    } else {
      setAmountInput('');
      setNote('');
      setError(null);
    }
  };

  const filteredTransactions = useMemo(() => {
    return transactions.filter((tx) => {
      if (filterMonth !== 'all' && !tx.date.startsWith(`${filterMonth}-`)) {
        return false;
      }
      if (
        filterCategory !== 'all' &&
        tx.category.toLowerCase() !== filterCategory.toLowerCase()
      ) {
        return false;
      }
      return true;
    });
  }, [transactions, filterMonth, filterCategory]);

  const totals = useMemo(() => {
    let incomeCents = 0;
    let expenseCents = 0;
    for (const tx of filteredTransactions) {
      if (tx.type === 'income') {
        incomeCents += tx.amountCents;
      } else {
        expenseCents += tx.amountCents;
      }
    }
    return {
      incomeCents,
      expenseCents,
      netCents: incomeCents - expenseCents,
    };
  }, [filteredTransactions]);

  return (
    <div className="space-y-6">
      {/* Fast-add / Edit Transaction Form */}
      <form
        onSubmit={handleSubmit}
        className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4"
      >
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
            {editingId ? 'Edit Transaction' : 'Fast-Add Transaction'}
          </h2>
          {editingId && (
            <button
              type="button"
              onClick={resetForm}
              className="inline-flex items-center gap-1 text-xs font-medium text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200"
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
              Cancel edit
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-3 items-end">
          {/* Type Toggle */}
          <div className="lg:col-span-2">
            <span className="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-1">
              Type
            </span>
            <div
              role="group"
              aria-label="Transaction type"
              className="grid grid-cols-2 rounded-lg border border-slate-300 dark:border-slate-700 overflow-hidden"
            >
              <button
                type="button"
                onClick={() => setType('expense')}
                aria-pressed={type === 'expense'}
                className={`min-h-[38px] text-xs font-medium transition-colors ${
                  type === 'expense'
                    ? 'bg-red-600 text-white'
                    : 'bg-white dark:bg-slate-950 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'
                }`}
              >
                Expense
              </button>
              <button
                type="button"
                onClick={() => setType('income')}
                aria-pressed={type === 'income'}
                className={`min-h-[38px] text-xs font-medium transition-colors ${
                  type === 'income'
                    ? 'bg-emerald-600 text-white'
                    : 'bg-white dark:bg-slate-950 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'
                }`}
              >
                Income
              </button>
            </div>
          </div>

          {/* Amount */}
          <div className="lg:col-span-2">
            <label
              htmlFor="tx-amount"
              className="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-1"
            >
              Amount ({defaultCurrency})
            </label>
            <input
              id="tx-amount"
              type="text"
              inputMode="decimal"
              value={amountInput}
              onChange={(e) => {
                setAmountInput(e.target.value);
                if (error) setError(null);
              }}
              placeholder="0.00"
              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 font-mono text-sm tabular-nums text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          {/* Category */}
          <div className="lg:col-span-2">
            <label
              htmlFor="tx-category"
              className="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-1"
            >
              Category
            </label>
            <select
              id="tx-category"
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

          {/* Date */}
          <div className="lg:col-span-2">
            <label
              htmlFor="tx-date"
              className="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-1"
            >
              Date
            </label>
            <input
              id="tx-date"
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 font-mono text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          {/* Note */}
          <div className="lg:col-span-2">
            <label
              htmlFor="tx-note"
              className="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-1"
            >
              Note (optional)
            </label>
            <input
              id="tx-note"
              type="text"
              maxLength={300}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Groceries, rent..."
              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          {/* Submit */}
          <div className="lg:col-span-2">
            <button
              type="submit"
              className="w-full min-h-[40px] inline-flex items-center justify-center gap-1.5 rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 transition-colors whitespace-nowrap"
            >
              {editingId ? (
                <>
                  <Check className="h-4 w-4" aria-hidden="true" />
                  Save
                </>
              ) : (
                <>
                  <Plus className="h-4 w-4" aria-hidden="true" />
                  Add
                </>
              )}
            </button>
          </div>
        </div>

        {error && (
          <p className="text-xs font-medium text-red-600 dark:text-red-400">
            {error}
          </p>
        )}
      </form>

      {/* Filters & Summary Bar */}
      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-2">
            <label
              htmlFor="tx-filter-month"
              className="text-xs font-medium text-slate-500 dark:text-slate-400"
            >
              Month
            </label>
            <input
              id="tx-filter-month"
              type="month"
              value={filterMonth === 'all' ? '' : filterMonth}
              onChange={(e) => setFilterMonth(e.target.value || 'all')}
              className="rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-2.5 py-1.5 font-mono text-xs text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
            {filterMonth !== 'all' ? (
              <button
                type="button"
                onClick={() => setFilterMonth('all')}
                className="text-xs font-medium text-blue-600 dark:text-blue-400 hover:underline whitespace-nowrap"
              >
                All months
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setFilterMonth(currentMonth)}
                className="text-xs font-medium text-blue-600 dark:text-blue-400 hover:underline whitespace-nowrap"
              >
                This month
              </button>
            )}
          </div>

          <div className="flex items-center gap-2">
            <label
              htmlFor="tx-filter-category"
              className="text-xs font-medium text-slate-500 dark:text-slate-400"
            >
              Category
            </label>
            <select
              id="tx-filter-category"
              value={filterCategory}
              onChange={(e) => setFilterCategory(e.target.value)}
              className="rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-2.5 py-1.5 text-xs text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="all">All categories</option>
              {filterCategoryOptions.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-4 text-xs font-mono tabular-nums">
          <span className="text-emerald-600 dark:text-emerald-400">
            In: {formatCurrencyCents(totals.incomeCents, defaultCurrency)}
          </span>
          <span className="text-red-600 dark:text-red-400">
            Out: {formatCurrencyCents(totals.expenseCents, defaultCurrency)}
          </span>
          <span className="font-semibold text-slate-900 dark:text-slate-100">
            Net: {formatCurrencyCents(totals.netCents, defaultCurrency)}
          </span>
        </div>
      </div>

      {/* Transaction History */}
      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden">
        <div className="px-5 py-3.5 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
          <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
            Transactions
          </h3>
          <span className="font-mono text-xs tabular-nums text-slate-500 dark:text-slate-400">
            {filteredTransactions.length} shown
          </span>
        </div>

        {filteredTransactions.length === 0 ? (
          <div className="p-8 text-center space-y-1">
            <p className="text-sm font-medium text-slate-700 dark:text-slate-300">
              No transactions match the current filter
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Add an income or expense above, or clear filters to view older entries.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {filteredTransactions.map((tx) => {
              const isIncome = tx.type === 'income';
              return (
                <div
                  key={tx.id}
                  className="p-4 flex items-center justify-between gap-3"
                >
                  <div className="min-w-0 flex-1 space-y-0.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-xs tabular-nums text-slate-500 dark:text-slate-400">
                        {tx.date}
                      </span>
                      <span className="text-xs font-medium px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300">
                        {tx.category}
                      </span>
                      <span
                        className={`text-[11px] font-medium px-2 py-0.5 rounded-md capitalize ${
                          isIncome
                            ? 'bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300'
                            : 'bg-red-50 dark:bg-red-950/50 text-red-700 dark:text-red-300'
                        }`}
                      >
                        {tx.type}
                      </span>
                    </div>
                    {tx.note && (
                      <p className="text-sm text-slate-700 dark:text-slate-300 break-words">
                        {tx.note}
                      </p>
                    )}
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <span
                      className={`font-mono text-sm font-semibold tabular-nums ${
                        isIncome
                          ? 'text-emerald-600 dark:text-emerald-400'
                          : 'text-slate-900 dark:text-slate-100'
                      }`}
                    >
                      {isIncome ? '+' : '-'}
                      {formatCurrencyCents(tx.amountCents, defaultCurrency)}
                    </span>

                    <button
                      type="button"
                      onClick={() => startEdit(tx)}
                      aria-label={`Edit transaction ${tx.category} on ${tx.date}`}
                      className="min-h-[36px] min-w-[36px] inline-flex items-center justify-center rounded-md text-slate-400 hover:text-blue-600 dark:hover:text-blue-400 hover:bg-blue-50 dark:hover:bg-blue-950/30 transition-colors"
                    >
                      <Pencil className="h-4 w-4" aria-hidden="true" />
                    </button>

                    <ConfirmDeleteButton
                      onConfirm={() => onDeleteTransaction(tx.id)}
                      label={`Delete ${tx.type} transaction ${tx.category} on ${tx.date}`}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
