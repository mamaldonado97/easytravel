import { describe, expect, it } from 'vitest';
import { calculateTripBudget } from '../src/domain/budget';
import {
  buildGoogleMapsPlaceSearchUrl,
  buildGoogleMapsRouteUrl,
  buildPlaceQuery,
  canBuildGoogleMapsRoute,
} from '../src/domain/routing';
import { getLocalDateTimeInZone, type IsoDate } from '../src/domain/schedule';
import {
  countPendingReservations,
  findStopById,
  getDaysUntilTrip,
  getFocusDate,
  getNextStop,
  getSelectedMealOptionId,
  getStopCoordinates,
  getStopId,
  getStopPlaceQuery,
  type Trip,
} from '../src/domain/trip';
import { atLisbonTime, loadLisbonTrip } from './fixtures/lisbonTrip';

const trip = loadLisbonTrip();

describe('getLocalDateTimeInZone', () => {
  it('reads the wall clock of the destination', () => {
    const instant = new Date('2026-12-12T09:30:00Z');
    expect(getLocalDateTimeInZone(instant, 'Europe/Lisbon')).toEqual({
      date: '2026-12-12',
      minutesOfDay: 570,
    });
    expect(getLocalDateTimeInZone(instant, 'Europe/Madrid')).toEqual({
      date: '2026-12-12',
      minutesOfDay: 630,
    });
    expect(getLocalDateTimeInZone(new Date('2026-12-12T23:30:00Z'), 'Europe/Madrid').date).toBe(
      '2026-12-13',
    );
  });
});

describe('getNextStop', () => {
  it('is the first stop before the trip', () => {
    expect(getNextStop(trip, atLisbonTime('2026-11-28T10:00'))?.title).toBe(
      'Llegada al aeropuerto de Lisboa',
    );
  });

  it('follows the clock of the destination during the trip', () => {
    expect(getNextStop(trip, atLisbonTime('2026-12-12T10:00'))?.title).toBe('Graça');
    expect(getNextStop(trip, atLisbonTime('2026-12-12T22:00'))?.title).toBe('Desayuno');
  });

  it('places the 00:35 arrival at the accommodation after the 23:55 landing', () => {
    expect(getNextStop(trip, atLisbonTime('2026-12-12T00:10'))?.title).toBe(
      'Llegada al alojamiento',
    );
  });

  it('is undefined once the last stop has started', () => {
    expect(getNextStop(trip, atLisbonTime('2026-12-13T19:30'))).toBeUndefined();
  });
});

describe('focus helpers', () => {
  it('opens today while travelling and the first day otherwise', () => {
    expect(getFocusDate(trip, atLisbonTime('2026-12-12T12:00'))).toBe('2026-12-12');
    expect(getFocusDate(trip, atLisbonTime('2026-11-28T12:00'))).toBe('2026-12-11');
    expect(getFocusDate(trip, atLisbonTime('2027-01-10T12:00'))).toBe('2026-12-11');
  });
});

describe('getDaysUntilTrip', () => {
  it('counts days to the start in the calendar', () => {
    expect(getDaysUntilTrip(trip, '2026-11-28' as IsoDate)).toBe(13);
    expect(getDaysUntilTrip(trip, '2026-12-11' as IsoDate)).toBe(0);
    expect(getDaysUntilTrip(trip, '2026-12-13' as IsoDate)).toBe(-2);
  });
});

describe('countPendingReservations', () => {
  it('counts reserve notices', () => {
    expect(countPendingReservations(trip)).toBe(1);
  });

  it('adds visited places that require booking, once each', () => {
    const withBookings: Trip = {
      ...trip,
      places: trip.places.map((place) =>
        ['L11', 'L03', 'L15'].includes(place.id) ? { ...place, requiresReservation: true } : place,
      ),
      notices: [...trip.notices, { kind: 'reserve', message: 'Reserva la cena', refId: undefined }],
    };
    // L11 is already in a notice, L15 is only a rain plan: L11, L03 and the new notice.
    expect(countPendingReservations(withBookings)).toBe(3);
  });
});

describe('meal selections', () => {
  const dinner = findStopById(trip, '2-12');

  it('defaults to the main option and accepts only one of the options', () => {
    expect(dinner).toBeDefined();
    if (dinner !== undefined) {
      expect(getSelectedMealOptionId(dinner, {})).toBe('R07');
      expect(getSelectedMealOptionId(dinner, { '2-12': 'R08' })).toBe('R08');
      expect(getSelectedMealOptionId(dinner, { '2-12': 'R01' })).toBe('R07');
      expect(getStopId(dinner)).toBe('2-12');
    }
  });

  it('locates stops on the map, following the chosen option', () => {
    const [arrival, accommodation] = trip.itinerary;
    expect(arrival && getStopCoordinates(trip, arrival, {})).toBeUndefined();
    expect(accommodation && getStopCoordinates(trip, accommodation, {})).toEqual({
      latitude: 38.716677,
      longitude: -9.138248,
    });
    expect(dinner && getStopCoordinates(trip, dinner, { '2-12': 'R08' })).toEqual({
      latitude: 38.7213,
      longitude: -9.1351,
    });
  });
});

describe('calculateTripBudget', () => {
  it('adds the main meal options, transfers and paid tickets per person', () => {
    const budget = calculateTripBudget(trip, {});
    // Meals R01, R04, R07, R10, R13, R16: minimums 4+15+35+3+15+10, maximums 7+25+50+6+25+16.
    expect(budget.meals).toEqual({ minimum: 82, maximum: 129 });
    expect(budget.transfers).toBeCloseTo(28.2);
    expect(budget.tickets).toBe(18);
    expect(budget.total.minimum).toBeCloseTo(128.2);
    expect(budget.total.maximum).toBeCloseTo(175.2);
    expect(budget.hasUnknownMealPrices).toBe(false);
  });

  it('follows the chosen options', () => {
    expect(calculateTripBudget(trip, { '2-12': 'R08' }).meals).toEqual({
      minimum: 59,
      maximum: 97,
    });
  });

  it('flags restaurants without a price and uses one bound when the other is missing', () => {
    const withMissingPrices: Trip = {
      ...trip,
      restaurants: trip.restaurants.map((restaurant) => {
        if (restaurant.id === 'R01') {
          return {
            ...restaurant,
            minimumPricePerPerson: undefined,
            maximumPricePerPerson: undefined,
          };
        }
        return restaurant.id === 'R04'
          ? { ...restaurant, minimumPricePerPerson: undefined }
          : restaurant;
      }),
    };
    const budget = calculateTripBudget(withMissingPrices, {});
    expect(budget.hasUnknownMealPrices).toBe(true);
    expect(budget.meals).toEqual({ minimum: 88, maximum: 122 });
  });
});

describe('Google Maps links by place name', () => {
  it('searches a place by its name and address', () => {
    expect(
      buildPlaceQuery({ name: 'Torre de Belém', address: 'Avenida Brasília, Lisboa' }, 'Lisboa'),
    ).toBe('Torre de Belém, Avenida Brasília, Lisboa');
    expect(buildPlaceQuery({ name: 'Chiado', address: undefined }, 'Lisboa')).toBe(
      'Chiado, Lisboa',
    );
    expect(
      buildPlaceQuery(
        { name: 'Praça do Comércio', address: 'Praça do Comércio, 1100-148 Lisboa' },
        'Lisboa',
      ),
    ).toBe('Praça do Comércio, 1100-148 Lisboa');
    expect(buildGoogleMapsPlaceSearchUrl('Torre de Belém, Lisboa')).toBe(
      'https://www.google.com/maps/search/?api=1&query=Torre%20de%20Bel%C3%A9m%2C%20Lisboa',
    );
  });

  it('gives each kind of stop its place query', () => {
    const [arrival, accommodation, breakfast, viewpoint] = trip.itinerary;
    expect(arrival && getStopPlaceQuery(trip, arrival, {})).toBeUndefined();
    expect(accommodation && getStopPlaceQuery(trip, accommodation, {})).toBe(
      'Rua Martim Vaz 80, Lisboa',
    );
    expect(breakfast && getStopPlaceQuery(trip, breakfast, { '2-1': 'R02' })).toBe(
      'Doce Mila, Rua da Palma, Lisboa',
    );
    expect(viewpoint && getStopPlaceQuery(trip, viewpoint, {})).toBe(
      'Miradouro da Senhora do Monte, Largo Monte, 1170-253 Lisboa',
    );
  });

  it('builds directions through the places in order', () => {
    expect(buildGoogleMapsRouteUrl(['A, Lisboa', 'B, Lisboa', 'C, Lisboa'], 'walking')).toBe(
      'https://www.google.com/maps/dir/?api=1&origin=A%2C%20Lisboa&destination=C%2C%20Lisboa&waypoints=B%2C%20Lisboa&travelmode=walking',
    );
    expect(buildGoogleMapsRouteUrl(['A', 'B'], 'transit')).not.toContain('waypoints');
  });

  it('accepts between 2 and 11 places (9 waypoints)', () => {
    const places = (count: number) =>
      Array.from({ length: count }, (_, index) => `Sitio ${String(index)}`);
    expect(buildGoogleMapsRouteUrl(places(1), 'walking')).toBeUndefined();
    expect(buildGoogleMapsRouteUrl(places(11), 'walking')).toContain('Sitio%2010');
    expect(buildGoogleMapsRouteUrl(places(12), 'walking')).toBeUndefined();
    expect(canBuildGoogleMapsRoute(11)).toBe(true);
    expect(canBuildGoogleMapsRoute(12)).toBe(false);
  });
});
