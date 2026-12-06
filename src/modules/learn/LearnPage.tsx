import { useState } from 'react';
import { handleTabListKeyDown } from '../../utils/keyboard';
import { CoursesTab } from './components/CoursesTab';
import { GoalsSkillsTab } from './components/GoalsSkillsTab';
import { ReadingTab } from './components/ReadingTab';
import { StudyTab } from './components/StudyTab';
import { useLearn } from './hooks/useLearn';

type LearnTab = 'goals' | 'courses' | 'reading' | 'study';

const TABS: Array<{ key: LearnTab; label: string }> = [
  { key: 'goals', label: 'Goals' },
  { key: 'courses', label: 'Courses' },
  { key: 'reading', label: 'Reading' },
  { key: 'study', label: 'Study' },
];

export function LearnPage() {
  const [activeTab, setActiveTab] = useState<LearnTab>('goals');
  const {
    theme,
    weekStartDay,
    dailyStudyTargetMinutes,
    learningGoals,
    skills,
    courses,
    readingItems,
    studySessions,
    upsertLearningGoal,
    toggleLearningGoalCompleted,
    deleteLearningGoal,
    upsertSkill,
    setSkillLevel,
    deleteSkill,
    upsertCourse,
    incrementCourseLesson,
    deleteCourse,
    upsertReadingItem,
    logReadingProgress,
    toggleReadToday,
    deleteReadingItem,
    addStudySession,
    deleteStudySession,
  } = useLearn();

  return (
    <section className="space-y-6">
      <header className="space-y-1.5">
        <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-slate-900 dark:text-slate-100">
          Knowledge & Learning
        </h1>
        <p className="text-sm text-slate-600 dark:text-slate-400">
          Learning goals, skill levels, courses, reading progress, and focused study hours.
        </p>
      </header>

      <div className="overflow-x-auto pb-1">
        <div
          role="tablist"
          aria-label="Knowledge & Learning sections"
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

      {activeTab === 'goals' && (
        <GoalsSkillsTab
          learningGoals={learningGoals}
          skills={skills}
          onSaveGoal={upsertLearningGoal}
          onToggleGoalCompleted={toggleLearningGoalCompleted}
          onDeleteGoal={deleteLearningGoal}
          onSaveSkill={upsertSkill}
          onSetSkillLevel={setSkillLevel}
          onDeleteSkill={deleteSkill}
        />
      )}

      {activeTab === 'courses' && (
        <CoursesTab
          courses={courses}
          onSaveCourse={upsertCourse}
          onIncrementLesson={incrementCourseLesson}
          onDeleteCourse={deleteCourse}
        />
      )}

      {activeTab === 'reading' && (
        <ReadingTab
          readingItems={readingItems}
          onSaveBook={upsertReadingItem}
          onLogPages={logReadingProgress}
          onToggleReadToday={toggleReadToday}
          onDeleteBook={deleteReadingItem}
        />
      )}

      {activeTab === 'study' && (
        <StudyTab
          studySessions={studySessions}
          skills={skills}
          courses={courses}
          dailyStudyTargetMinutes={dailyStudyTargetMinutes}
          theme={theme}
          weekStartDay={weekStartDay}
          onAddStudySession={addStudySession}
          onDeleteStudySession={deleteStudySession}
        />
      )}
    </section>
  );
}
