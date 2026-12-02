import type { Trip } from '../../../../domain/trip';
import { es } from '../../../../shared/i18n';
import { createIssue, type ValidationIssue } from '../validationIssue';
import { validateAirportDeparture } from './airportRules';
import { validateGuide } from './guideRules';
import { buildItineraryTimelines } from './itineraryTimeline';
import { validateItineraryTimes } from './itineraryTimeRules';
import { validateLocations } from './locationRules';
import { validateMeals } from './mealRules';
import { validateOpeningHours } from './openingHoursRules';
import { validateTripCalendar } from './tripCalendarRules';

export interface BusinessRuleOptions {
  /** v3 always has a guide; in v4 it is optional and only checked once it is there. */
  readonly isGuideExpected: boolean;
}

/** Layer 5. Rules of a feasible trip: dates, times, opening hours, airport, meals and guide. */
export function validateBusinessRules(
  trip: Trip,
  options: BusinessRuleOptions = { isGuideExpected: true },
): ValidationIssue[] {
  // With nothing planned, every other rule would only add noise to the one thing to fix.
  if (!trip.itinerary.some((stop) => stop.kind === 'activity')) {
    return [
      createIssue({
        code: 'EMPTY_ITINERARY',
        message: es.importValidation.messages.emptyItinerary,
      }),
    ];
  }
  const timelines = buildItineraryTimelines(trip.itinerary);
  return [
    ...validateTripCalendar(trip),
    ...validateItineraryTimes(timelines),
    ...validateOpeningHours(trip, timelines),
    ...validateAirportDeparture(trip, timelines),
    ...validateMeals(trip),
    ...(options.isGuideExpected ? validateGuide(trip) : []),
    ...validateLocations(trip),
  ];
}
