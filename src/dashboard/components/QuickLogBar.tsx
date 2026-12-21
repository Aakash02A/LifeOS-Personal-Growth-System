import { Check, Droplets, Plus, Smile, Wallet, Wind, X } from 'lucide-react';
import { useEffect, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import type { MoodLog, MoodScore } from '../../modules/mind/types';
import {
  formatCurrencyCents,
  parseMajorInputToCents,
  type CurrencyCode,
} from '../../utils/format';

type QuickLogKind = 'water' | 'mood' | 'expense' | 'meditation';

const QUICK_MOOD_TAGS = ['calm', 'anxious', 'tired', 'productive', 'stressed', 'energized'];

interface QuickLogBarProps {
  todayWaterMl: number;
  waterTargetMl: number;
  todayMood: MoodLog | null;
  todayMeditationMinutes: number;
  todayExpenseCents: number;
  defaultCurrency: CurrencyCode;
  financeCategories: string[];
  onAddWater: (amountMl: number) => void;
  onSaveMood: (score: MoodScore, tags: string[], note: string) => void;
  onLogMeditation: (durationMinutes: number, notes: string) => void;
  onLogExpense: (amountCents: number, category: string, note: string) => void;
}

export function QuickLogBar({
  todayWaterMl,
  waterTargetMl,
  todayMood,
  todayMeditationMinutes,
  todayExpenseCents,
  defaultCurrency,
  financeCategories,
  onAddWater,
  onSaveMood,
  onLogMeditation,
  onLogExpense,
}: QuickLogBarProps) {
  const [activeKind, setActiveKind] = useState<QuickLogKind | null>(null);

  // Water state
  const [customWater, setCustomWater] = useState('');
  const [waterError, setWaterError] = useState<string | null>(null);

  // Mood state
  const [moodScore, setMoodScore] = useState<MoodScore>(todayMood?.score ?? 4);
  const [moodTags, setMoodTags] = useState<string[]>(todayMood?.tags ?? []);
  const [moodNote, setMoodNote] = useState(todayMood?.note ?? '');

  // Meditation state
  const [customMedMinutes, setCustomMedMinutes] = useState('');
  const [medNote, setMedNote] = useState('');
  const [medError, setMedError] = useState<string | null>(null);
  const [medSavedNotice, setMedSavedNotice] = useState<string | null>(null);

  // Expense state
  const defaultExpenseCategory =
    financeCategories.find((c) => c.toLowerCase() !== 'salary') ??
    financeCategories[0] ??
    'Other';
  const [expenseAmount, setExpenseAmount] = useState('');
  const [expenseCategory, setExpenseCategory] = useState(defaultExpenseCategory);
  const [expenseNote, setExpenseNote] = useState('');
  const [expenseError, setExpenseError] = useState<string | null>(null);
  const [expenseSavedNotice, setExpenseSavedNotice] = useState<string | null>(null);

  useEffect(() => {
    if (!activeKind) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setActiveKind(null);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activeKind]);

  const openMoodModal = () => {
    setMoodScore(todayMood?.score ?? 4);
    setMoodTags(todayMood?.tags ?? []);
    setMoodNote(todayMood?.note ?? '');
    setActiveKind('mood');
  };

  const openMeditationModal = () => {
    setCustomMedMinutes('');
    setMedNote('');
    setMedError(null);
    setMedSavedNotice(null);
    setActiveKind('meditation');
  };

  const openExpenseModal = () => {
    setExpenseAmount('');
    setExpenseCategory(defaultExpenseCategory);
    setExpenseNote('');
    setExpenseError(null);
    setExpenseSavedNotice(null);
    setActiveKind('expense');
  };

  const handleCustomWaterSubmit = (event: FormEvent) => {
    event.preventDefault();
    const amount = Math.round(Number(customWater));
    if (!customWater || !Number.isFinite(amount) || amount < 1 || amount > 10000) {
      setWaterError('Enter a valid amount between 1 and 10,000 ml.');
      return;
    }
    onAddWater(amount);
    setCustomWater('');
    setWaterError(null);
  };

  const handleSaveMoodSubmit = (event: FormEvent) => {
    event.preventDefault();
    onSaveMood(moodScore, moodTags, moodNote);
    setActiveKind(null);
  };

  const handleQuickMedPreset = (minutes: number) => {
    onLogMeditation(minutes, medNote);
    setMedNote('');
    setMedError(null);
    setMedSavedNotice(`Logged ${minutes} min.`);
  };

  const handleCustomMedSubmit = (event: FormEvent) => {
    event.preventDefault();
    const mins = Math.round(Number(customMedMinutes));
    if (!customMedMinutes || !Number.isFinite(mins) || mins < 1 || mins > 600) {
      setMedError('Enter a duration between 1 and 600 minutes.');
      return;
    }
    onLogMeditation(mins, medNote);
    setCustomMedMinutes('');
    setMedNote('');
    setMedError(null);
    setMedSavedNotice(`Logged ${mins} min.`);
  };

  const toggleMoodTag = (tag: string) => {
    setMoodTags((prev) =>
      prev.includes(tag) ? prev.filter((t) => t !== tag) : [...prev, tag],
    );
  };

  const handleExpenseSubmit = (event: FormEvent) => {
    event.preventDefault();
    const amountCents = parseMajorInputToCents(expenseAmount);
    if (amountCents === null || amountCents <= 0) {
      setExpenseError('Enter a valid amount greater than 0.');
      return;
    }
    onLogExpense(amountCents, expenseCategory, expenseNote);
    setExpenseAmount('');
    setExpenseNote('');
    setExpenseError(null);
    setExpenseSavedNotice(
      `Logged ${formatCurrencyCents(amountCents, defaultCurrency)} under ${expenseCategory}.`,
    );
  };

  return (
    <>
      <div
        role="group"
        aria-label="Quick log actions"
        className="flex flex-wrap items-center gap-2"
      >
        <button
          type="button"
          onClick={() => {
            setWaterError(null);
            setActiveKind('water');
          }}
          className="min-h-[42px] inline-flex items-center gap-2 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-3.5 py-2 text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 hover:border-slate-300 dark:hover:border-slate-700 transition-colors whitespace-nowrap"
        >
          <Droplets className="h-4 w-4 text-[#0E9F6E] dark:text-[#34D399] shrink-0" aria-hidden="true" />
          <span>Water</span>
        </button>

        <button
          type="button"
          onClick={openMoodModal}
          className="min-h-[42px] inline-flex items-center gap-2 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-3.5 py-2 text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 hover:border-slate-300 dark:hover:border-slate-700 transition-colors whitespace-nowrap"
        >
          <Smile className="h-4 w-4 text-[#0E9F6E] dark:text-[#34D399] shrink-0" aria-hidden="true" />
          <span>Mood</span>
        </button>

        <button
          type="button"
          onClick={openExpenseModal}
          className="min-h-[42px] inline-flex items-center gap-2 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-3.5 py-2 text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 hover:border-slate-300 dark:hover:border-slate-700 transition-colors whitespace-nowrap"
        >
          <Wallet className="h-4 w-4 text-[#0E9F6E] dark:text-[#34D399] shrink-0" aria-hidden="true" />
          <span>Expense</span>
        </button>

        <button
          type="button"
          onClick={openMeditationModal}
          className="min-h-[42px] inline-flex items-center gap-2 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-3.5 py-2 text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 hover:border-slate-300 dark:hover:border-slate-700 transition-colors whitespace-nowrap"
        >
          <Wind className="h-4 w-4 text-[#0E9F6E] dark:text-[#34D399] shrink-0" aria-hidden="true" />
          <span>Meditation</span>
        </button>
      </div>

      {/* Live Water Quick-Log Modal */}
      {activeKind === 'water' && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="fixed inset-0 bg-slate-950/50 backdrop-blur-xs"
            onClick={() => setActiveKind(null)}
            aria-hidden="true"
          />
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="quick-water-modal-title"
            className="relative z-10 w-full max-w-md rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-4 shadow-lg"
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <Droplets
                  className="h-5 w-5 text-blue-600 dark:text-blue-400 shrink-0"
                  aria-hidden="true"
                />
                <div>
                  <h3
                    id="quick-water-modal-title"
                    className="text-base font-semibold text-slate-900 dark:text-slate-100"
                  >
                    Quick Log Water
                  </h3>
                  <p className="font-mono text-xs tabular-nums text-slate-500 dark:text-slate-400">
                    Today: {todayWaterMl.toLocaleString()} / {waterTargetMl.toLocaleString()} ml
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setActiveKind(null)}
                aria-label="Close modal"
                className="min-h-[36px] min-w-[36px] inline-flex items-center justify-center rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={() => onAddWater(250)}
                className="flex-1 min-h-[42px] inline-flex items-center justify-center gap-1.5 rounded-lg bg-blue-600 px-3 py-2 text-sm font-medium text-white hover:bg-blue-700 transition-colors whitespace-nowrap"
              >
                +250 ml
              </button>
              <button
                type="button"
                onClick={() => onAddWater(500)}
                className="flex-1 min-h-[42px] inline-flex items-center justify-center gap-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-sm font-medium text-slate-800 dark:text-slate-100 hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors whitespace-nowrap"
              >
                +500 ml
              </button>
            </div>

            <form onSubmit={handleCustomWaterSubmit} className="space-y-1.5">
              <div className="flex items-center gap-2">
                <input
                  type="number"
                  min={1}
                  max={10000}
                  value={customWater}
                  onChange={(e) => {
                    setCustomWater(e.target.value);
                    if (waterError) setWaterError(null);
                  }}
                  placeholder="Custom amount (ml)"
                  aria-label="Custom water amount in ml"
                  className="flex-1 min-w-0 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 font-mono text-sm tabular-nums text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
                <button
                  type="submit"
                  className="min-h-[40px] inline-flex items-center gap-1.5 rounded-lg border border-slate-300 dark:border-slate-700 px-3.5 py-2 text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors whitespace-nowrap"
                >
                  <Plus className="h-4 w-4" aria-hidden="true" />
                  Add
                </button>
              </div>
              {waterError && (
                <p className="text-xs font-medium text-red-600 dark:text-red-400">
                  {waterError}
                </p>
              )}
            </form>

            <div className="pt-2 flex items-center justify-between gap-2 border-t border-slate-100 dark:border-slate-800">
              <Link
                to="/health"
                onClick={() => setActiveKind(null)}
                className="text-xs font-medium text-blue-600 dark:text-blue-400 hover:underline"
              >
                Open Physical Health
              </Link>
              <button
                type="button"
                onClick={() => setActiveKind(null)}
                className="min-h-[38px] px-4 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors whitespace-nowrap"
              >
                Done
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Live Mood Quick-Log Modal */}
      {activeKind === 'mood' && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="fixed inset-0 bg-slate-950/50 backdrop-blur-xs"
            onClick={() => setActiveKind(null)}
            aria-hidden="true"
          />
          <form
            onSubmit={handleSaveMoodSubmit}
            role="dialog"
            aria-modal="true"
            aria-labelledby="quick-mood-modal-title"
            className="relative z-10 w-full max-w-md rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-4 shadow-lg"
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <Smile
                  className="h-5 w-5 text-emerald-600 dark:text-emerald-400 shrink-0"
                  aria-hidden="true"
                />
                <div>
                  <h3
                    id="quick-mood-modal-title"
                    className="text-base font-semibold text-slate-900 dark:text-slate-100"
                  >
                    {todayMood ? "Update Today's Mood" : "Log Today's Mood"}
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Rate 1 (Low) to 5 (Great)
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setActiveKind(null)}
                aria-label="Close modal"
                className="min-h-[36px] min-w-[36px] inline-flex items-center justify-center rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            <div className="grid grid-cols-5 gap-2" role="group" aria-label="Mood rating">
              {([1, 2, 3, 4, 5] as const).map((val) => {
                const active = moodScore === val;
                return (
                  <button
                    key={val}
                    type="button"
                    onClick={() => setMoodScore(val)}
                    aria-pressed={active}
                    className={`min-h-[42px] rounded-lg border font-mono text-sm font-semibold tabular-nums transition-colors ${
                      active
                        ? 'border-emerald-600 bg-emerald-600 text-white'
                        : 'border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'
                    }`}
                  >
                    {val}
                  </button>
                );
              })}
            </div>

            <div className="flex flex-wrap gap-1.5">
              {QUICK_MOOD_TAGS.map((tag) => {
                const active = moodTags.includes(tag);
                return (
                  <button
                    key={tag}
                    type="button"
                    onClick={() => toggleMoodTag(tag)}
                    aria-pressed={active}
                    className={`px-2.5 py-1 rounded-md border text-xs font-medium transition-colors ${
                      active
                        ? 'border-blue-600 bg-blue-50 text-blue-700 dark:bg-blue-950/60 dark:text-blue-300'
                        : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'
                    }`}
                  >
                    #{tag}
                  </button>
                );
              })}
            </div>

            <input
              type="text"
              maxLength={1000}
              value={moodNote}
              onChange={(e) => setMoodNote(e.target.value)}
              placeholder="Optional note..."
              aria-label="Mood note"
              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
            />

            <div className="pt-2 flex items-center justify-between gap-2 border-t border-slate-100 dark:border-slate-800">
              <Link
                to="/mind"
                onClick={() => setActiveKind(null)}
                className="text-xs font-medium text-blue-600 dark:text-blue-400 hover:underline"
              >
                Open Mental Health
              </Link>
              <button
                type="submit"
                className="min-h-[38px] inline-flex items-center gap-1.5 px-4 py-1.5 rounded-lg bg-blue-600 text-sm font-medium text-white hover:bg-blue-700 transition-colors whitespace-nowrap"
              >
                <Check className="h-4 w-4" aria-hidden="true" />
                Save Mood
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Live Meditation Quick-Log Modal */}
      {activeKind === 'meditation' && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="fixed inset-0 bg-slate-950/50 backdrop-blur-xs"
            onClick={() => setActiveKind(null)}
            aria-hidden="true"
          />
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="quick-meditation-modal-title"
            className="relative z-10 w-full max-w-md rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-4 shadow-lg"
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <Wind
                  className="h-5 w-5 text-teal-600 dark:text-teal-400 shrink-0"
                  aria-hidden="true"
                />
                <div>
                  <h3
                    id="quick-meditation-modal-title"
                    className="text-base font-semibold text-slate-900 dark:text-slate-100"
                  >
                    Quick Log Meditation
                  </h3>
                  <p className="font-mono text-xs tabular-nums text-slate-500 dark:text-slate-400">
                    Today: {todayMeditationMinutes} min
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setActiveKind(null)}
                aria-label="Close modal"
                className="min-h-[36px] min-w-[36px] inline-flex items-center justify-center rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            <input
              type="text"
              maxLength={500}
              value={medNote}
              onChange={(e) => setMedNote(e.target.value)}
              placeholder="Optional note (e.g. Morning breathing)"
              aria-label="Meditation note"
              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
            />

            <div className="grid grid-cols-4 gap-2">
              {[5, 10, 15, 20].map((mins) => (
                <button
                  key={mins}
                  type="button"
                  onClick={() => handleQuickMedPreset(mins)}
                  className="min-h-[40px] rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 font-mono text-xs font-semibold text-slate-800 dark:text-slate-100 hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors"
                >
                  +{mins}m
                </button>
              ))}
            </div>

            <form onSubmit={handleCustomMedSubmit} className="space-y-1.5">
              <div className="flex items-center gap-2">
                <input
                  type="number"
                  min={1}
                  max={600}
                  value={customMedMinutes}
                  onChange={(e) => {
                    setCustomMedMinutes(e.target.value);
                    if (medError) setMedError(null);
                  }}
                  placeholder="Custom minutes"
                  aria-label="Custom meditation minutes"
                  className="flex-1 min-w-0 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 font-mono text-sm tabular-nums text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
                <button
                  type="submit"
                  className="min-h-[40px] inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-3.5 py-2 text-sm font-medium text-white hover:bg-blue-700 transition-colors whitespace-nowrap"
                >
                  <Plus className="h-4 w-4" aria-hidden="true" />
                  Log
                </button>
              </div>
              {medError && (
                <p className="text-xs font-medium text-red-600 dark:text-red-400">
                  {medError}
                </p>
              )}
              {medSavedNotice && (
                <p className="text-xs font-medium text-emerald-600 dark:text-emerald-400">
                  {medSavedNotice}
                </p>
              )}
            </form>

            <div className="pt-2 flex items-center justify-between gap-2 border-t border-slate-100 dark:border-slate-800">
              <Link
                to="/mind"
                onClick={() => setActiveKind(null)}
                className="text-xs font-medium text-blue-600 dark:text-blue-400 hover:underline"
              >
                Open Meditation Timer
              </Link>
              <button
                type="button"
                onClick={() => setActiveKind(null)}
                className="min-h-[38px] px-4 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors whitespace-nowrap"
              >
                Done
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Live Expense Quick-Log Modal */}
      {activeKind === 'expense' && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="fixed inset-0 bg-slate-950/50 backdrop-blur-xs"
            onClick={() => setActiveKind(null)}
            aria-hidden="true"
          />
          <form
            onSubmit={handleExpenseSubmit}
            role="dialog"
            aria-modal="true"
            aria-labelledby="quick-expense-modal-title"
            className="relative z-10 w-full max-w-md rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-4 shadow-lg"
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <Wallet
                  className="h-5 w-5 text-blue-600 dark:text-blue-400 shrink-0"
                  aria-hidden="true"
                />
                <div>
                  <h3
                    id="quick-expense-modal-title"
                    className="text-base font-semibold text-slate-900 dark:text-slate-100"
                  >
                    Quick Log Expense
                  </h3>
                  <p className="font-mono text-xs tabular-nums text-slate-500 dark:text-slate-400">
                    Today: {formatCurrencyCents(todayExpenseCents, defaultCurrency)}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setActiveKind(null)}
                aria-label="Close modal"
                className="min-h-[36px] min-w-[36px] inline-flex items-center justify-center rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label
                  htmlFor="quick-expense-amount"
                  className="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-1"
                >
                  Amount ({defaultCurrency})
                </label>
                <input
                  id="quick-expense-amount"
                  type="text"
                  inputMode="decimal"
                  value={expenseAmount}
                  onChange={(e) => {
                    setExpenseAmount(e.target.value);
                    if (expenseError) setExpenseError(null);
                    if (expenseSavedNotice) setExpenseSavedNotice(null);
                  }}
                  placeholder="12.50"
                  className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 font-mono text-sm tabular-nums text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div>
                <label
                  htmlFor="quick-expense-category"
                  className="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-1"
                >
                  Category
                </label>
                <select
                  id="quick-expense-category"
                  value={expenseCategory}
                  onChange={(e) => setExpenseCategory(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  {financeCategories.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label
                htmlFor="quick-expense-note"
                className="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-1"
              >
                Note (optional)
              </label>
              <input
                id="quick-expense-note"
                type="text"
                maxLength={300}
                value={expenseNote}
                onChange={(e) => setExpenseNote(e.target.value)}
                placeholder="Coffee, transit..."
                className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>

            {expenseError && (
              <p className="text-xs font-medium text-red-600 dark:text-red-400">
                {expenseError}
              </p>
            )}
            {expenseSavedNotice && (
              <p className="text-xs font-medium text-emerald-600 dark:text-emerald-400">
                {expenseSavedNotice}
              </p>
            )}

            <div className="pt-2 flex items-center justify-between gap-2 border-t border-slate-100 dark:border-slate-800">
              <Link
                to="/money"
                onClick={() => setActiveKind(null)}
                className="text-xs font-medium text-blue-600 dark:text-blue-400 hover:underline"
              >
                Open Financial Management
              </Link>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setActiveKind(null)}
                  className="min-h-[38px] px-3.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors whitespace-nowrap"
                >
                  Done
                </button>
                <button
                  type="submit"
                  className="min-h-[38px] inline-flex items-center gap-1.5 px-4 py-1.5 rounded-lg bg-blue-600 text-sm font-medium text-white hover:bg-blue-700 transition-colors whitespace-nowrap"
                >
                  <Plus className="h-4 w-4" aria-hidden="true" />
                  Log
                </button>
              </div>
            </div>
          </form>
        </div>
      )}
    </>
  );
}
