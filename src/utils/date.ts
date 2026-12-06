import { format } from 'date-fns';
import type { LocalDateString } from '../types/common';

/**
 * Returns local calendar date as YYYY-MM-DD (never UTC-shifted).
 */
export function getLocalDateString(date: Date = new Date()): LocalDateString {
  return format(date, 'yyyy-MM-dd');
}

export function getIsoTimestamp(date: Date = new Date()): string {
  return date.toISOString();
}
