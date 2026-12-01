import { describe, expect, it } from 'vitest';
import type { TripRequest } from '../src/domain/trip';
import {
  planDayRecord,
  planNoticeRecord,
  planPlaceRecord,
  planPracticalInfoRecord,
  planRestaurantRecord,
  planStopRecord,
  planTransportRecord,
  planTripRecord,
  toTripRequest,
  tripRequestSchema,
} from '../src/schema';
import { loadV4RequestValue } from './fixtures/v4Fixture';
import { buildTripPrompt } from '../src/features/planner';

const lisbonRequest: TripRequest = toTripRequest(tripRequestSchema.parse(loadV4RequestValue()));

describe('buildTripPrompt', () => {
  const prompt = buildTripPrompt(lisbonRequest);

  it('is fixed by a snapshot, so any change to what the AI reads is reviewed', () => {
    expect(prompt).toMatchSnapshot();
  });

  it('documents every field of the v4 contract, so prompt and validator agree', () => {
    const records = [
      planTripRecord,
      planDayRecord,
      planStopRecord,
      planPlaceRecord,
      planRestaurantRecord,
      planTransportRecord,
      planPracticalInfoRecord,
      planNoticeRecord,
    ];
    for (const record of records) {
      for (const fieldName of record.fieldNames) {
        expect(prompt).toContain(`- ${fieldName}`);
      }
    }
  });

  it('carries the trip data and only the chosen pace and luggage rules', () => {
    expect(prompt).toContain('- Destino: Lisboa');
    expect(prompt).toContain('(3 días)');
    expect(prompt).toContain('aerolínea: sin indicar');
    expect(prompt).toContain('en el aeropuerto 90 min antes');
    expect(prompt).toContain('Con solo equipaje de mano');
    expect(prompt).toContain('Con ritmo activo');
    expect(prompt).not.toContain('Con ritmo relajado');
  });

  it('adapts the rules to checked luggage, another pace and an empty form', () => {
    const otherPrompt = buildTripPrompt({
      ...lisbonRequest,
      luggage: 'checkedBag',
      pace: 'relaxed',
      restDates: [],
      mustSee: undefined,
      includesDayTrips: true,
      arrival: { ...lisbonRequest.arrival, airline: 'TAP' },
    });
    expect(otherPrompt).toContain('en el aeropuerto 120 min antes');
    expect(otherPrompt).toContain('consigna');
    expect(otherPrompt).toContain('Con ritmo relajado');
    expect(otherPrompt).toContain(
      'Días sin actividades (solo llegada, salida o descanso): ninguno',
    );
    expect(otherPrompt).toContain('- Imprescindibles: sin indicar');
    expect(otherPrompt).toContain('- Excursiones fuera de la ciudad: sí');
    expect(otherPrompt).toContain('aerolínea: TAP');
  });
});
