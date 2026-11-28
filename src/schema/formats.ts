import {
  formatTimeOfDay,
  MINUTES_PER_DAY,
  parseIsoDate,
  parseTimeOfDay,
  type DatedOpeningHours,
  type DayOpeningHours,
  type IsoDate,
  type LocalDateTime,
  type OpeningHoursByDate,
  type OpeningInterval,
} from '../domain/schedule';
import { es } from '../shared/i18n';
import { fail, succeed, type Result } from '../shared/lib';

/** Codes a single field can fail with. Every one is also a `ValidationIssueCode`. */
export type FieldFailureCode =
  | 'PLACEHOLDER_VALUE'
  | 'INVALID_DATE'
  | 'INVALID_TIME'
  | 'INVALID_DATE_TIME'
  | 'INVALID_NUMBER'
  | 'INVALID_COORDINATE'
  | 'INVALID_BOOLEAN'
  | 'ENUM_VALUE_NOT_ALLOWED'
  | 'INVALID_OPENING_HOURS'
  | 'INVALID_ID_FORMAT'
  | 'INVALID_URL'
  | 'INVALID_PHONE'
  | 'INVALID_TIME_ZONE'
  | 'INVALID_CURRENCY'
  | 'UNSUPPORTED_SCHEMA_VERSION';

/** Codes a field can be flagged with while still being usable. */
export type FieldWarningCode = 'COORDINATE_PRECISION_LOW';

/**
 * How one CSV cell is read and written. `parse` receives a non-empty string;
 * emptiness is decided by the column's presence rule, not by the format.
 */
export interface FieldFormat<Value> {
  parse(text: string): Result<Value, FieldFailureCode>;
  // Method syntax keeps formats of different value types assignable to a common column type.
  serialize(value: Value): string;
  readonly expectedDescription: string;
  readonly inspectWarning?: (text: string) => FieldWarningCode | undefined;
}

export const SCHEMA_VERSION = '3';
export const LIST_SEPARATOR = ';';
export const OPENING_HOURS_ENTRY_SEPARATOR = '; ';
export const COORDINATE_DECIMALS = 6;

const OPENING_HOURS_CLOSED = 'cerrado';
const OPENING_HOURS_ALL_DAY = '24h';
const BOOLEAN_TRUE = 'si';
const BOOLEAN_FALSE = 'no';
const MAXIMUM_LATITUDE = 90;
const MAXIMUM_LONGITUDE = 180;

/** Values the prompt forbids for unknown data; they must be left empty instead. */
const PLACEHOLDER_VALUES = new Set(['VERIFICAR', 'N/A', 'NA', '?', '-', '—', 'TBD', 'PENDIENTE']);

const DECIMAL_PATTERN = /^\d+(?:\.\d+)?$/;
const INTEGER_PATTERN = /^\d+$/;
const COORDINATE_PATTERN = /^-?\d{1,3}(?:\.(\d+))?$/;
const DATE_TIME_PATTERN = /^(\S+) (\S+)$/;
const OPENING_HOURS_ENTRY_PATTERN = /^(\d{4}-\d{2}-\d{2}) (.+)$/;
const OPENING_INTERVAL_PATTERN = /^(\d{2}:\d{2})-(\d{2}:\d{2})$/;
const URL_PATTERN = /^https?:\/\/\S+$/;
const PHONE_PATTERN = /^\+\d{7,15}$/;
const CURRENCY_PATTERN = /^[A-Z]{3}$/;
const COLUMN_NAME_PATTERN = /^[a-z_]+$/;

export const textFormat: FieldFormat<string> = {
  parse: (text) =>
    PLACEHOLDER_VALUES.has(text.trim().toUpperCase()) ? fail('PLACEHOLDER_VALUE') : succeed(text),
  serialize: (value) => value,
  expectedDescription: es.formats.text,
};

export const isoDateFormat: FieldFormat<IsoDate> = {
  parse: (text) => {
    const result = parseIsoDate(text);
    return result.ok ? result : fail('INVALID_DATE');
  },
  serialize: (value) => value,
  expectedDescription: es.formats.isoDate,
};

export const timeOfDayFormat: FieldFormat<number> = {
  parse: (text) => {
    const result = parseTimeOfDay(text);
    return result.ok ? result : fail('INVALID_TIME');
  },
  serialize: (value) => formatTimeOfDay(value),
  expectedDescription: es.formats.timeOfDay,
};

export const localDateTimeFormat: FieldFormat<LocalDateTime> = {
  parse: (text) => {
    const [, dateText = '', timeText = ''] = DATE_TIME_PATTERN.exec(text) ?? [];
    const date = parseIsoDate(dateText);
    const time = parseTimeOfDay(timeText);
    return date.ok && time.ok
      ? succeed({ date: date.value, minutesOfDay: time.value })
      : fail('INVALID_DATE_TIME');
  },
  serialize: (value) => `${value.date} ${formatTimeOfDay(value.minutesOfDay)}`,
  expectedDescription: es.formats.localDateTime,
};

export const decimalFormat: FieldFormat<number> = {
  parse: (text) => (DECIMAL_PATTERN.test(text) ? succeed(Number(text)) : fail('INVALID_NUMBER')),
  serialize: (value) => String(value),
  expectedDescription: es.formats.decimal,
};

/** A whole number between `minimum` and `maximum`, both included. */
export function createIntegerFormat(minimum: number, maximum: number): FieldFormat<number> {
  return {
    parse: (text) => {
      const value = Number(text);
      const isInRange = INTEGER_PATTERN.test(text) && value >= minimum && value <= maximum;
      return isInRange ? succeed(value) : fail('INVALID_NUMBER');
    },
    serialize: (value) => String(value),
    expectedDescription: es.formats.integerInRange(minimum, maximum),
  };
}

export const nonNegativeIntegerFormat = createIntegerFormat(0, Number.MAX_SAFE_INTEGER);

function createCoordinateFormat(maximumAbsoluteValue: number, description: string) {
  const format: FieldFormat<number> = {
    parse: (text) => {
      const value = Number(text);
      const isValid = COORDINATE_PATTERN.test(text) && Math.abs(value) <= maximumAbsoluteValue;
      return isValid ? succeed(value) : fail('INVALID_COORDINATE');
    },
    serialize: (value) => value.toFixed(COORDINATE_DECIMALS),
    expectedDescription: description,
    inspectWarning: (text) => {
      const decimals = COORDINATE_PATTERN.exec(text)?.[1] ?? '';
      return decimals.length === COORDINATE_DECIMALS ? undefined : 'COORDINATE_PRECISION_LOW';
    },
  };
  return format;
}

export const latitudeFormat = createCoordinateFormat(MAXIMUM_LATITUDE, es.formats.latitude);
export const longitudeFormat = createCoordinateFormat(MAXIMUM_LONGITUDE, es.formats.longitude);

export const booleanFormat: FieldFormat<boolean> = {
  parse: (text) => {
    if (text === BOOLEAN_TRUE) {
      return succeed(true);
    }
    return text === BOOLEAN_FALSE ? succeed(false) : fail('INVALID_BOOLEAN');
  },
  serialize: (value) => (value ? BOOLEAN_TRUE : BOOLEAN_FALSE),
  expectedDescription: es.formats.boolean,
};

export const urlFormat: FieldFormat<string> = {
  parse: (text) =>
    URL_PATTERN.test(text) && URL.canParse(text) ? succeed(text) : fail('INVALID_URL'),
  serialize: (value) => value,
  expectedDescription: es.formats.url,
};

export const phoneFormat: FieldFormat<string> = {
  parse: (text) => (PHONE_PATTERN.test(text) ? succeed(text) : fail('INVALID_PHONE')),
  serialize: (value) => value,
  expectedDescription: es.formats.phone,
};

function isKnownTimeZone(timeZone: string): boolean {
  try {
    new Intl.DateTimeFormat('en', { timeZone });
    return true;
  } catch {
    return false;
  }
}

export const timeZoneFormat: FieldFormat<string> = {
  // Offsets such as "+01:00" are valid for Intl but are not IANA zone names.
  parse: (text) =>
    text.includes('/') && isKnownTimeZone(text) ? succeed(text) : fail('INVALID_TIME_ZONE'),
  serialize: (value) => value,
  expectedDescription: es.formats.timeZone,
};

export const currencyFormat: FieldFormat<string> = {
  parse: (text) => (CURRENCY_PATTERN.test(text) ? succeed(text) : fail('INVALID_CURRENCY')),
  serialize: (value) => value,
  expectedDescription: es.formats.currency,
};

export const schemaVersionFormat: FieldFormat<string> = {
  parse: (text) => (text === SCHEMA_VERSION ? succeed(text) : fail('UNSUPPORTED_SCHEMA_VERSION')),
  serialize: (value) => value,
  expectedDescription: es.formats.schemaVersion(SCHEMA_VERSION),
};

/** Ids with a letter prefix and two digits (`L01`), optionally also accepting fixed special ids. */
export function createIdFormat(params: {
  readonly prefixes: readonly string[];
  readonly specialIds: readonly string[];
  readonly description: string;
}): FieldFormat<string> {
  const pattern = new RegExp(`^(?:${params.prefixes.join('|')})\\d{2}$`);
  return {
    parse: (text) =>
      pattern.test(text) || params.specialIds.includes(text)
        ? succeed(text)
        : fail('INVALID_ID_FORMAT'),
    serialize: (value) => value,
    expectedDescription: params.description,
  };
}

/** A `;`-separated list whose items all satisfy `itemFormat`. */
export function createListFormat<Item>(
  itemFormat: FieldFormat<Item>,
  description: string,
): FieldFormat<readonly Item[]> {
  return {
    parse: (text) => {
      const items: Item[] = [];
      for (const itemText of text.split(LIST_SEPARATOR)) {
        const item = itemFormat.parse(itemText);
        if (!item.ok) {
          return item;
        }
        items.push(item.value);
      }
      return succeed(items);
    },
    serialize: (items) => items.map((item) => itemFormat.serialize(item)).join(LIST_SEPARATOR),
    expectedDescription: description,
  };
}

/** Column names listed in `campos_sin_verificar`; whether they exist is checked per section. */
export const columnNameListFormat = createListFormat<string>(
  {
    parse: (text) => (COLUMN_NAME_PATTERN.test(text) ? succeed(text) : fail('INVALID_ID_FORMAT')),
    serialize: (value) => value,
    expectedDescription: es.formats.columnName,
  },
  es.formats.columnNameList,
);

function parseOpeningInterval(text: string): OpeningInterval | undefined {
  const [, startText = '', endText = ''] = OPENING_INTERVAL_PATTERN.exec(text) ?? [];
  const start = parseTimeOfDay(startText);
  const end = parseTimeOfDay(endText);
  if (!start.ok || !end.ok || start.value === end.value) {
    return undefined;
  }
  // An end earlier than the start means the interval closes after midnight.
  const endMinutes = end.value < start.value ? end.value + MINUTES_PER_DAY : end.value;
  return { startMinutes: start.value, endMinutes };
}

function parseDayOpeningHours(text: string): DayOpeningHours | undefined {
  if (text === OPENING_HOURS_CLOSED) {
    return { kind: 'closed' };
  }
  if (text === OPENING_HOURS_ALL_DAY) {
    return { kind: 'openAllDay' };
  }
  const intervals = text.split(',').map(parseOpeningInterval);
  const validIntervals = intervals.filter((interval) => interval !== undefined);
  return validIntervals.length === intervals.length
    ? { kind: 'intervals', intervals: validIntervals }
    : undefined;
}

function parseDatedOpeningHours(entryText: string): DatedOpeningHours | undefined {
  const [, dateText = '', hoursText = ''] = OPENING_HOURS_ENTRY_PATTERN.exec(entryText) ?? [];
  const date = parseIsoDate(dateText);
  const hours = parseDayOpeningHours(hoursText);
  return date.ok && hours !== undefined ? { date: date.value, hours } : undefined;
}

function serializeDayOpeningHours(hours: DayOpeningHours): string {
  switch (hours.kind) {
    case 'closed':
      return OPENING_HOURS_CLOSED;
    case 'openAllDay':
      return OPENING_HOURS_ALL_DAY;
    case 'intervals':
      return hours.intervals
        .map(
          (interval) =>
            `${formatTimeOfDay(interval.startMinutes)}-${formatTimeOfDay(interval.endMinutes)}`,
        )
        .join(',');
  }
}

/**
 * `horario_dias_viaje`: `"2026-12-12 10:00-14:00,16:00-19:00; 2026-12-13 cerrado"`.
 * Whether every trip date is covered is a business rule, checked later.
 */
export const openingHoursFormat: FieldFormat<OpeningHoursByDate> = {
  parse: (text) => {
    const entries = text.split(OPENING_HOURS_ENTRY_SEPARATOR).map(parseDatedOpeningHours);
    const validEntries = entries.filter((entry) => entry !== undefined);
    const dates = new Set(validEntries.map((entry) => entry.date));
    const isValid = validEntries.length === entries.length && dates.size === entries.length;
    return isValid ? succeed(validEntries) : fail('INVALID_OPENING_HOURS');
  },
  serialize: (entries) =>
    entries
      .map((entry) => `${entry.date} ${serializeDayOpeningHours(entry.hours)}`)
      .join(OPENING_HOURS_ENTRY_SEPARATOR),
  expectedDescription: es.formats.openingHours,
};
