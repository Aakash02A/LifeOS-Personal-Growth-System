import { Lock } from 'lucide-react';
import { useState } from 'react';
import { useSettings } from '../../app/useSettings';
import { handleTabListKeyDown } from '../../utils/keyboard';
import { JournalTab } from './components/JournalTab';
import { MeditationTab } from './components/MeditationTab';
import { MoodTab } from './components/MoodTab';
import { StressTab } from './components/StressTab';
import { useMind } from './hooks/useMind';

type MindTab = 'mood' | 'journal' | 'meditation' | 'stress';

const TABS: Array<{ key: MindTab; label: string }> = [
  { key: 'mood', label: 'Mood' },
  { key: 'journal', label: 'Journal' },
  { key: 'meditation', label: 'Meditation' },
  { key: 'stress', label: 'Stress' },
];

export function MindPage() {
  const [activeTab, setActiveTab] = useState<MindTab>('mood');
  const { hasAppLock, lockApp } = useSettings();
  const {
    theme,
    weekStartDay,
    isAppLocked,
    moodLogs,
    journalEntries,
    meditations,
    stressActivities,
    upsertMoodLog,
    deleteMoodLog,
    upsertJournalEntry,
    deleteJournalEntry,
    addMeditation,
    deleteMeditation,
    addStressActivity,
    updateStressActivityTitle,
    toggleStressActivityDate,
    deleteStressActivity,
  } = useMind();

  return (
    <section className="space-y-6">
      <header className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div className="space-y-1.5">
          <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-slate-900 dark:text-slate-100">
            Mental Health
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400">
            Daily mood check-ins, private journaling, meditation timer, and stress coping tools.
          </p>
        </div>

        {hasAppLock && (
          <button
            type="button"
            onClick={lockApp}
            className="min-h-[38px] self-start sm:self-auto inline-flex items-center gap-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors whitespace-nowrap"
          >
            <Lock className="h-3.5 w-3.5" aria-hidden="true" />
            Lock Screen
          </button>
        )}
      </header>

      <div className="overflow-x-auto pb-1">
        <div
          role="tablist"
          aria-label="Mental Health sections"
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

      {activeTab === 'mood' && (
        <MoodTab
          moodLogs={moodLogs}
          theme={theme}
          weekStartDay={weekStartDay}
          onUpsertMood={upsertMoodLog}
          onDeleteMood={deleteMoodLog}
        />
      )}

      {activeTab === 'journal' && (
        <JournalTab
          entries={journalEntries}
          isAppLocked={isAppLocked}
          onSaveEntry={upsertJournalEntry}
          onDeleteEntry={deleteJournalEntry}
        />
      )}

      {activeTab === 'meditation' && (
        <MeditationTab
          meditations={meditations}
          weekStartDay={weekStartDay}
          onAddMeditation={addMeditation}
          onDeleteMeditation={deleteMeditation}
        />
      )}

      {activeTab === 'stress' && (
        <StressTab
          activities={stressActivities}
          onAddActivity={addStressActivity}
          onUpdateTitle={updateStressActivityTitle}
          onToggleDate={toggleStressActivityDate}
          onDeleteActivity={deleteStressActivity}
        />
      )}
    </section>
  );
}
