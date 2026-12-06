import { useState } from 'react';
import { handleTabListKeyDown } from '../../utils/keyboard';
import { FoodTab } from './components/FoodTab';
import { ProgressTab } from './components/ProgressTab';
import { SleepTab } from './components/SleepTab';
import { WaterTab } from './components/WaterTab';
import { WorkoutsTab } from './components/WorkoutsTab';
import { useHealth } from './hooks/useHealth';

type HealthTab = 'workouts' | 'food' | 'water' | 'sleep' | 'progress';

const TABS: Array<{ key: HealthTab; label: string }> = [
  { key: 'workouts', label: 'Workouts' },
  { key: 'food', label: 'Food' },
  { key: 'water', label: 'Water' },
  { key: 'sleep', label: 'Sleep' },
  { key: 'progress', label: 'Progress' },
];

export function HealthPage() {
  const [activeTab, setActiveTab] = useState<HealthTab>('workouts');
  const {
    theme,
    targets,
    workouts,
    meals,
    waterLogs,
    sleepLogs,
    bodyMetrics,
    addWorkout,
    deleteWorkout,
    addMeal,
    deleteMeal,
    addWaterLog,
    deleteWaterLog,
    addSleepLog,
    deleteSleepLog,
    addBodyMetric,
    deleteBodyMetric,
  } = useHealth();

  return (
    <section className="space-y-6">
      <header className="space-y-1.5">
        <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-slate-900 dark:text-slate-100">
          Physical Health
        </h1>
        <p className="text-sm text-slate-600 dark:text-slate-400">
          Track workouts and personal bests, daily nutrition, hydration, sleep quality, and body progress.
        </p>
      </header>

      <div className="overflow-x-auto pb-1">
        <div
          role="tablist"
          aria-label="Physical Health sections"
          className="inline-flex p-1 rounded-lg bg-slate-100 dark:bg-slate-800"
        >
          {TABS.map((tab) => {
            const active = activeTab === tab.key;
            return (
              <button
                key={tab.key}
                type="button"
                role="tab"
                aria-selected={active}
                tabIndex={active ? 0 : -1}
                onClick={() => setActiveTab(tab.key)}
                onKeyDown={(e) => handleTabListKeyDown(e, TABS, tab.key, setActiveTab)}
                className={`min-h-[40px] px-4 py-1.5 text-sm font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                  active
                    ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>
      </div>

      {activeTab === 'workouts' && (
        <WorkoutsTab
          workouts={workouts}
          onAddWorkout={addWorkout}
          onDeleteWorkout={deleteWorkout}
        />
      )}

      {activeTab === 'food' && (
        <FoodTab
          meals={meals}
          calorieTarget={targets.dailyCalorieTarget}
          onAddMeal={addMeal}
          onDeleteMeal={deleteMeal}
        />
      )}

      {activeTab === 'water' && (
        <WaterTab
          waterLogs={waterLogs}
          waterTargetMl={targets.dailyWaterTargetMl}
          onAddWater={addWaterLog}
          onDeleteWater={deleteWaterLog}
        />
      )}

      {activeTab === 'sleep' && (
        <SleepTab
          sleepLogs={sleepLogs}
          sleepTargetHours={targets.dailySleepTargetHours}
          theme={theme}
          onAddSleep={addSleepLog}
          onDeleteSleep={deleteSleepLog}
        />
      )}

      {activeTab === 'progress' && (
        <ProgressTab
          bodyMetrics={bodyMetrics}
          theme={theme}
          onAddMetric={addBodyMetric}
          onDeleteMetric={deleteBodyMetric}
        />
      )}
    </section>
  );
}
