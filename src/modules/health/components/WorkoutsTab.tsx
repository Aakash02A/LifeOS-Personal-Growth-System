import { Dumbbell, Plus, Search, Trophy, X } from 'lucide-react';
import { useMemo, useState, type FormEvent } from 'react';
import { ConfirmDeleteButton } from '../../../components/ConfirmDeleteButton';
import { getLocalDateString } from '../../../utils/date';
import { computePersonalBests } from '../services/healthScore';
import type { CreateWorkoutInput } from '../services/healthService';
import type { Workout, WorkoutType } from '../types';

interface WorkoutsTabProps {
  workouts: Workout[];
  onAddWorkout: (input: CreateWorkoutInput) => void;
  onDeleteWorkout: (id: string) => void;
}

interface ExerciseDraft {
  name: string;
  sets: string;
  reps: string;
  weightKg: string;
}

const WORKOUT_TYPE_LABELS: Record<WorkoutType, string> = {
  strength: 'Strength',
  cardio: 'Cardio',
  mobility: 'Mobility',
  sport: 'Sport',
  other: 'Other',
};

export function WorkoutsTab({
  workouts,
  onAddWorkout,
  onDeleteWorkout,
}: WorkoutsTabProps) {
  const [date, setDate] = useState(getLocalDateString());
  const [type, setType] = useState<WorkoutType>('strength');
  const [durationMinutes, setDurationMinutes] = useState('45');
  const [notes, setNotes] = useState('');
  const [exercises, setExercises] = useState<ExerciseDraft[]>([
    { name: '', sets: '3', reps: '10', weightKg: '0' },
  ]);
  const [formError, setFormError] = useState<string | null>(null);

  const [searchQuery, setSearchQuery] = useState('');
  const [typeFilter, setTypeFilter] = useState<'all' | WorkoutType>('all');

  const personalBests = useMemo(
    () => computePersonalBests(workouts),
    [workouts],
  );

  const filteredWorkouts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return workouts.filter((w) => {
      if (typeFilter !== 'all' && w.type !== typeFilter) return false;
      if (!q) return true;
      const inNotes = w.notes.toLowerCase().includes(q);
      const inType = WORKOUT_TYPE_LABELS[w.type].toLowerCase().includes(q);
      const inExercises = w.exercises.some((ex) =>
        ex.name.toLowerCase().includes(q),
      );
      return inNotes || inType || inExercises;
    });
  }, [workouts, searchQuery, typeFilter]);

  const addExerciseRow = () => {
    setExercises((prev) => [
      ...prev,
      { name: '', sets: '3', reps: '10', weightKg: '0' },
    ]);
  };

  const removeExerciseRow = (index: number) => {
    setExercises((prev) => prev.filter((_, idx) => idx !== index));
  };

  const updateExerciseRow = (
    index: number,
    field: keyof ExerciseDraft,
    value: string,
  ) => {
    setExercises((prev) =>
      prev.map((row, idx) => (idx === index ? { ...row, [field]: value } : row)),
    );
    if (formError) setFormError(null);
  };

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    const duration = Math.round(Number(durationMinutes));
    if (!date) {
      setFormError('Select a workout date.');
      return;
    }
    if (!Number.isFinite(duration) || duration < 1 || duration > 600) {
      setFormError('Duration must be between 1 and 600 minutes.');
      return;
    }

    const parsedExercises: CreateWorkoutInput['exercises'] = [];
    for (const row of exercises) {
      const trimmedName = row.name.trim();
      if (!trimmedName) continue;
      const sets = Math.round(Number(row.sets));
      const reps = Math.round(Number(row.reps));
      const weightKg = Number(row.weightKg);

      if (!Number.isFinite(sets) || sets < 1 || sets > 100) {
        setFormError(`Invalid sets for "${trimmedName}" (1-100).`);
        return;
      }
      if (!Number.isFinite(reps) || reps < 1 || reps > 1000) {
        setFormError(`Invalid reps for "${trimmedName}" (1-1000).`);
        return;
      }
      if (!Number.isFinite(weightKg) || weightKg < 0 || weightKg > 1000) {
        setFormError(`Invalid weight for "${trimmedName}" (0-1000 kg).`);
        return;
      }
      parsedExercises.push({ name: trimmedName, sets, reps, weightKg });
    }

    if (type === 'strength' && parsedExercises.length === 0) {
      setFormError('Add at least one exercise for a strength workout.');
      return;
    }

    onAddWorkout({
      date,
      type,
      durationMinutes: duration,
      exercises: parsedExercises,
      notes,
    });

    setNotes('');
    setExercises([{ name: '', sets: '3', reps: '10', weightKg: '0' }]);
    setFormError(null);
  };

  return (
    <div className="space-y-6">
      {/* Log Workout Form */}
      <form
        onSubmit={handleSubmit}
        className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4"
      >
        <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
          Log Workout
        </h2>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <label
              htmlFor="workout-date"
              className="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-1"
            >
              Date
            </label>
            <input
              id="workout-date"
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 font-mono text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          <div>
            <label
              htmlFor="workout-type"
              className="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-1"
            >
              Type
            </label>
            <select
              id="workout-type"
              value={type}
              onChange={(e) => setType(e.target.value as WorkoutType)}
              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              {Object.entries(WORKOUT_TYPE_LABELS).map(([val, label]) => (
                <option key={val} value={val}>
                  {label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label
              htmlFor="workout-duration"
              className="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-1"
            >
              Duration (minutes)
            </label>
            <input
              id="workout-duration"
              type="number"
              min={1}
              max={600}
              value={durationMinutes}
              onChange={(e) => setDurationMinutes(e.target.value)}
              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 font-mono text-sm tabular-nums text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
        </div>

        <div className="space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
              Exercises (optional for cardio/mobility)
            </span>
            <button
              type="button"
              onClick={addExerciseRow}
              className="text-xs font-medium text-blue-600 dark:text-blue-400 hover:underline"
            >
              + Add Exercise
            </button>
          </div>

          <div className="space-y-2">
            {exercises.map((row, idx) => (
              <div
                key={idx}
                className="grid grid-cols-12 gap-2 items-center"
              >
                <input
                  type="text"
                  value={row.name}
                  onChange={(e) => updateExerciseRow(idx, 'name', e.target.value)}
                  placeholder="Exercise (e.g., Squat)"
                  aria-label={`Exercise ${idx + 1} name`}
                  maxLength={100}
                  className="col-span-12 sm:col-span-5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
                <input
                  type="number"
                  min={1}
                  max={100}
                  value={row.sets}
                  onChange={(e) => updateExerciseRow(idx, 'sets', e.target.value)}
                  placeholder="Sets"
                  aria-label={`Exercise ${idx + 1} sets`}
                  className="col-span-4 sm:col-span-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-2.5 py-2 font-mono text-sm tabular-nums text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
                <input
                  type="number"
                  min={1}
                  max={1000}
                  value={row.reps}
                  onChange={(e) => updateExerciseRow(idx, 'reps', e.target.value)}
                  placeholder="Reps"
                  aria-label={`Exercise ${idx + 1} reps`}
                  className="col-span-4 sm:col-span-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-2.5 py-2 font-mono text-sm tabular-nums text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
                <div className="col-span-4 sm:col-span-3 flex items-center gap-1.5">
                  <input
                    type="number"
                    min={0}
                    max={1000}
                    step={0.5}
                    value={row.weightKg}
                    onChange={(e) => updateExerciseRow(idx, 'weightKg', e.target.value)}
                    placeholder="kg"
                    aria-label={`Exercise ${idx + 1} weight in kg`}
                    className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-2.5 py-2 font-mono text-sm tabular-nums text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                  {exercises.length > 1 && (
                    <button
                      type="button"
                      onClick={() => removeExerciseRow(idx)}
                      aria-label={`Remove exercise ${idx + 1}`}
                      className="p-1.5 text-slate-400 hover:text-red-600 shrink-0"
                    >
                      <X className="h-4 w-4" aria-hidden="true" />
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
          <p className="text-[11px] text-slate-400 dark:text-slate-500">
            Columns: Exercise name · Sets · Reps · Weight (kg, use 0 for bodyweight)
          </p>
        </div>

        <div>
          <label
            htmlFor="workout-notes"
            className="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-1"
          >
            Notes (optional)
          </label>
          <input
            id="workout-notes"
            type="text"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="How did the session feel?"
            maxLength={1000}
            className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>

        {formError && (
          <p className="text-xs font-medium text-red-600 dark:text-red-400">
            {formError}
          </p>
        )}

        <button
          type="submit"
          className="min-h-[40px] inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 transition-colors whitespace-nowrap"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          Save Workout
        </button>
      </form>

      {/* Personal Bests */}
      {personalBests.length > 0 && (
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-3">
          <div className="flex items-center gap-2">
            <Trophy className="h-4 w-4 text-amber-500 shrink-0" aria-hidden="true" />
            <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              Personal Bests
            </h2>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs sm:text-sm">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400">
                  <th className="py-2 pr-4 font-medium">Exercise</th>
                  <th className="py-2 px-4 font-medium text-right">Max Weight</th>
                  <th className="py-2 px-4 font-medium text-right">Reps</th>
                  <th className="py-2 px-4 font-medium text-right">Best Volume</th>
                  <th className="py-2 pl-4 font-medium text-right">Date</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {personalBests.map((pb) => (
                  <tr key={pb.exerciseName}>
                    <td className="py-2 pr-4 font-medium text-slate-900 dark:text-slate-100">
                      {pb.exerciseName}
                    </td>
                    <td className="py-2 px-4 text-right font-mono tabular-nums text-slate-800 dark:text-slate-200">
                      {pb.maxWeightKg} kg
                    </td>
                    <td className="py-2 px-4 text-right font-mono tabular-nums text-slate-600 dark:text-slate-400">
                      {pb.bestReps}
                    </td>
                    <td className="py-2 px-4 text-right font-mono tabular-nums text-slate-600 dark:text-slate-400">
                      {pb.bestVolumeKg} kg
                    </td>
                    <td className="py-2 pl-4 text-right font-mono tabular-nums text-slate-500 dark:text-slate-400">
                      {pb.achievedDate}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* History with search and filter */}
      <div className="space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="relative flex-1 max-w-sm">
            <Search
              className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search exercises or notes..."
              aria-label="Search workouts"
              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 pl-9 pr-3 py-2 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          <select
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value as 'all' | WorkoutType)}
            aria-label="Filter workouts by type"
            className="rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500 self-start sm:self-auto"
          >
            <option value="all">All types</option>
            {Object.entries(WORKOUT_TYPE_LABELS).map(([val, label]) => (
              <option key={val} value={val}>
                {label}
              </option>
            ))}
          </select>
        </div>

        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden">
          {filteredWorkouts.length === 0 ? (
            <div className="p-8 text-center space-y-1.5">
              <p className="text-sm font-medium text-slate-800 dark:text-slate-200">
                {workouts.length === 0
                  ? 'No workouts logged yet'
                  : 'No workouts match your search'}
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {workouts.length === 0
                  ? 'Log your first session above to track exercises and personal bests.'
                  : 'Try clearing your search or choosing another workout type.'}
              </p>
            </div>
          ) : (
            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {filteredWorkouts.map((workout) => (
                <div key={workout.id} className="p-4 space-y-2">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <Dumbbell
                        className="h-4 w-4 text-blue-600 dark:text-blue-400 shrink-0"
                        aria-hidden="true"
                      />
                      <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-sm">
                        <span className="font-semibold text-slate-900 dark:text-slate-100">
                          {WORKOUT_TYPE_LABELS[workout.type]}
                        </span>
                        <span aria-hidden="true" className="text-slate-300 dark:text-slate-700">
                          ·
                        </span>
                        <span className="font-mono text-xs tabular-nums text-slate-500 dark:text-slate-400">
                          {workout.date}
                        </span>
                        <span aria-hidden="true" className="text-slate-300 dark:text-slate-700">
                          ·
                        </span>
                        <span className="font-mono text-xs tabular-nums text-slate-600 dark:text-slate-300">
                          {workout.durationMinutes} min
                        </span>
                      </div>
                    </div>

                    <ConfirmDeleteButton
                      onConfirm={() => onDeleteWorkout(workout.id)}
                      label={`Delete workout on ${workout.date}`}
                    />
                  </div>

                  {workout.exercises.length > 0 && (
                    <ul className="pl-6 space-y-1 text-xs text-slate-700 dark:text-slate-300">
                      {workout.exercises.map((ex) => (
                        <li
                          key={ex.id}
                          className="flex items-center justify-between gap-2 max-w-md"
                        >
                          <span className="font-medium">{ex.name}</span>
                          <span className="font-mono tabular-nums text-slate-500 dark:text-slate-400">
                            {ex.sets} x {ex.reps}
                            {ex.weightKg > 0 ? ` @ ${ex.weightKg} kg` : ' (BW)'}
                          </span>
                        </li>
                      ))}
                    </ul>
                  )}

                  {workout.notes && (
                    <p className="pl-6 text-xs text-slate-500 dark:text-slate-400">
                      {workout.notes}
                    </p>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
