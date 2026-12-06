import { BarChart3, Pencil, Plus } from 'lucide-react';
import { useEffect, useRef, useState, type FormEvent } from 'react';
import type { LocalDateString, WeekStartDay } from '../../../types/common';
import {
  getWeekStartDate,
  type UpsertWeeklyReviewInput,
} from '../services/disciplineService';
import type { PillarRatings, WeeklyReview } from '../types';
import { ConfirmDeleteButton } from '../../../components/ConfirmDeleteButton';

interface WeeklyReviewPrefillData {
  weekStartDate: LocalDateString;
  wins: string;
  lessons: string;
  changes: string;
  ratings: PillarRatings;
}

interface ReviewsTabProps {
  reviews: WeeklyReview[];
  weekStartDay: WeekStartDay;
  initialWeekStartDate?: LocalDateString | null;
  autoPrefill?: boolean;
  onBuildWeekPrefill?: (weekStartDate: LocalDateString) => WeeklyReviewPrefillData;
  onUpsertReview: (input: UpsertWeeklyReviewInput) => void;
  onDeleteReview: (reviewId: string) => void;
}

const PILLAR_LABELS: Array<{ key: keyof PillarRatings; label: string }> = [
  { key: 'health', label: 'Physical Health' },
  { key: 'mind', label: 'Mental Health' },
  { key: 'learn', label: 'Knowledge & Learning' },
  { key: 'money', label: 'Financial Management' },
  { key: 'discipline', label: 'Discipline & Consistency' },
];

const DEFAULT_RATINGS: PillarRatings = {
  health: 3,
  mind: 3,
  learn: 3,
  money: 3,
  discipline: 3,
};

export function ReviewsTab({
  reviews,
  weekStartDay,
  initialWeekStartDate,
  autoPrefill = false,
  onBuildWeekPrefill,
  onUpsertReview,
  onDeleteReview,
}: ReviewsTabProps) {
  const defaultWeek = initialWeekStartDate ?? getWeekStartDate(new Date(), weekStartDay);

  const [editingId, setEditingId] = useState<string | undefined>(undefined);
  const [weekStartDate, setWeekStartDate] = useState(defaultWeek);
  const [wins, setWins] = useState('');
  const [lessons, setLessons] = useState('');
  const [changes, setChanges] = useState('');
  const [ratings, setRatings] = useState<PillarRatings>(DEFAULT_RATINGS);
  const [formError, setFormError] = useState<string | null>(null);
  const [savedNotice, setSavedNotice] = useState<string | null>(null);
  const autoAppliedRef = useRef(false);

  const applyWeekPrefill = (targetWeek: LocalDateString) => {
    if (!onBuildWeekPrefill) return;
    const prefill = onBuildWeekPrefill(targetWeek);
    setEditingId(undefined);
    setWeekStartDate(prefill.weekStartDate);
    setWins(prefill.wins);
    setLessons(prefill.lessons);
    setChanges(prefill.changes);
    setRatings(prefill.ratings);
    setFormError(null);
    setSavedNotice(
      `Prefilled with stats for week of ${prefill.weekStartDate}. Edit any field before saving.`,
    );
  };

  useEffect(() => {
    if (autoPrefill && !autoAppliedRef.current && onBuildWeekPrefill) {
      autoAppliedRef.current = true;
      applyWeekPrefill(defaultWeek);
    }
  }, [autoPrefill, defaultWeek, onBuildWeekPrefill]);

  const resetForm = () => {
    setEditingId(undefined);
    setWeekStartDate(defaultWeek);
    setWins('');
    setLessons('');
    setChanges('');
    setRatings(DEFAULT_RATINGS);
    setFormError(null);
  };

  const handleEdit = (review: WeeklyReview) => {
    setEditingId(review.id);
    setWeekStartDate(review.weekStartDate);
    setWins(review.wins);
    setLessons(review.lessons);
    setChanges(review.changes);
    setRatings(review.ratings);
    setFormError(null);
    setSavedNotice(null);
  };

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    if (!weekStartDate) {
      setFormError('Select a week start date.');
      return;
    }
    if (!wins.trim() || !lessons.trim() || !changes.trim()) {
      setFormError('Please fill in wins, lessons, and what you will change.');
      return;
    }

    onUpsertReview({
      id: editingId,
      weekStartDate,
      wins,
      lessons,
      changes,
      ratings,
    });

    const msg = editingId
      ? `Updated review for week of ${weekStartDate}.`
      : `Saved weekly review for week of ${weekStartDate}.`;
    resetForm();
    setSavedNotice(msg);
  };

  return (
    <div className="space-y-6">
      <form
        onSubmit={handleSubmit}
        className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-5"
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
            {editingId ? 'Edit Weekly Review' : 'New Weekly Review'}
          </h2>
          {editingId && (
            <button
              type="button"
              onClick={resetForm}
              className="text-xs font-medium text-slate-500 hover:text-slate-900 dark:hover:text-slate-100 self-start sm:self-auto"
            >
              Cancel editing
            </button>
          )}
        </div>

        <div className="flex flex-col sm:flex-row sm:items-end gap-3">
          <div className="max-w-xs flex-1">
            <label
              htmlFor="review-week-start"
              className="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-1"
            >
              Week Starting
            </label>
            <input
              id="review-week-start"
              type="date"
              value={weekStartDate}
              onChange={(e) => setWeekStartDate(e.target.value)}
              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3.5 py-2 font-mono text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          {onBuildWeekPrefill && (
            <button
              type="button"
              onClick={() => applyWeekPrefill(weekStartDate)}
              className="min-h-[38px] inline-flex items-center gap-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3.5 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors whitespace-nowrap self-start sm:self-auto"
            >
              <BarChart3 className="h-3.5 w-3.5 text-blue-600 dark:text-blue-400" aria-hidden="true" />
              Prefill from week stats
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <label
              htmlFor="review-wins"
              className="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-1"
            >
              Wins
            </label>
            <textarea
              id="review-wins"
              rows={3}
              value={wins}
              onChange={(e) => {
                setWins(e.target.value);
                if (formError) setFormError(null);
              }}
              placeholder="What went well this week?"
              maxLength={2000}
              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3.5 py-2 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          <div>
            <label
              htmlFor="review-lessons"
              className="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-1"
            >
              Lessons Learned
            </label>
            <textarea
              id="review-lessons"
              rows={3}
              value={lessons}
              onChange={(e) => {
                setLessons(e.target.value);
                if (formError) setFormError(null);
              }}
              placeholder="What slowed you down or surprised you?"
              maxLength={2000}
              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3.5 py-2 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          <div>
            <label
              htmlFor="review-changes"
              className="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-1"
            >
              Next Week Adjustments
            </label>
            <textarea
              id="review-changes"
              rows={3}
              value={changes}
              onChange={(e) => {
                setChanges(e.target.value);
                if (formError) setFormError(null);
              }}
              placeholder="What will you do differently?"
              maxLength={2000}
              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3.5 py-2 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
        </div>

        {/* Five Pillars 1-5 Ratings */}
        <div className="space-y-3 pt-2 border-t border-slate-100 dark:border-slate-800">
          <span className="block text-xs font-semibold text-slate-500 dark:text-slate-400">
            Pillar Ratings (1 = low, 5 = strong)
          </span>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {PILLAR_LABELS.map((pillar) => {
              const current = ratings[pillar.key];
              return (
                <div
                  key={pillar.key}
                  className="flex items-center justify-between gap-3 py-1.5"
                >
                  <span className="text-sm font-medium text-slate-700 dark:text-slate-300">
                    {pillar.label}
                  </span>
                  <div
                    role="group"
                    aria-label={`${pillar.label} rating`}
                    className="inline-flex items-center gap-1"
                  >
                    {[1, 2, 3, 4, 5].map((score) => {
                      const active = current === score;
                      return (
                        <button
                          key={score}
                          type="button"
                          onClick={() =>
                            setRatings((prev) => ({ ...prev, [pillar.key]: score }))
                          }
                          aria-pressed={active}
                          aria-label={`${pillar.label} ${score} out of 5`}
                          className={`min-h-[34px] min-w-[34px] rounded-md border font-mono text-xs font-semibold tabular-nums transition-colors ${
                            active
                              ? 'border-blue-600 bg-blue-600 text-white'
                              : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
                          }`}
                        >
                          {score}
                        </button>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {formError && (
          <p className="text-xs font-medium text-red-600 dark:text-red-400">{formError}</p>
        )}
        {savedNotice && (
          <p className="text-xs font-medium text-emerald-600 dark:text-emerald-400">
            {savedNotice}
          </p>
        )}

        <div>
          <button
            type="submit"
            className="min-h-[40px] inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 transition-colors whitespace-nowrap"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            {editingId ? 'Update Review' : 'Save Review'}
          </button>
        </div>
      </form>

      {reviews.length === 0 ? (
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-8 text-center space-y-1.5">
          <p className="text-sm font-medium text-slate-800 dark:text-slate-200">
            No weekly reviews logged yet
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Capture your wins, lessons, and pillar scores at the end of each week.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {reviews.map((review) => {
            const values = Object.values(review.ratings);
            const avg = (
              values.reduce((sum, n) => sum + n, 0) / values.length
            ).toFixed(1);

            return (
              <article
                key={review.id}
                className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4"
              >
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100 font-mono tabular-nums">
                      Week of {review.weekStartDate}
                    </h3>
                    <p className="text-xs text-slate-500 dark:text-slate-400 tabular-nums mt-0.5">
                      Average rating: {avg} / 5.0
                    </p>
                  </div>

                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => handleEdit(review)}
                      aria-label={`Edit review for week of ${review.weekStartDate}`}
                      className="min-h-[36px] min-w-[36px] inline-flex items-center justify-center rounded-md text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                    >
                      <Pencil className="h-4 w-4" aria-hidden="true" />
                    </button>
                    <ConfirmDeleteButton
                      onConfirm={() => onDeleteReview(review.id)}
                      label={`Delete review for week of ${review.weekStartDate}`}
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm">
                  <div className="space-y-1">
                    <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                      Wins
                    </span>
                    <p className="text-slate-800 dark:text-slate-200 whitespace-pre-line">
                      {review.wins}
                    </p>
                  </div>
                  <div className="space-y-1">
                    <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                      Lessons
                    </span>
                    <p className="text-slate-800 dark:text-slate-200 whitespace-pre-line">
                      {review.lessons}
                    </p>
                  </div>
                  <div className="space-y-1">
                    <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                      Adjustments
                    </span>
                    <p className="text-slate-800 dark:text-slate-200 whitespace-pre-line">
                      {review.changes}
                    </p>
                  </div>
                </div>

                <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-slate-600 dark:text-slate-300">
                  {PILLAR_LABELS.map((p) => (
                    <span key={p.key} className="whitespace-nowrap">
                      {p.label}:{' '}
                      <strong className="font-mono tabular-nums text-slate-900 dark:text-slate-100">
                        {review.ratings[p.key]}/5
                      </strong>
                    </span>
                  ))}
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
