import { formatTimeOfDay, getMinutesSinceDate } from '../../../../domain/schedule';
import { getDepartureBufferMinutes, type Trip } from '../../../../domain/trip';
import { es } from '../../../../shared/i18n';
import { createIssue, type ValidationIssue } from '../validationIssue';
import type { RowedTimelineEntry } from './itineraryTimeline';

const { messages, expected } = es.importValidation;

function describeLateDeparture(trip: Trip, latestText: string): string {
  const { travel } = trip.overview;
  return travel.mode === 'flight'
    ? messages.airportArrivalTooLate(latestText, travel.airportBufferMinutes)
    : messages.carDepartureTooLate(latestText);
}

/**
 * The `salida` stop starts in time to leave: by plane, at the airport at least
 * the luggage rule's buffer before the flight; by car, at the departure time.
 */
export function validateDeparture(
  trip: Trip,
  timelines: readonly (readonly RowedTimelineEntry[])[],
): ValidationIssue[] {
  const { travel } = trip.overview;
  const departureEntry = timelines.flat().find((entry) => entry.stop.stop.kind === 'departure');
  if (departureEntry === undefined) {
    return [
      createIssue({
        code: 'DEPARTURE_STOP_MISSING',
        section: 'itinerario',
        message: messages.departureStopMissing[travel.mode],
      }),
    ];
  }
  const { stop, rowNumber } = departureEntry.stop;
  const departureMinutes = getMinutesSinceDate(travel.departure.dateTime, stop.date);
  const latestStartMinutes = departureMinutes - getDepartureBufferMinutes(travel);
  if (departureEntry.startMinutes <= latestStartMinutes) {
    return [];
  }
  const latestText = formatTimeOfDay(latestStartMinutes);
  return [
    createIssue({
      code: 'DEPARTURE_TOO_LATE',
      section: 'itinerario',
      rowNumber,
      column: 'hora_inicio',
      receivedValue: formatTimeOfDay(stop.startTime),
      expectedDescription: expected.latestTime(latestText),
      message: describeLateDeparture(trip, latestText),
    }),
  ];
}
