import { describe, expect, it } from 'vitest';
import type { IsoDate } from './isoDate';
import { calculateSolarTimes } from './solarTimes';
import { parseTimeOfDay } from './timeOfDay';

const TOLERANCE_MINUTES = 3;

function toMinutes(time: string): number {
  const result = parseTimeOfDay(time);
  if (!result.ok) {
    throw new Error(`Bad time in test: ${time}`);
  }
  return result.value;
}

describe('calculateSolarTimes', () => {
  it.each([
    // Published times (timeanddate.com) for the reference places and dates.
    {
      place: 'Lisbon',
      date: '2026-12-12',
      latitude: 38.7167,
      longitude: -9.1382,
      timeZone: 'Europe/Lisbon',
      sunrise: '07:43',
      sunset: '17:13',
    },
    {
      place: 'Madrid',
      date: '2026-07-01',
      latitude: 40.4168,
      longitude: -3.7038,
      timeZone: 'Europe/Madrid',
      sunrise: '06:45',
      sunset: '21:49',
    },
    {
      place: 'Tokyo',
      date: '2026-03-20',
      latitude: 35.6762,
      longitude: 139.6503,
      timeZone: 'Asia/Tokyo',
      sunrise: '05:45',
      sunset: '17:53',
    },
    {
      place: 'Sydney',
      date: '2026-01-15',
      latitude: -33.8688,
      longitude: 151.2093,
      timeZone: 'Australia/Sydney',
      sunrise: '06:00',
      sunset: '20:09',
    },
  ])('matches published sunrise and sunset in $place', (example) => {
    const times = calculateSolarTimes({
      date: example.date as IsoDate,
      latitude: example.latitude,
      longitude: example.longitude,
      timeZone: example.timeZone,
    });
    expect(times).toBeDefined();
    expect(Math.abs((times?.sunrise ?? 0) - toMinutes(example.sunrise))).toBeLessThanOrEqual(
      TOLERANCE_MINUTES,
    );
    expect(Math.abs((times?.sunset ?? 0) - toMinutes(example.sunset))).toBeLessThanOrEqual(
      TOLERANCE_MINUTES,
    );
  });

  it('has no sunrise during the polar night', () => {
    expect(
      calculateSolarTimes({
        date: '2026-12-21' as IsoDate,
        latitude: 69.6492,
        longitude: 18.9553,
        timeZone: 'Europe/Oslo',
      }),
    ).toBeUndefined();
  });
});
