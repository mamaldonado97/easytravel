import { formatTimeOfDay, getMinutesSinceDate } from '../../../../domain/schedule';
import { getRequiredAirportBufferMinutes, type Trip } from '../../../../domain/trip';
import { es } from '../../../../shared/i18n';
import { createIssue, type ValidationIssue } from '../validationIssue';
import type { RowedTimelineEntry } from './itineraryTimeline';

const { messages, expected } = es.importValidation;

/**
 * Travellers reach the airport (the start of the `salida` stop) at least the
 * luggage rule's buffer before the flight.
 */
export function validateAirportDeparture(
  trip: Trip,
  timelines: readonly (readonly RowedTimelineEntry[])[],
): ValidationIssue[] {
  const requiredBufferMinutes = getRequiredAirportBufferMinutes(trip.overview.luggage);
  const departureEntry = timelines.flat().find((entry) => entry.stop.stop.kind === 'departure');
  if (departureEntry === undefined) {
    return [
      createIssue({
        code: 'DEPARTURE_STOP_MISSING',
        section: 'itinerario',
        message: messages.departureStopMissing,
      }),
    ];
  }
  const { stop, rowNumber } = departureEntry.stop;
  const flightMinutes = getMinutesSinceDate(trip.overview.departure.dateTime, stop.date);
  const latestArrivalMinutes = flightMinutes - requiredBufferMinutes;
  if (departureEntry.startMinutes <= latestArrivalMinutes) {
    return [];
  }
  const latestText = formatTimeOfDay(latestArrivalMinutes);
  return [
    createIssue({
      code: 'AIRPORT_ARRIVAL_TOO_LATE',
      section: 'itinerario',
      rowNumber,
      column: 'hora_inicio',
      receivedValue: formatTimeOfDay(stop.startTime),
      expectedDescription: expected.latestTime(latestText),
      message: messages.airportArrivalTooLate(latestText, requiredBufferMinutes),
    }),
  ];
}
