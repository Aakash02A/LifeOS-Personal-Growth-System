import type { BaseRecord, ThemeMode, WeekStartDay } from './common';

export interface UserSettings extends BaseRecord {
  profileName: string;
  theme: ThemeMode;
  weekStartDay: WeekStartDay;
  dailyCalorieTarget: number;
  dailyWaterTargetMl: number;
  dailySleepTargetHours: number;
  dailyStudyTargetMinutes: number;
  appLockPinHash: string | null;
  appLockPinSalt: string | null;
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
    | 'dailyStudyTargetMinutes'
    | 'appLockPinHash'
    | 'appLockPinSalt'
  >
>;
