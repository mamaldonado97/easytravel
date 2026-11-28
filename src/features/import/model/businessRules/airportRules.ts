import { formatTimeOfDay, getMinutesSinceDate } from '../../../../domain/schedule';
import { getRequiredAirportBufferMinutes, type Trip } from '../../../../domain/trip';
import { es } from '../../../../shared/i18n';
import { createIssue, type ValidationIssue } from '../validationIssue';
import type { RowedTimelineEntry } from './itineraryTimeline';

const { messages, expected, luggage } = es.importValidation;

function checkBufferRule(trip: Trip, requiredBufferMinutes: number): ValidationIssue[] {
  if (trip.overview.airportBufferMinutes === requiredBufferMinutes) {
    return [];
  }
  return [
    createIssue({
      code: 'AIRPORT_BUFFER_RULE_MISMATCH',
      section: 'viaje',
      rowNumber: 1,
      column: 'antelacion_aeropuerto_min',
      receivedValue: String(trip.overview.airportBufferMinutes),
      expectedDescription: String(requiredBufferMinutes),
      message: messages.airportBufferRuleMismatch(
        requiredBufferMinutes,
        luggage[trip.overview.luggage],
      ),
    }),
  ];
}

/**
 * Travellers reach the airport (the start of the `salida` stop) at least the
 * rule's buffer before the flight. The buffer comes from the luggage rule, not
 * from the declared value, so a wrong declared value cannot hide a late arrival.
 */
export function validateAirportDeparture(
  trip: Trip,
  timelines: readonly (readonly RowedTimelineEntry[])[],
): ValidationIssue[] {
  const requiredBufferMinutes = getRequiredAirportBufferMinutes(trip.overview.luggage);
  const bufferIssues = checkBufferRule(trip, requiredBufferMinutes);
  const departureEntry = timelines.flat().find((entry) => entry.stop.stop.kind === 'departure');
  if (departureEntry === undefined) {
    return [
      ...bufferIssues,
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
    return bufferIssues;
  }
  const latestText = formatTimeOfDay(latestArrivalMinutes);
  return [
    ...bufferIssues,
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
