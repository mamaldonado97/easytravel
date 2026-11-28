import { formatTimeOfDay, MINUTES_PER_DAY } from '../../../../domain/schedule';
import type { Trip } from '../../../../domain/trip';
import { transferModeEnum } from '../../../../schema';
import { es } from '../../../../shared/i18n';
import { createIssue, type ValidationIssue } from '../validationIssue';
import type { RowedTimelineEntry } from './itineraryTimeline';

const { messages, expected } = es.importValidation;

function checkEndTime(entry: RowedTimelineEntry): ValidationIssue[] {
  const { stop, rowNumber } = entry.stop;
  const expectedEndTime = (stop.startTime + stop.durationMinutes) % MINUTES_PER_DAY;
  if (stop.endTime === expectedEndTime) {
    return [];
  }
  const expectedText = formatTimeOfDay(expectedEndTime);
  return [
    createIssue({
      code: 'END_TIME_MISMATCH',
      section: 'itinerario',
      rowNumber,
      column: 'hora_fin',
      receivedValue: formatTimeOfDay(stop.endTime),
      expectedDescription: expected.exactValue(expectedText),
      message: messages.endTimeMismatch(expectedText),
    }),
  ];
}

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

function checkLastTransfer(trip: Trip): ValidationIssue[] {
  const lastStop = trip.itinerary.at(-1);
  if (lastStop === undefined || lastStop.transferToNext.mode === 'none') {
    return [];
  }
  return [
    createIssue({
      code: 'LAST_STOP_TRANSFER_NOT_NONE',
      section: 'itinerario',
      rowNumber: trip.itinerary.length,
      column: 'traslado_modo',
      receivedValue: transferModeEnum.format.serialize(lastStop.transferToNext.mode),
      expectedDescription: transferModeEnum.format.serialize('none'),
      message: messages.lastStopTransferNotNone,
    }),
  ];
}

/** `hora_fin = hora_inicio + duracion_min`, and each stop starts after the previous one plus its transfer. */
export function validateItineraryTimes(
  trip: Trip,
  timelines: readonly (readonly RowedTimelineEntry[])[],
): ValidationIssue[] {
  const entryIssues = timelines
    .flat()
    .flatMap((entry) => [...checkEndTime(entry), ...checkChaining(entry)]);
  return [...entryIssues, ...checkLastTransfer(trip)];
}
