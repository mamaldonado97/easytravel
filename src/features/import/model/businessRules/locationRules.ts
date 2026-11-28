import {
  buildGoogleMapsPlaceUrl,
  doesGoogleMapsUrlMatchCoordinates,
} from '../../../../domain/routing';
import type { Trip, VerifiedLocation } from '../../../../domain/trip';
import type { SectionName } from '../../../../schema';
import { es } from '../../../../shared/i18n';
import { createIssue, type ValidationIssue } from '../validationIssue';

const { messages, expected } = es.importValidation;

function checkMapsUrls(
  sectionName: SectionName,
  locations: readonly VerifiedLocation[],
): ValidationIssue[] {
  return locations.flatMap((location, index) => {
    if (doesGoogleMapsUrlMatchCoordinates(location.googleMapsUrl, location.coordinates)) {
      return [];
    }
    return [
      createIssue({
        code: 'GOOGLE_MAPS_URL_MISMATCH',
        section: sectionName,
        rowNumber: index + 1,
        column: 'google_maps_url',
        receivedValue: location.googleMapsUrl,
        expectedDescription: expected.mapsUrl(buildGoogleMapsPlaceUrl(location.coordinates)),
        message: messages.googleMapsUrlMismatch,
      }),
    ];
  });
}

function checkRainPlans(trip: Trip): ValidationIssue[] {
  return trip.itinerary.flatMap((stop, index) => {
    const place = trip.places.find((candidate) => candidate.id === stop.refId);
    const needsRainPlan = stop.kind === 'activity' && place?.isIndoor === false;
    if (!needsRainPlan || stop.rainPlanPlaceId !== undefined) {
      return [];
    }
    return [
      createIssue({
        code: 'PLAN_B_MISSING',
        section: 'itinerario',
        rowNumber: index + 1,
        column: 'plan_b_ref_id',
        receivedValue: '',
        expectedDescription: expected.indoorPlace,
        message: messages.planBMissing,
      }),
    ];
  });
}

/** Map links match the coordinates, and outdoor stops have an indoor plan B. */
export function validateLocations(trip: Trip): ValidationIssue[] {
  return [
    ...checkMapsUrls('lugares', trip.places),
    ...checkMapsUrls('restaurantes', trip.restaurants),
    ...checkRainPlans(trip),
  ];
}
