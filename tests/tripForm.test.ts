import { describe, expect, it } from 'vitest';
import type { IsoDate } from '../src/domain/schedule';
import {
  createEmptyTripForm,
  applyTripFormChanges,
  listFormTripDates,
  readTripFormValues,
  validateTripForm,
  type TripFormValues,
} from '../src/features/planner/model/tripForm';

const TODAY = '2026-11-28' as IsoDate;

function lisbonForm(changes: Partial<TripFormValues> = {}): TripFormValues {
  return {
    ...createEmptyTripForm(),
    destination: 'Lisboa',
    startDate: '2026-12-11',
    endDate: '2026-12-13',
    travelerCount: '2',
    arrivalDate: '2026-12-11',
    arrivalTime: '23:55',
    arrivalAirport: 'Aeropuerto Humberto Delgado (LIS)',
    departureDate: '2026-12-13',
    departureTime: '21:45',
    departureAirport: 'Aeropuerto Humberto Delgado (LIS)',
    accommodationAddress: 'Rua Martim Vaz 80, Lisboa',
    restDates: ['2026-12-11'],
    ...changes,
  };
}

describe('validateTripForm', () => {
  it('turns a complete form into the trip request', () => {
    const result = validateTripForm(lisbonForm({ destination: '  Lisboa ', mustSee: ' ' }), TODAY);
    expect(result.ok).toBe(true);
    if (!result.ok) {
      return;
    }
    expect(result.value).toMatchObject({
      destination: 'Lisboa',
      travelerCount: 2,
      luggage: 'carryOnOnly',
      travel: {
        mode: 'flight',
        arrival: {
          dateTime: { date: '2026-12-11', minutesOfDay: 23 * 60 + 55 },
          airport: 'Aeropuerto Humberto Delgado (LIS)',
        },
      },
      restDates: ['2026-12-11'],
      mustSee: undefined,
      createdOn: TODAY,
    });
  });

  it('reports every missing required field', () => {
    const result = validateTripForm(createEmptyTripForm(), TODAY);
    expect(result.ok ? {} : result.error).toEqual({
      destination: 'Este dato es obligatorio.',
      arrivalAirport: 'Este dato es obligatorio.',
      departureAirport: 'Este dato es obligatorio.',
      accommodationAddress: 'Este dato es obligatorio.',
      startDate: 'Indica una fecha válida.',
      endDate: 'Indica una fecha válida.',
    });
  });

  it.each([
    [{ endDate: '2026-12-10' }, 'endDate', 'anterior al primero'],
    [{ endDate: '2027-01-30' }, 'endDate', 'como mucho 14 días'],
    [{ travelerCount: '0' }, 'travelerCount', 'Entre 1 y'],
    [{ arrivalTime: '' }, 'arrivalDate', 'la fecha y la hora'],
    [{ arrivalDate: '2026-12-09' }, 'arrivalDate', 'entre el primer y el último día'],
    [{ departureDate: '2026-12-14' }, 'departureDate', 'entre el primer y el último día'],
    [{ departureTime: '' }, 'departureDate', 'la fecha y la hora'],
    [
      { departureDate: '2026-12-11', departureTime: '20:00' },
      'departureDate',
      'posterior a la llegada',
    ],
  ] as const)('rejects %o in %s', (changes, field, message) => {
    const result = validateTripForm(lisbonForm(changes), TODAY);
    expect(result.ok ? undefined : result.error[field]).toContain(message);
  });

  it('asks for no airport when travelling by car', () => {
    const result = validateTripForm(
      lisbonForm({ travelMode: 'car', arrivalAirport: '', departureAirport: ' ' }),
      TODAY,
    );
    expect(result.ok ? result.value.travel : undefined).toEqual({
      mode: 'car',
      arrival: { dateTime: { date: '2026-12-11', minutesOfDay: 23 * 60 + 55 } },
      departure: { dateTime: { date: '2026-12-13', minutesOfDay: 21 * 60 + 45 } },
    });
  });

  it('still asks for both times when travelling by car', () => {
    const result = validateTripForm(lisbonForm({ travelMode: 'car', departureTime: '' }), TODAY);
    expect(result.ok ? undefined : result.error.departureDate).toContain('la fecha y la hora');
  });

  it('drops rest days left over from other dates', () => {
    const result = validateTripForm(lisbonForm({ restDates: ['2026-12-01', '2026-12-12'] }), TODAY);
    expect(result.ok ? result.value.restDates : []).toEqual(['2026-12-12']);
  });
});

describe('trip form helpers', () => {
  it('lists the trip dates only for a valid, short enough range', () => {
    expect(listFormTripDates(lisbonForm())).toEqual(['2026-12-11', '2026-12-12', '2026-12-13']);
    expect(listFormTripDates(lisbonForm({ endDate: '' }))).toEqual([]);
    expect(listFormTripDates(lisbonForm({ endDate: '2027-02-01' }))).toEqual([]);
  });

  it('restores a saved form, or starts afresh from something unreadable', () => {
    expect(readTripFormValues(lisbonForm())).toEqual(lisbonForm());
    expect(readTripFormValues('roto')).toEqual(createEmptyTripForm());
    expect(readTripFormValues({ destination: 'Oporto', pace: 'muy rápido' })).toMatchObject({
      destination: 'Oporto',
      pace: 'normal',
      travelMode: 'flight',
    });
  });

  it('fills the flight dates with the trip dates until they are changed by hand', () => {
    const empty = createEmptyTripForm();
    const withStart = applyTripFormChanges(empty, { startDate: '2026-12-11' });
    const withEnd = applyTripFormChanges(withStart, { endDate: '2026-12-13' });
    expect([withEnd.arrivalDate, withEnd.departureDate]).toEqual(['2026-12-11', '2026-12-13']);
    const movedStart = applyTripFormChanges(withEnd, { startDate: '2026-12-10' });
    expect(movedStart.arrivalDate).toBe('2026-12-10');
    const handPicked = applyTripFormChanges(movedStart, { arrivalDate: '2026-12-11' });
    expect(applyTripFormChanges(handPicked, { startDate: '2026-12-09' }).arrivalDate).toBe(
      '2026-12-11',
    );
  });
});
