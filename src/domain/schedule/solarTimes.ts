import { TZDate } from '@date-fns/tz';
import type { IsoDate } from './isoDate';
import { MINUTES_PER_DAY, type MinutesOfDay } from './timeOfDay';

const DEGREES_TO_RADIANS = Math.PI / 180;
const DAYS_PER_YEAR = 365;
const MINUTES_PER_DEGREE_OF_LONGITUDE = 4;
const SOLAR_NOON_UTC_MINUTES = 720;
// The sun's centre is 0.833° below the horizon at sunrise: refraction plus the solar radius.
const SUNRISE_ZENITH_DEGREES = 90.833;
const NOON_HOUR = 12;

export interface SolarTimesRequest {
  readonly date: IsoDate;
  readonly latitude: number;
  readonly longitude: number;
  /** IANA zone the times are given in (the trip's `zona_horaria`). */
  readonly timeZone: string;
}

export interface SolarTimes {
  readonly sunrise: MinutesOfDay;
  readonly sunset: MinutesOfDay;
}

function getDayOfYear(date: IsoDate): number {
  const timestamp = Date.parse(`${date}T00:00:00Z`);
  const yearStart = Date.UTC(new Date(timestamp).getUTCFullYear(), 0, 1);
  return Math.round((timestamp - yearStart) / (MINUTES_PER_DAY * 60_000)) + 1;
}

/** Equation of time (minutes) and solar declination (radians), NOAA's Fourier approximation. */
function getSolarPosition(dayOfYear: number) {
  const fractionalYear = ((2 * Math.PI) / DAYS_PER_YEAR) * (dayOfYear - 1);
  const equationOfTimeMinutes =
    229.18 *
    (0.000075 +
      0.001868 * Math.cos(fractionalYear) -
      0.032077 * Math.sin(fractionalYear) -
      0.014615 * Math.cos(2 * fractionalYear) -
      0.040849 * Math.sin(2 * fractionalYear));
  const declination =
    0.006918 -
    0.399912 * Math.cos(fractionalYear) +
    0.070257 * Math.sin(fractionalYear) -
    0.006758 * Math.cos(2 * fractionalYear) +
    0.000907 * Math.sin(2 * fractionalYear) -
    0.002697 * Math.cos(3 * fractionalYear) +
    0.00148 * Math.sin(3 * fractionalYear);
  return { equationOfTimeMinutes, declination };
}

function getUtcOffsetMinutes(date: IsoDate, timeZone: string): number {
  const [year = 0, month = 1, day = 1] = date.split('-').map(Number);
  // Measured at noon so that a daylight-saving change at night does not pick the wrong offset.
  return -new TZDate(year, month - 1, day, NOON_HOUR, 0, 0, timeZone).getTimezoneOffset();
}

function toLocalMinutesOfDay(utcMinutes: number, offsetMinutes: number): MinutesOfDay {
  const localMinutes = Math.round(utcMinutes + offsetMinutes);
  return ((localMinutes % MINUTES_PER_DAY) + MINUTES_PER_DAY) % MINUTES_PER_DAY;
}

/**
 * Local sunrise and sunset with NOAA's general solar position equations,
 * accurate to a couple of minutes. `undefined` during polar day or night,
 * when the sun does not cross the horizon.
 */
export function calculateSolarTimes(request: SolarTimesRequest): SolarTimes | undefined {
  const { equationOfTimeMinutes, declination } = getSolarPosition(getDayOfYear(request.date));
  const latitude = request.latitude * DEGREES_TO_RADIANS;
  const hourAngleCosine =
    Math.cos(SUNRISE_ZENITH_DEGREES * DEGREES_TO_RADIANS) /
      (Math.cos(latitude) * Math.cos(declination)) -
    Math.tan(latitude) * Math.tan(declination);
  if (Math.abs(hourAngleCosine) > 1) {
    return undefined;
  }
  const hourAngleDegrees = Math.acos(hourAngleCosine) / DEGREES_TO_RADIANS;
  const offsetMinutes = getUtcOffsetMinutes(request.date, request.timeZone);
  const sunriseUtc =
    SOLAR_NOON_UTC_MINUTES -
    MINUTES_PER_DEGREE_OF_LONGITUDE * (request.longitude + hourAngleDegrees) -
    equationOfTimeMinutes;
  const sunsetUtc =
    SOLAR_NOON_UTC_MINUTES -
    MINUTES_PER_DEGREE_OF_LONGITUDE * (request.longitude - hourAngleDegrees) -
    equationOfTimeMinutes;
  return {
    sunrise: toLocalMinutesOfDay(sunriseUtc, offsetMinutes),
    sunset: toLocalMinutesOfDay(sunsetUtc, offsetMinutes),
  };
}
