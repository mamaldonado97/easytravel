import type { IsoDate } from './isoDate';
import type { DayOpeningHours, OpeningHoursByDate } from './openingHours';
import { formatTimeOfDay } from './timeOfDay';

/** The words for days that are not a list of intervals, supplied by the UI's language. */
export interface OpeningHoursLabels {
  readonly closed: string;
  readonly openAllDay: string;
  readonly unknown: string;
}

/** "09:00–14:00, 16:00–19:00", or the label for closed and all-day dates. */
export function formatDayOpeningHours(hours: DayOpeningHours, labels: OpeningHoursLabels): string {
  switch (hours.kind) {
    case 'closed':
      return labels.closed;
    case 'openAllDay':
      return labels.openAllDay;
    case 'intervals':
      return hours.intervals
        .map(
          (interval) =>
            `${formatTimeOfDay(interval.startMinutes)}–${formatTimeOfDay(interval.endMinutes)}`,
        )
        .join(', ');
  }
}

/** The hours of one date, or the "unknown" label if the date is not listed or not verified. */
export function formatOpeningHoursOnDate(params: {
  readonly openingHours: OpeningHoursByDate | undefined;
  readonly date: IsoDate;
  readonly labels: OpeningHoursLabels;
}): string {
  const hours = params.openingHours?.find((entry) => entry.date === params.date)?.hours;
  return hours === undefined ? params.labels.unknown : formatDayOpeningHours(hours, params.labels);
}
