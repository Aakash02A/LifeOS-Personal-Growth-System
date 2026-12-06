export type LocalDateString = string; // YYYY-MM-DD in local time

export type MinorCurrencyUnits = number; // Integer cents

export type ThemeMode = 'light' | 'dark';

export type WeekStartDay = 'monday' | 'sunday';

export interface BaseRecord {
  id: string;
  createdAt: string;
  updatedAt: string;
}
