import { formatTimeOfDay } from '../../../../domain/schedule';
import { es } from '../../../../shared/i18n';
import { createIssue, type ValidationIssue } from '../validationIssue';
import type { RowedTimelineEntry } from './itineraryTimeline';

const { messages, expected } = es.importValidation;

function checkChaining(entry: RowedTimelineEntry): ValidationIssue[] {
  const earliestStart = entry.earliestStartMinutes;
  if (earliestStart === undefined || entry.startMinutes >= earliestStart) {
    return [];
  }
  const earliestText = formatTimeOfDay(earliestStart);
  return [
    createIssue({
      code: 'TIME_CHAINING_VIOLATION',
      section: 'itinerario',
      rowNumber: entry.stop.rowNumber,
      column: 'hora_inicio',
      receivedValue: formatTimeOfDay(entry.stop.startTime),
      expectedDescription: expected.earliestTime(earliestText),
      message: messages.timeChainingViolation(earliestText),
    }),
  ];
}

/** Each stop with a fixed time starts after the previous one plus its transfer. */
export function validateItineraryTimes(
  timelines: readonly (readonly RowedTimelineEntry[])[],
): ValidationIssue[] {
  return timelines.flat().flatMap(checkChaining);
}
