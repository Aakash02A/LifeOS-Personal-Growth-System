import type { CurrencyCode } from '../utils/format';
import type { BaseRecord, ThemeMode, WeekStartDay } from './common';

export interface UserSettings extends BaseRecord {
  profileName: string;
  theme: ThemeMode;
  weekStartDay: WeekStartDay;
  dailyCalorieTarget: number;
  dailyWaterTargetMl: number;
  dailySleepTargetHours: number;
  dailyMeditationTargetMinutes: number;
  dailyStudyTargetMinutes: number;
  defaultCurrency: CurrencyCode;
  financeCategories: string[];
  appLockPinHash: string | null;
  appLockPinSalt: string | null;
  onboardingCompleted: boolean;
  welcomeBannerDismissed: boolean;
}

export type SettingsUpdateInput = Partial<
  Pick<
    UserSettings,
    | 'profileName'
    | 'theme'
    | 'weekStartDay'
    | 'dailyCalorieTarget'
    | 'dailyWaterTargetMl'
    | 'dailySleepTargetHours'
    | 'dailyMeditationTargetMinutes'
    | 'dailyStudyTargetMinutes'
    | 'defaultCurrency'
    | 'financeCategories'
    | 'appLockPinHash'
    | 'appLockPinSalt'
    | 'onboardingCompleted'
    | 'welcomeBannerDismissed'
  >
>;
