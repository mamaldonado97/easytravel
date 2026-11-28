import { describe, expect, it } from 'vitest';
import {
  buildGoogleMapsPlaceUrl,
  doesGoogleMapsUrlMatchCoordinates,
  parseGoogleMapsPlaceUrl,
} from './googleMapsUrls';

const accommodation = { latitude: 38.716677, longitude: -9.138248 };
const accommodationUrl = 'https://www.google.com/maps/search/?api=1&query=38.716677,-9.138248';

describe('Google Maps place URLs', () => {
  it('builds the exact URL the prompt asks for', () => {
    expect(buildGoogleMapsPlaceUrl(accommodation)).toBe(accommodationUrl);
    expect(buildGoogleMapsPlaceUrl({ latitude: 38.7, longitude: -9.1 })).toBe(
      'https://www.google.com/maps/search/?api=1&query=38.700000,-9.100000',
    );
  });

  it('reads the coordinates back', () => {
    expect(parseGoogleMapsPlaceUrl(accommodationUrl)).toEqual(accommodation);
    expect(parseGoogleMapsPlaceUrl('https://maps.app.goo.gl/abc')).toBeUndefined();
  });

  it('matches a URL against coordinates', () => {
    expect(doesGoogleMapsUrlMatchCoordinates(accommodationUrl, accommodation)).toBe(true);
    expect(
      doesGoogleMapsUrlMatchCoordinates(accommodationUrl, {
        latitude: 38.7167,
        longitude: -9.138248,
      }),
    ).toBe(false);
    expect(doesGoogleMapsUrlMatchCoordinates('not a url', accommodation)).toBe(false);
  });
});
