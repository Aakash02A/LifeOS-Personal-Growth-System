export type LocalDateString = string; // YYYY-MM-DD in local time

export type ThemeMode = 'light' | 'dark';

export type WeekStartDay = 'monday' | 'sunday';

export interface BaseRecord {
  id: string;
  createdAt: string;
  updatedAt: string;
}
