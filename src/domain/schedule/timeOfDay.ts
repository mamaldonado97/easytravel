import { fail, succeed, type Result } from '../../shared/lib';
import { countDaysBetween, type IsoDate } from './isoDate';

/** Minutes elapsed since local midnight (0–1439 for a wall-clock time). */
export type MinutesOfDay = number;

/** A wall-clock moment in the destination's time zone. */
export interface LocalDateTime {
  readonly date: IsoDate;
  readonly minutesOfDay: MinutesOfDay;
}

export const MINUTES_PER_HOUR = 60;
export const MINUTES_PER_DAY = 1440;

const TIME_OF_DAY_PATTERN = /^([01]\d|2[0-3]):([0-5]\d)$/;
const TWO_DIGITS = 2;

/** Parses a 24-hour `HH:MM` time into minutes since midnight. */
export function parseTimeOfDay(text: string): Result<MinutesOfDay, 'invalidTimeOfDay'> {
  const match = TIME_OF_DAY_PATTERN.exec(text);
  if (match === null) {
    return fail('invalidTimeOfDay');
  }
  const [, hoursText = '', minutesText = ''] = match;
  return succeed(Number(hoursText) * MINUTES_PER_HOUR + Number(minutesText));
}

/** Formats minutes as `HH:MM`, wrapping values past midnight back onto the clock face. */
export function formatTimeOfDay(minutes: number): string {
  const wrappedMinutes = ((minutes % MINUTES_PER_DAY) + MINUTES_PER_DAY) % MINUTES_PER_DAY;
  const hours = Math.floor(wrappedMinutes / MINUTES_PER_HOUR);
  const remainingMinutes = wrappedMinutes % MINUTES_PER_HOUR;
  return `${String(hours).padStart(TWO_DIGITS, '0')}:${String(remainingMinutes).padStart(TWO_DIGITS, '0')}`;
}

/** Minutes from the start of `referenceDate` to `dateTime`, so moments on different days compare. */
export function getMinutesSinceDate(dateTime: LocalDateTime, referenceDate: IsoDate): number {
  return countDaysBetween(referenceDate, dateTime.date) * MINUTES_PER_DAY + dateTime.minutesOfDay;
}
