import type { Trip } from '../../../../domain/trip';
import { es } from '../../../../shared/i18n';
import { createIssue, type ValidationIssue } from '../validationIssue';

const { messages, expected } = es.importValidation;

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

/** Outdoor stops have an indoor plan B. */
export function validateLocations(trip: Trip): ValidationIssue[] {
  return checkRainPlans(trip);
}
