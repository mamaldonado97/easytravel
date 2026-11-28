import { fail, succeed, type Result } from '../../shared/lib';

/** Calendar date in the destination's local calendar, formatted `YYYY-MM-DD`. */
export type IsoDate = string & { readonly isoDateBrand: unique symbol };

export type Weekday =
  'monday' | 'tuesday' | 'wednesday' | 'thursday' | 'friday' | 'saturday' | 'sunday';

const ISO_DATE_PATTERN = /^(\d{4})-(\d{2})-(\d{2})$/;
const MILLISECONDS_PER_DAY = 86_400_000;
const ISO_DATE_LENGTH = 10;
const WEEKDAYS_FROM_SUNDAY: readonly Weekday[] = [
  'sunday',
  'monday',
  'tuesday',
  'wednesday',
  'thursday',
  'friday',
  'saturday',
];

/**
 * Parses a `YYYY-MM-DD` string, rejecting impossible dates such as `2026-02-30`.
 */
export function parseIsoDate(text: string): Result<IsoDate, 'invalidIsoDate'> {
  const match = ISO_DATE_PATTERN.exec(text);
  if (match === null) {
    return fail('invalidIsoDate');
  }
  const [, yearText = '', monthText = '', dayText = ''] = match;
  const year = Number(yearText);
  const monthIndex = Number(monthText) - 1;
  const day = Number(dayText);
  const date = new Date(Date.UTC(year, monthIndex, day));
  const isRealDate =
    date.getUTCFullYear() === year &&
    date.getUTCMonth() === monthIndex &&
    date.getUTCDate() === day;
  return isRealDate ? succeed(text as IsoDate) : fail('invalidIsoDate');
}

// Dates are handled as UTC midnights so that daylight-saving changes never shift a day.
function toUtcTimestamp(date: IsoDate): number {
  return Date.parse(`${date}T00:00:00Z`);
}

function fromUtcTimestamp(timestamp: number): IsoDate {
  return new Date(timestamp).toISOString().slice(0, ISO_DATE_LENGTH) as IsoDate;
}

/** Returns the date `dayCount` days after `date` (negative values go back). */
export function addDaysToIsoDate(date: IsoDate, dayCount: number): IsoDate {
  return fromUtcTimestamp(toUtcTimestamp(date) + dayCount * MILLISECONDS_PER_DAY);
}

/** Whole days from `startDate` to `endDate` (negative when `endDate` is earlier). */
export function countDaysBetween(startDate: IsoDate, endDate: IsoDate): number {
  return Math.round((toUtcTimestamp(endDate) - toUtcTimestamp(startDate)) / MILLISECONDS_PER_DAY);
}

/** Every date from `startDate` to `endDate`, both included. Empty if the range is inverted. */
export function listIsoDatesBetween(startDate: IsoDate, endDate: IsoDate): IsoDate[] {
  const dayCount = countDaysBetween(startDate, endDate);
  return Array.from({ length: Math.max(dayCount + 1, 0) }, (_, offset) =>
    addDaysToIsoDate(startDate, offset),
  );
}

/** Day of the week of a calendar date. */
export function getWeekdayOfIsoDate(date: IsoDate): Weekday {
  const weekdayIndex = new Date(toUtcTimestamp(date)).getUTCDay();
  return WEEKDAYS_FROM_SUNDAY[weekdayIndex] ?? 'sunday';
}
