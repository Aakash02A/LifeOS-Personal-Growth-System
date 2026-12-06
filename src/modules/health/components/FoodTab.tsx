import { Plus, Utensils } from 'lucide-react';
import { useMemo, useState, type FormEvent } from 'react';
import { ConfirmDeleteButton } from '../../../components/ConfirmDeleteButton';
import { getLocalDateString } from '../../../utils/date';
import type { CreateMealInput } from '../services/healthService';
import type { MealEntry, MealType } from '../types';

interface FoodTabProps {
  meals: MealEntry[];
  calorieTarget: number;
  onAddMeal: (input: CreateMealInput) => void;
  onDeleteMeal: (id: string) => void;
}

const MEAL_TYPE_LABELS: Record<MealType, string> = {
  breakfast: 'Breakfast',
  lunch: 'Lunch',
  dinner: 'Dinner',
  snack: 'Snack',
};

export function FoodTab({
  meals,
  calorieTarget,
  onAddMeal,
  onDeleteMeal,
}: FoodTabProps) {
  const [selectedDate, setSelectedDate] = useState(getLocalDateString());
  const [name, setName] = useState('');
  const [mealType, setMealType] = useState<MealType>('lunch');
  const [calories, setCalories] = useState('');
  const [proteinG, setProteinG] = useState('');
  const [carbsG, setCarbsG] = useState('');
  const [fatG, setFatG] = useState('');
  const [formError, setFormError] = useState<string | null>(null);

  const dayMeals = useMemo(
    () => meals.filter((m) => m.date === selectedDate),
    [meals, selectedDate],
  );

  const totals = useMemo(() => {
    return dayMeals.reduce(
      (acc, meal) => ({
        calories: acc.calories + meal.calories,
        protein: acc.protein + (meal.proteinG ?? 0),
        carbs: acc.carbs + (meal.carbsG ?? 0),
        fat: acc.fat + (meal.fatG ?? 0),
      }),
      { calories: 0, protein: 0, carbs: 0, fat: 0 },
    );
  }, [dayMeals]);

  const progressPct = Math.min(
    100,
    Math.round((totals.calories / Math.max(1, calorieTarget)) * 100),
  );
  const diff = calorieTarget - totals.calories;

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    const trimmed = name.trim();
    if (!trimmed) {
      setFormError('Meal name is required.');
      return;
    }

    const kcal = Math.round(Number(calories));
    if (!calories || !Number.isFinite(kcal) || kcal < 0 || kcal > 10000) {
      setFormError('Enter calories between 0 and 10,000.');
      return;
    }

    const parseOptionalMacro = (raw: string): number | null => {
      if (!raw.trim()) return null;
      const val = Number(raw);
      return Number.isFinite(val) && val >= 0 && val <= 1000 ? val : NaN;
    };

    const p = parseOptionalMacro(proteinG);
    const c = parseOptionalMacro(carbsG);
    const f = parseOptionalMacro(fatG);

    if (Number.isNaN(p) || Number.isNaN(c) || Number.isNaN(f)) {
      setFormError('Macros must be between 0 and 1,000 g.');
      return;
    }

    onAddMeal({
      date: selectedDate,
      name: trimmed,
      mealType,
      calories: kcal,
      proteinG: p,
      carbsG: c,
      fatG: f,
    });

    setName('');
    setCalories('');
    setProteinG('');
    setCarbsG('');
    setFatG('');
    setFormError(null);
  };

  return (
    <div className="space-y-6">
      {/* Daily Summary */}
      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              Daily Nutrition
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 tabular-nums">
              {diff >= 0
                ? `${diff.toLocaleString()} kcal remaining of ${calorieTarget.toLocaleString()} kcal target`
                : `${Math.abs(diff).toLocaleString()} kcal over ${calorieTarget.toLocaleString()} kcal target`}
            </p>
          </div>

          <input
            type="date"
            value={selectedDate}
            onChange={(e) => setSelectedDate(e.target.value)}
            aria-label="Filter meals by date"
            className="rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-1.5 font-mono text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500 self-start sm:self-auto"
          />
        </div>

        <div className="space-y-1.5">
          <div className="flex items-center justify-between text-xs">
            <span className="font-mono tabular-nums font-semibold text-slate-900 dark:text-slate-100">
              {totals.calories.toLocaleString()} kcal
            </span>
            <span className="font-mono tabular-nums text-slate-500 dark:text-slate-400">
              Target: {calorieTarget.toLocaleString()} kcal ({progressPct}%)
            </span>
          </div>
          <div
            role="progressbar"
            aria-valuenow={progressPct}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-label="Daily calorie progress"
            className="h-2.5 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800"
          >
            <div
              className={`h-full transition-all duration-200 ${
                totals.calories > calorieTarget ? 'bg-amber-500' : 'bg-blue-600'
              }`}
              style={{ width: `${progressPct}%` }}
            />
          </div>
        </div>

        <div className="grid grid-cols-3 gap-4 pt-2 border-t border-slate-100 dark:border-slate-800 text-xs">
          <div>
            <span className="text-slate-500 dark:text-slate-400 block">Protein</span>
            <span className="font-mono tabular-nums text-sm font-semibold text-slate-900 dark:text-slate-100">
              {totals.protein.toFixed(0)} g
            </span>
          </div>
          <div>
            <span className="text-slate-500 dark:text-slate-400 block">Carbs</span>
            <span className="font-mono tabular-nums text-sm font-semibold text-slate-900 dark:text-slate-100">
              {totals.carbs.toFixed(0)} g
            </span>
          </div>
          <div>
            <span className="text-slate-500 dark:text-slate-400 block">Fat</span>
            <span className="font-mono tabular-nums text-sm font-semibold text-slate-900 dark:text-slate-100">
              {totals.fat.toFixed(0)} g
            </span>
          </div>
        </div>
      </div>

      {/* Add Meal Form */}
      <form
        onSubmit={handleSubmit}
        className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4"
      >
        <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
          Log Meal
        </h3>

        <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
          <div className="sm:col-span-5">
            <label
              htmlFor="meal-name"
              className="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-1"
            >
              Meal Name
            </label>
            <input
              id="meal-name"
              type="text"
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                if (formError) setFormError(null);
              }}
              placeholder="e.g., Chicken bowl"
              maxLength={140}
              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          <div className="sm:col-span-4">
            <label
              htmlFor="meal-type"
              className="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-1"
            >
              Meal Type
            </label>
            <select
              id="meal-type"
              value={mealType}
              onChange={(e) => setMealType(e.target.value as MealType)}
              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              {Object.entries(MEAL_TYPE_LABELS).map(([val, label]) => (
                <option key={val} value={val}>
                  {label}
                </option>
              ))}
            </select>
          </div>

          <div className="sm:col-span-3">
            <label
              htmlFor="meal-calories"
              className="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-1"
            >
              Calories (kcal)
            </label>
            <input
              id="meal-calories"
              type="number"
              min={0}
              max={10000}
              value={calories}
              onChange={(e) => {
                setCalories(e.target.value);
                if (formError) setFormError(null);
              }}
              placeholder="500"
              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 font-mono text-sm tabular-nums text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
        </div>

        <div className="grid grid-cols-3 gap-3 max-w-lg">
          <div>
            <label
              htmlFor="meal-protein"
              className="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-1"
            >
              Protein (g, opt)
            </label>
            <input
              id="meal-protein"
              type="number"
              min={0}
              max={1000}
              step={0.5}
              value={proteinG}
              onChange={(e) => setProteinG(e.target.value)}
              placeholder="0"
              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 font-mono text-sm tabular-nums text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
          <div>
            <label
              htmlFor="meal-carbs"
              className="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-1"
            >
              Carbs (g, opt)
            </label>
            <input
              id="meal-carbs"
              type="number"
              min={0}
              max={1000}
              step={0.5}
              value={carbsG}
              onChange={(e) => setCarbsG(e.target.value)}
              placeholder="0"
              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 font-mono text-sm tabular-nums text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
          <div>
            <label
              htmlFor="meal-fat"
              className="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-1"
            >
              Fat (g, opt)
            </label>
            <input
              id="meal-fat"
              type="number"
              min={0}
              max={1000}
              step={0.5}
              value={fatG}
              onChange={(e) => setFatG(e.target.value)}
              placeholder="0"
              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 font-mono text-sm tabular-nums text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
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
          Add Meal
        </button>
      </form>

      {/* Meals List */}
      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden">
        {dayMeals.length === 0 ? (
          <div className="p-8 text-center space-y-1.5">
            <p className="text-sm font-medium text-slate-800 dark:text-slate-200">
              No meals logged for {selectedDate}
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Log your meals above to track calories and macros against your daily target.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {dayMeals.map((meal) => (
              <div
                key={meal.id}
                className="p-4 flex items-center justify-between gap-3"
              >
                <div className="flex items-start gap-3 min-w-0">
                  <Utensils
                    className="h-4 w-4 text-slate-400 mt-0.5 shrink-0"
                    aria-hidden="true"
                  />
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-slate-900 dark:text-slate-100 truncate">
                      {meal.name}
                    </p>
                    <div className="mt-0.5 flex flex-wrap items-center gap-x-2 text-xs text-slate-500 dark:text-slate-400">
                      <span>{MEAL_TYPE_LABELS[meal.mealType]}</span>
                      {(meal.proteinG !== null ||
                        meal.carbsG !== null ||
                        meal.fatG !== null) && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="font-mono tabular-nums">
                            P {meal.proteinG ?? 0}g · C {meal.carbsG ?? 0}g · F{' '}
                            {meal.fatG ?? 0}g
                          </span>
                        </>
                      )}
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-3 shrink-0">
                  <span className="font-mono text-sm font-semibold tabular-nums text-slate-900 dark:text-slate-100">
                    {meal.calories} kcal
                  </span>
                  <ConfirmDeleteButton
                    onConfirm={() => onDeleteMeal(meal.id)}
                    label={`Delete meal ${meal.name}`}
                  />
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
