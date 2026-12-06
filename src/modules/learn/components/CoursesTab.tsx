import { GraduationCap, Pencil, Plus, X } from 'lucide-react';
import { useMemo, useState, type FormEvent } from 'react';
import { ConfirmDeleteButton } from '../../../components/ConfirmDeleteButton';
import { computeCourseProgressPercent } from '../services/learnScore';
import type { UpsertCourseInput } from '../services/learnService';
import type { Course, CourseStatus } from '../types';

interface CoursesTabProps {
  courses: Course[];
  onSaveCourse: (input: UpsertCourseInput) => void;
  onIncrementLesson: (id: string, delta?: number) => void;
  onDeleteCourse: (id: string) => void;
}

const STATUS_LABELS: Record<CourseStatus, string> = {
  not_started: 'Not Started',
  in_progress: 'In Progress',
  completed: 'Completed',
};

export function CoursesTab({
  courses,
  onSaveCourse,
  onIncrementLesson,
  onDeleteCourse,
}: CoursesTabProps) {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [name, setName] = useState('');
  const [provider, setProvider] = useState('');
  const [totalLessons, setTotalLessons] = useState('12');
  const [completedLessons, setCompletedLessons] = useState('0');
  const [status, setStatus] = useState<CourseStatus>('in_progress');
  const [formError, setFormError] = useState<string | null>(null);

  const [statusFilter, setStatusFilter] = useState<'all' | CourseStatus>('all');

  const resetForm = () => {
    setEditingId(null);
    setName('');
    setProvider('');
    setTotalLessons('12');
    setCompletedLessons('0');
    setStatus('in_progress');
    setFormError(null);
  };

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    const trimmedName = name.trim();
    const trimmedProvider = provider.trim();
    const total = Math.round(Number(totalLessons));
    const completed = Math.round(Number(completedLessons));

    if (!trimmedName) {
      setFormError('Enter a course name.');
      return;
    }
    if (!trimmedProvider) {
      setFormError('Enter a provider (e.g. Coursera, MIT OCW, Book).');
      return;
    }
    if (!Number.isFinite(total) || total < 1 || total > 2000) {
      setFormError('Total lessons must be between 1 and 2,000.');
      return;
    }
    if (!Number.isFinite(completed) || completed < 0 || completed > total) {
      setFormError(`Completed lessons must be between 0 and ${total}.`);
      return;
    }

    onSaveCourse({
      id: editingId ?? undefined,
      name: trimmedName,
      provider: trimmedProvider,
      totalLessons: total,
      completedLessons: completed,
      status,
    });
    resetForm();
  };

  const visibleCourses = useMemo(() => {
    if (statusFilter === 'all') return courses;
    return courses.filter((c) => c.status === statusFilter);
  }, [courses, statusFilter]);

  return (
    <div className="space-y-6">
      {/* Add / Edit Course Form */}
      <form
        onSubmit={handleSubmit}
        className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4"
      >
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
            {editingId ? 'Edit Course' : 'Add Course'}
          </h2>
          {editingId && (
            <button
              type="button"
              onClick={resetForm}
              className="inline-flex items-center gap-1 text-xs font-medium text-slate-500 hover:text-slate-800 dark:hover:text-slate-200"
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
              Cancel
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
          <div className="lg:col-span-2">
            <label
              htmlFor="course-name"
              className="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-1"
            >
              Course Name
            </label>
            <input
              id="course-name"
              type="text"
              maxLength={160}
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                if (formError) setFormError(null);
              }}
              placeholder="e.g. Algorithms Part I"
              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          <div>
            <label
              htmlFor="course-provider"
              className="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-1"
            >
              Provider
            </label>
            <input
              id="course-provider"
              type="text"
              maxLength={120}
              value={provider}
              onChange={(e) => {
                setProvider(e.target.value);
                if (formError) setFormError(null);
              }}
              placeholder="e.g. Coursera"
              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          <div>
            <label
              htmlFor="course-completed"
              className="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-1"
            >
              Done / Total Lessons
            </label>
            <div className="flex items-center gap-1.5">
              <input
                id="course-completed"
                type="number"
                min={0}
                max={2000}
                value={completedLessons}
                onChange={(e) => {
                  setCompletedLessons(e.target.value);
                  if (formError) setFormError(null);
                }}
                aria-label="Completed lessons"
                className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-2.5 py-2 font-mono text-sm tabular-nums text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
              <span className="text-slate-400 text-xs">/</span>
              <input
                type="number"
                min={1}
                max={2000}
                value={totalLessons}
                onChange={(e) => {
                  setTotalLessons(e.target.value);
                  if (formError) setFormError(null);
                }}
                aria-label="Total lessons"
                className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-2.5 py-2 font-mono text-sm tabular-nums text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="course-status"
              className="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-1"
            >
              Status
            </label>
            <select
              id="course-status"
              value={status}
              onChange={(e) => setStatus(e.target.value as CourseStatus)}
              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="not_started">Not Started</option>
              <option value="in_progress">In Progress</option>
              <option value="completed">Completed</option>
            </select>
          </div>
        </div>

        {formError && (
          <p className="text-xs font-medium text-red-600 dark:text-red-400">
            {formError}
          </p>
        )}

        <button
          type="submit"
          className="min-h-[40px] inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 transition-colors"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          {editingId ? 'Save Course' : 'Add Course'}
        </button>
      </form>

      {/* Filter Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div
          role="group"
          aria-label="Filter courses by status"
          className="inline-flex p-1 rounded-lg bg-slate-100 dark:bg-slate-800"
        >
          {(['all', 'in_progress', 'not_started', 'completed'] as const).map((item) => {
            const active = statusFilter === item;
            const label = item === 'all' ? 'All' : STATUS_LABELS[item];
            return (
              <button
                key={item}
                type="button"
                onClick={() => setStatusFilter(item)}
                aria-pressed={active}
                className={`px-3 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                  active
                    ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
                }`}
              >
                {label}
              </button>
            );
          })}
        </div>
        <span className="font-mono text-xs text-slate-500 dark:text-slate-400 tabular-nums">
          {visibleCourses.length} {visibleCourses.length === 1 ? 'course' : 'courses'}
        </span>
      </div>

      {/* Courses List */}
      <div className="space-y-3">
        {visibleCourses.length === 0 ? (
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-8 text-center space-y-1">
            <p className="text-sm font-medium text-slate-700 dark:text-slate-300">
              {courses.length === 0
                ? 'No courses added yet'
                : 'No courses match this status'}
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Add a course above to track lesson completion and study sessions.
            </p>
          </div>
        ) : (
          visibleCourses.map((course) => {
            const percent = computeCourseProgressPercent(course);
            const isComplete = course.status === 'completed' || percent >= 100;

            return (
              <div
                key={course.id}
                className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-3"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-start gap-2.5 min-w-0">
                    <GraduationCap
                      className="h-4 w-4 text-blue-600 dark:text-blue-400 mt-1 shrink-0"
                      aria-hidden="true"
                    />
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100 break-words">
                          {course.name}
                        </h3>
                        <span
                          className={`text-[11px] font-medium px-2 py-0.5 rounded-md border ${
                            isComplete
                              ? 'border-emerald-200 dark:border-emerald-900/60 bg-emerald-50 dark:bg-emerald-950/30 text-emerald-700 dark:text-emerald-300'
                              : course.status === 'in_progress'
                                ? 'border-blue-200 dark:border-blue-900/60 bg-blue-50 dark:bg-blue-950/30 text-blue-700 dark:text-blue-300'
                                : 'border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                          }`}
                        >
                          {STATUS_LABELS[course.status]}
                        </span>
                      </div>
                      <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                        {course.provider}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-1 shrink-0">
                    {!isComplete && (
                      <button
                        type="button"
                        onClick={() => onIncrementLesson(course.id, 1)}
                        className="min-h-[34px] px-2.5 py-1 rounded-md border border-slate-300 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 whitespace-nowrap"
                      >
                        +1 lesson
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => {
                        setEditingId(course.id);
                        setName(course.name);
                        setProvider(course.provider);
                        setTotalLessons(String(course.totalLessons));
                        setCompletedLessons(String(course.completedLessons));
                        setStatus(course.status);
                        setFormError(null);
                      }}
                      aria-label={`Edit course "${course.name}"`}
                      className="min-h-[36px] min-w-[36px] inline-flex items-center justify-center rounded-md text-slate-400 hover:text-blue-600 dark:hover:text-blue-400 hover:bg-blue-50 dark:hover:bg-blue-950/30 transition-colors"
                    >
                      <Pencil className="h-4 w-4" aria-hidden="true" />
                    </button>
                    <ConfirmDeleteButton
                      onConfirm={() => {
                        if (editingId === course.id) resetForm();
                        onDeleteCourse(course.id);
                      }}
                      label={`Delete course "${course.name}"`}
                    />
                  </div>
                </div>

                <div className="flex items-center gap-3">
                  <div
                    role="progressbar"
                    aria-valuenow={percent}
                    aria-valuemin={0}
                    aria-valuemax={100}
                    aria-label={`${course.name} progress`}
                    className="h-2.5 flex-1 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800"
                  >
                    <div
                      className={`h-full transition-all duration-200 ${
                        isComplete
                          ? 'bg-emerald-600 dark:bg-emerald-500'
                          : 'bg-blue-600 dark:bg-blue-500'
                      }`}
                      style={{ width: `${percent}%` }}
                    />
                  </div>
                  <span className="font-mono text-xs tabular-nums text-slate-600 dark:text-slate-300 shrink-0">
                    {course.completedLessons}/{course.totalLessons} ({percent}%)
                  </span>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
