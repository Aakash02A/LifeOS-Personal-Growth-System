import type { BaseRecord, ThemeMode, WeekStartDay } from './common';

export interface UserSettings extends BaseRecord {
  profileName: string;
  theme: ThemeMode;
  weekStartDay: WeekStartDay;
}

export type SettingsUpdateInput = Partial<
  Pick<UserSettings, 'profileName' | 'theme' | 'weekStartDay'>
>;
