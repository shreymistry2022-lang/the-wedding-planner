import { format, differenceInCalendarDays, addMonths, addWeeks, parseISO, isValid } from 'date-fns';
import type { DateFormatOption } from '@/types/wedding';

/**
 * Parses a YYYY-MM-DD date string strictly as a local calendar date
 * so UTC offsets never shift the wedding date by +/- 1 day.
 */
export function parseLocalDate(dateStr?: string | null): Date | null {
  if (!dateStr) return null;
  const trimmed = dateStr.trim();
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(trimmed);
  if (match) {
    const year = Number(match[1]);
    const month = Number(match[2]) - 1;
    const day = Number(match[3]);
    const d = new Date(year, month, day);
    return isValid(d) ? d : null;
  }
  const iso = parseISO(trimmed);
  return isValid(iso) ? iso : null;
}

export function formatLocalDate(dateStr?: string | null, pattern: DateFormatOption = 'MM/dd/yyyy'): string {
  const d = parseLocalDate(dateStr);
  if (!d) return '—';
  return format(d, pattern);
}

export function formatLongLocalDate(dateStr?: string | null): string {
  const d = parseLocalDate(dateStr);
  if (!d) return 'Date not set';
  return format(d, 'MMMM d, yyyy');
}

export function toLocalDateInputValue(date: Date): string {
  return format(date, 'yyyy-MM-dd');
}

export function daysUntilDate(dateStr?: string | null): number | null {
  const d = parseLocalDate(dateStr);
  if (!d) return null;
  const today = new Date();
  const todayLocal = new Date(today.getFullYear(), today.getMonth(), today.getDate());
  return differenceInCalendarDays(d, todayLocal);
}

export function computeTaskDueDate(weddingDateStr: string, timelineCategory: string): string | undefined {
  const wedding = parseLocalDate(weddingDateStr);
  if (!wedding) return undefined;
  switch (timelineCategory) {
    case '12_months':
      return toLocalDateInputValue(addMonths(wedding, -12));
    case '9_months':
      return toLocalDateInputValue(addMonths(wedding, -9));
    case '6_months':
      return toLocalDateInputValue(addMonths(wedding, -6));
    case '4_months':
      return toLocalDateInputValue(addMonths(wedding, -4));
    case '3_months':
      return toLocalDateInputValue(addMonths(wedding, -3));
    case '2_months':
      return toLocalDateInputValue(addMonths(wedding, -2));
    case '1_month':
      return toLocalDateInputValue(addMonths(wedding, -1));
    case '2_weeks':
      return toLocalDateInputValue(addWeeks(wedding, -2));
    case '1_week':
      return toLocalDateInputValue(addWeeks(wedding, -1));
    case 'wedding_day':
      return toLocalDateInputValue(wedding);
    case 'after_wedding':
      return toLocalDateInputValue(addWeeks(wedding, 2));
    default:
      return undefined;
  }
}

export function nowIso(): string {
  return new Date().toISOString();
}
