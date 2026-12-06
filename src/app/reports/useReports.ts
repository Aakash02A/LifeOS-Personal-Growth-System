import { useMemo } from 'react';
import { useSettings } from '../../app/useSettings';
import { useDiscipline } from '../../modules/discipline/hooks/useDiscipline';
import { useHealth } from '../../modules/health/hooks/useHealth';
import { useLearn } from '../../modules/learn/hooks/useLearn';
import { useMind } from '../../modules/mind/hooks/useMind';
import { useMoney } from '../../modules/money/hooks/useMoney';
import type { AllReportData } from './reportsService';

export function useReports() {
  const { settings } = useSettings();
  const { tasks, habits, habitLogs } = useDiscipline();
  const { workouts, meals, waterLogs, sleepLogs } = useHealth();
  const { moodLogs, journalEntries, meditations } = useMind();
  const { studySessions, readingItems } = useLearn();
  const { transactions, budgets, savingsGoals } = useMoney();

  const reportData: AllReportData = useMemo(
    () => ({
      tasks,
      habits,
      habitLogs,
      workouts,
      meals,
      waterLogs,
      sleepLogs,
      moodLogs,
      journalEntries,
      meditations,
      studySessions,
      readingItems,
      transactions,
      budgets,
      savingsGoals,
      settings: {
        weekStartDay: settings.weekStartDay,
        dailyCalorieTarget: settings.dailyCalorieTarget,
        dailyWaterTargetMl: settings.dailyWaterTargetMl,
        dailySleepTargetHours: settings.dailySleepTargetHours,
        dailyMeditationTargetMinutes: settings.dailyMeditationTargetMinutes,
        dailyStudyTargetMinutes: settings.dailyStudyTargetMinutes,
        defaultCurrency: settings.defaultCurrency,
      },
    }),
    [
      tasks,
      habits,
      habitLogs,
      workouts,
      meals,
      waterLogs,
      sleepLogs,
      moodLogs,
      journalEntries,
      meditations,
      studySessions,
      readingItems,
      transactions,
      budgets,
      savingsGoals,
      settings.weekStartDay,
      settings.dailyCalorieTarget,
      settings.dailyWaterTargetMl,
      settings.dailySleepTargetHours,
      settings.dailyMeditationTargetMinutes,
      settings.dailyStudyTargetMinutes,
      settings.defaultCurrency,
    ],
  );

  return {
    theme: settings.theme,
    profileName: settings.profileName,
    reportData,
  };
}
