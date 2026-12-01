import type { V3ValidationIssueCode, ValidationIssueCode } from '../../src/features/import';
import type { SectionName } from '../../src/schema';
import {
  duplicateRow,
  getRowText,
  getSectionText,
  removeRow,
  removeSection,
  replaceLine,
  replaceRowText,
  setCell,
  setCells,
} from './mutateFixture';

/**
 * One invalid prompt output per issue code, each derived from the valid
 * Lisbon fixture by a single edit. Typed as a record over every code, so a new
 * code cannot be added without its fixture.
 */
export interface InvalidFixture {
  readonly description: string;
  readonly build: (validText: string) => string;
  readonly expectedLocation: {
    readonly section?: SectionName;
    readonly rowNumber?: number;
    readonly column?: string;
  };
  /** Warnings that the edit inevitably brings along with the issue under test. */
  readonly accompanyingWarnings?: readonly ValidationIssueCode[];
}

const START_MARKER = '===INICIO_SALIDA v3===';
const END_MARKER = '===FIN_SALIDA===';

// Rows of the itinerary in the valid fixture, by what they are.
const SATURDAY_BREAKFAST_ROW = 3;
const SENHORA_DO_MONTE_ROW = 4;
const GRACA_ROW = 5;
const CASTELO_ROW = 6;
const TORRE_DE_BELEM_STOP_ROW = 21;
const LAST_ROW = 23;
const CASTELO_PLACE_ROW = 3;
const TORRE_DE_BELEM_PLACE_ROW = 14;
const RAIN_PLAN_PLACE_ROW = 15;
const LAST_TRANSPORT_ROW = 5;

export const INVALID_FIXTURES: Record<V3ValidationIssueCode, InvalidFixture> = {
  MISSING_START_MARKER: {
    description: 'the first marker line is missing',
    build: (text) => replaceLine(text, START_MARKER, ''),
    expectedLocation: {},
  },
  MISSING_END_MARKER: {
    description: 'the last marker line is missing',
    build: (text) => replaceLine(text, END_MARKER, ''),
    expectedLocation: {},
  },
  TEXT_OUTSIDE_MARKERS: {
    description: 'the AI added a sentence before the block',
    build: (text) => `Aquí tienes tu itinerario:\n${text}`,
    expectedLocation: {},
  },
  UNKNOWN_SECTION: {
    description: 'a section that is not part of v3',
    build: (text) =>
      replaceLine(text, END_MARKER, `===TABLA:clima===\n"dato"\n===FIN:clima===\n${END_MARKER}`),
    expectedLocation: {},
  },
  MISSING_SECTION: {
    description: 'the avisos section is missing',
    build: (text) => removeSection(text, 'avisos'),
    expectedLocation: { section: 'avisos' },
  },
  DUPLICATE_SECTION: {
    description: 'the avisos section appears twice',
    build: (text) =>
      replaceLine(text, END_MARKER, `${getSectionText(text, 'avisos')}\n${END_MARKER}`),
    expectedLocation: { section: 'avisos' },
  },
  SECTION_OUT_OF_ORDER: {
    description: 'transporte comes after info_practica',
    build: (text) => {
      const transport = getSectionText(text, 'transporte');
      const practicalInfo = getSectionText(text, 'info_practica');
      return text.replace(`${transport}\n${practicalInfo}`, `${practicalInfo}\n${transport}`);
    },
    expectedLocation: { section: 'transporte' },
  },
  UNCLOSED_SECTION: {
    description: 'the avisos section has no closing marker',
    build: (text) => replaceLine(text, '===FIN:avisos===', ''),
    expectedLocation: { section: 'avisos' },
  },
  RESUME_MARKER_MISMATCH: {
    description: 'the second part resumes with a section other than the next one',
    build: (text) =>
      replaceLine(
        text,
        '===FIN:guia===',
        '===FIN:guia===\n```\n===CONTINUA===\n```text\n===REANUDA:itinerario===',
      ),
    expectedLocation: { section: 'restaurantes' },
  },
  UNSUPPORTED_SCHEMA_VERSION: {
    description: 'the output was generated with prompt v2',
    build: (text) => replaceLine(text, START_MARKER, '===INICIO_SALIDA v2==='),
    expectedLocation: {},
  },

  CSV_MALFORMED_LINE: {
    description: 'a field without quotes',
    build: (text) => {
      const location = { section: 'lugares', rowNumber: CASTELO_PLACE_ROW } as const;
      const row = getRowText(text, location);
      return replaceRowText(text, location, row.replace('"Castelo de São Jorge"', 'Castelo de São Jorge'));
    },
    expectedLocation: { section: 'lugares', rowNumber: CASTELO_PLACE_ROW },
  },
  CSV_HEADER_MISMATCH: {
    description: 'a renamed column in the header',
    build: (text) => text.replace('"duracion_min","mejor_momento"', '"duracion","mejor_momento"'),
    expectedLocation: { section: 'lugares' },
  },
  CSV_FIELD_COUNT_MISMATCH: {
    description: 'a row with one field too many',
    build: (text) => {
      const location = { section: 'dias', rowNumber: 2 } as const;
      return replaceRowText(text, location, `${getRowText(text, location)},"extra"`);
    },
    expectedLocation: { section: 'dias', rowNumber: 2 },
  },
  SECTION_ROW_COUNT_INVALID: {
    description: 'meta has two rows',
    build: (text) => duplicateRow(text, { section: 'meta', rowNumber: 1 }),
    expectedLocation: { section: 'meta' },
  },

  REQUIRED_FIELD_EMPTY: {
    description: 'a place without a name',
    build: (text) => setCell(text, { section: 'lugares', rowNumber: 2, column: 'nombre', value: '' }),
    expectedLocation: { section: 'lugares', rowNumber: 2, column: 'nombre' },
  },
  PLACEHOLDER_VALUE: {
    description: 'VERIFICAR instead of an empty unverified field',
    build: (text) =>
      setCell(text, { section: 'lugares', rowNumber: 1, column: 'direccion', value: 'VERIFICAR' }),
    expectedLocation: { section: 'lugares', rowNumber: 1, column: 'direccion' },
  },
  ENUM_VALUE_NOT_ALLOWED: {
    description: 'a transfer mode that is not in the list',
    build: (text) =>
      setCell(text, {
        section: 'itinerario',
        rowNumber: SATURDAY_BREAKFAST_ROW,
        column: 'traslado_modo',
        value: 'andando',
      }),
    expectedLocation: {
      section: 'itinerario',
      rowNumber: SATURDAY_BREAKFAST_ROW,
      column: 'traslado_modo',
    },
  },
  INVALID_DATE: {
    description: 'an impossible date',
    build: (text) => setCell(text, { section: 'dias', rowNumber: 1, column: 'fecha', value: '2026-12-32' }),
    expectedLocation: { section: 'dias', rowNumber: 1, column: 'fecha' },
  },
  INVALID_TIME: {
    description: 'a time without a leading zero',
    build: (text) =>
      setCell(text, {
        section: 'itinerario',
        rowNumber: SENHORA_DO_MONTE_ROW,
        column: 'hora_inicio',
        value: '9:45',
      }),
    expectedLocation: {
      section: 'itinerario',
      rowNumber: SENHORA_DO_MONTE_ROW,
      column: 'hora_inicio',
    },
  },
  INVALID_DATE_TIME: {
    description: 'an ISO date-time with a T',
    build: (text) =>
      setCell(text, {
        section: 'viaje',
        rowNumber: 1,
        column: 'llegada_fecha_hora',
        value: '2026-12-11T23:55',
      }),
    expectedLocation: { section: 'viaje', rowNumber: 1, column: 'llegada_fecha_hora' },
  },
  INVALID_NUMBER: {
    description: 'a decimal comma',
    build: (text) =>
      setCell(text, { section: 'restaurantes', rowNumber: 1, column: 'precio_pp_min', value: '4,5' }),
    expectedLocation: { section: 'restaurantes', rowNumber: 1, column: 'precio_pp_min' },
  },
  INVALID_COORDINATE: {
    description: 'a latitude with a decimal comma',
    build: (text) =>
      setCell(text, { section: 'lugares', rowNumber: 1, column: 'lat', value: '38,719209' }),
    expectedLocation: { section: 'lugares', rowNumber: 1, column: 'lat' },
  },
  INVALID_BOOLEAN: {
    description: '"sí" with an accent',
    build: (text) => setCell(text, { section: 'lugares', rowNumber: 1, column: 'cubierto', value: 'sí' }),
    expectedLocation: { section: 'lugares', rowNumber: 1, column: 'cubierto' },
  },
  INVALID_OPENING_HOURS: {
    description: 'opening hours written as prose',
    build: (text) =>
      setCell(text, {
        section: 'lugares',
        rowNumber: CASTELO_PLACE_ROW,
        column: 'horario_dias_viaje',
        value: 'todos los días de 09:00 a 18:00',
      }),
    expectedLocation: { section: 'lugares', rowNumber: CASTELO_PLACE_ROW, column: 'horario_dias_viaje' },
  },
  INVALID_ID_FORMAT: {
    description: 'a place id with one digit',
    build: (text) => setCell(text, { section: 'lugares', rowNumber: 1, column: 'id', value: 'L1' }),
    expectedLocation: { section: 'lugares', rowNumber: 1, column: 'id' },
  },
  INVALID_URL: {
    description: 'a source without https://',
    build: (text) =>
      setCell(text, { section: 'lugares', rowNumber: 1, column: 'fuente', value: 'www.visitlisboa.com' }),
    expectedLocation: { section: 'lugares', rowNumber: 1, column: 'fuente' },
  },
  INVALID_PHONE: {
    description: 'a phone number with spaces',
    build: (text) =>
      setCell(text, {
        section: 'restaurantes',
        rowNumber: 1,
        column: 'telefono',
        value: '+351 210 000 101',
      }),
    expectedLocation: { section: 'restaurantes', rowNumber: 1, column: 'telefono' },
  },
  INVALID_TIME_ZONE: {
    description: 'a time zone that is not IANA',
    build: (text) =>
      setCell(text, { section: 'viaje', rowNumber: 1, column: 'zona_horaria', value: 'Lisboa/Portugal' }),
    expectedLocation: { section: 'viaje', rowNumber: 1, column: 'zona_horaria' },
  },
  INVALID_CURRENCY: {
    description: 'a currency symbol instead of its ISO code',
    build: (text) => setCell(text, { section: 'viaje', rowNumber: 1, column: 'moneda', value: '€' }),
    expectedLocation: { section: 'viaje', rowNumber: 1, column: 'moneda' },
  },
  UNKNOWN_UNVERIFIED_COLUMN: {
    description: 'campos_sin_verificar names a column that does not exist',
    build: (text) =>
      setCell(text, {
        section: 'lugares',
        rowNumber: 1,
        column: 'campos_sin_verificar',
        value: 'horario',
      }),
    expectedLocation: { section: 'lugares', rowNumber: 1, column: 'campos_sin_verificar' },
    accompanyingWarnings: ['UNVERIFIED_FIELDS_PRESENT'],
  },
  COORDINATE_PRECISION_LOW: {
    description: 'a latitude with four decimals (and a matching map link)',
    build: (text) =>
      setCells(text, [
        { section: 'lugares', rowNumber: 1, column: 'lat', value: '38.7192' },
        {
          section: 'lugares',
          rowNumber: 1,
          column: 'google_maps_url',
          value: 'https://www.google.com/maps/search/?api=1&query=38.7192,-9.132777',
        },
      ]),
    expectedLocation: { section: 'lugares', rowNumber: 1, column: 'lat' },
  },
  UNVERIFIED_FIELDS_PRESENT: {
    description: 'a phone left empty and declared unverified',
    build: (text) =>
      setCells(text, [
        { section: 'restaurantes', rowNumber: 1, column: 'telefono', value: '' },
        { section: 'restaurantes', rowNumber: 1, column: 'campos_sin_verificar', value: 'telefono' },
      ]),
    expectedLocation: { section: 'restaurantes', rowNumber: 1, column: 'campos_sin_verificar' },
  },

  DUPLICATE_ID: {
    description: 'the last transport option is repeated',
    build: (text) => duplicateRow(text, { section: 'transporte', rowNumber: LAST_TRANSPORT_ROW }),
    expectedLocation: { section: 'transporte', rowNumber: LAST_TRANSPORT_ROW + 1, column: 'id' },
  },
  ID_SEQUENCE_GAP: {
    description: 'transport ids skip T05',
    build: (text) =>
      setCell(text, { section: 'transporte', rowNumber: LAST_TRANSPORT_ROW, column: 'id', value: 'T06' }),
    expectedLocation: { section: 'transporte', column: 'id' },
  },
  REFERENCE_NOT_FOUND: {
    description: 'a notice about a place that does not exist',
    build: (text) => setCell(text, { section: 'avisos', rowNumber: 1, column: 'ref_id', value: 'L21' }),
    expectedLocation: { section: 'avisos', rowNumber: 1, column: 'ref_id' },
  },
  REFERENCE_TYPE_MISMATCH: {
    description: 'an activity pointing at a restaurant',
    build: (text) =>
      setCell(text, {
        section: 'itinerario',
        rowNumber: SENHORA_DO_MONTE_ROW,
        column: 'ref_id',
        value: 'R01',
      }),
    expectedLocation: { section: 'itinerario', rowNumber: SENHORA_DO_MONTE_ROW, column: 'ref_id' },
  },
  PLAN_B_NOT_COVERED: {
    description: 'a plan B that is outdoors',
    build: (text) =>
      setCell(text, {
        section: 'itinerario',
        rowNumber: SENHORA_DO_MONTE_ROW,
        column: 'plan_b_ref_id',
        value: 'L02',
      }),
    expectedLocation: {
      section: 'itinerario',
      rowNumber: SENHORA_DO_MONTE_ROW,
      column: 'plan_b_ref_id',
    },
  },

  TRIP_DATES_INCONSISTENT: {
    description: 'meta names another destination',
    build: (text) => setCell(text, { section: 'meta', rowNumber: 1, column: 'destino', value: 'Lisbon' }),
    expectedLocation: { section: 'meta', rowNumber: 1 },
  },
  DAYS_TABLE_DATES_MISMATCH: {
    description: 'the last day is missing from dias',
    build: (text) => removeRow(text, { section: 'dias', rowNumber: 3 }),
    expectedLocation: { section: 'dias' },
  },
  WEEKDAY_MISMATCH: {
    description: 'Saturday labelled as Sunday',
    build: (text) =>
      setCell(text, { section: 'dias', rowNumber: 2, column: 'dia_semana', value: 'domingo' }),
    expectedLocation: { section: 'dias', rowNumber: 2, column: 'dia_semana' },
  },
  ITINERARY_DATE_OUTSIDE_TRIP: {
    description: 'the arrival dated the day before the trip',
    build: (text) =>
      setCell(text, { section: 'itinerario', rowNumber: 1, column: 'fecha', value: '2026-12-10' }),
    expectedLocation: { section: 'itinerario', rowNumber: 1, column: 'fecha' },
  },
  DAY_NUMBER_DATE_MISMATCH: {
    description: 'a day-2 stop dated on day 3',
    build: (text) =>
      setCell(text, {
        section: 'itinerario',
        rowNumber: SATURDAY_BREAKFAST_ROW,
        column: 'fecha',
        value: '2026-12-13',
      }),
    expectedLocation: { section: 'itinerario', rowNumber: SATURDAY_BREAKFAST_ROW, column: 'dia' },
  },
  STOP_ORDER_SEQUENCE_INVALID: {
    description: 'orden jumps from 1 to 5',
    build: (text) =>
      setCell(text, {
        section: 'itinerario',
        rowNumber: SENHORA_DO_MONTE_ROW,
        column: 'orden',
        value: '5',
      }),
    expectedLocation: { section: 'itinerario', rowNumber: SENHORA_DO_MONTE_ROW, column: 'orden' },
  },
  END_TIME_MISMATCH: {
    description: 'hora_fin does not add up',
    build: (text) =>
      setCell(text, {
        section: 'itinerario',
        rowNumber: SENHORA_DO_MONTE_ROW,
        column: 'hora_fin',
        value: '10:10',
      }),
    expectedLocation: { section: 'itinerario', rowNumber: SENHORA_DO_MONTE_ROW, column: 'hora_fin' },
  },
  TIME_CHAINING_VIOLATION: {
    description: 'a stop starts before the previous one plus its walk',
    build: (text) =>
      setCells(text, [
        { section: 'itinerario', rowNumber: GRACA_ROW, column: 'hora_inicio', value: '10:10' },
        { section: 'itinerario', rowNumber: GRACA_ROW, column: 'hora_fin', value: '10:30' },
      ]),
    expectedLocation: { section: 'itinerario', rowNumber: GRACA_ROW, column: 'hora_inicio' },
  },
  OPENING_HOURS_DATES_MISMATCH: {
    description: 'opening hours missing the last trip date',
    build: (text) =>
      setCell(text, {
        section: 'lugares',
        rowNumber: RAIN_PLAN_PLACE_ROW,
        column: 'horario_dias_viaje',
        value: '2026-12-11 10:00-18:00; 2026-12-12 10:00-18:00',
      }),
    expectedLocation: {
      section: 'lugares',
      rowNumber: RAIN_PLAN_PLACE_ROW,
      column: 'horario_dias_viaje',
    },
  },
  CLOSED_ON_DATE: {
    description: 'the castle closed on the day of the visit',
    build: (text) =>
      setCell(text, {
        section: 'lugares',
        rowNumber: CASTELO_PLACE_ROW,
        column: 'horario_dias_viaje',
        value: '2026-12-11 09:00-18:00; 2026-12-12 cerrado; 2026-12-13 09:00-18:00',
      }),
    expectedLocation: { section: 'itinerario', rowNumber: CASTELO_ROW, column: 'ref_id' },
  },
  OUTSIDE_OPENING_HOURS: {
    description: 'the tower closes before the visit ends',
    build: (text) =>
      setCell(text, {
        section: 'lugares',
        rowNumber: TORRE_DE_BELEM_PLACE_ROW,
        column: 'horario_dias_viaje',
        value: '2026-12-11 09:30-17:00; 2026-12-12 09:30-17:00; 2026-12-13 09:30-17:00',
      }),
    expectedLocation: { section: 'itinerario', rowNumber: TORRE_DE_BELEM_STOP_ROW, column: 'ref_id' },
  },
  AIRPORT_BUFFER_RULE_MISMATCH: {
    description: '60 minutes of airport buffer with carry-on luggage',
    build: (text) =>
      setCell(text, {
        section: 'viaje',
        rowNumber: 1,
        column: 'antelacion_aeropuerto_min',
        value: '60',
      }),
    expectedLocation: { section: 'viaje', rowNumber: 1, column: 'antelacion_aeropuerto_min' },
  },
  DEPARTURE_STOP_MISSING: {
    description: 'the last stop is the accommodation instead of the airport',
    build: (text) =>
      setCells(text, [
        { section: 'itinerario', rowNumber: LAST_ROW, column: 'tipo', value: 'alojamiento' },
        { section: 'itinerario', rowNumber: LAST_ROW, column: 'ref_id', value: 'ALOJAMIENTO' },
      ]),
    expectedLocation: { section: 'itinerario' },
  },
  AIRPORT_ARRIVAL_TOO_LATE: {
    description: 'reaching the airport 75 minutes before the flight',
    build: (text) =>
      setCells(text, [
        { section: 'itinerario', rowNumber: LAST_ROW, column: 'hora_inicio', value: '20:30' },
        { section: 'itinerario', rowNumber: LAST_ROW, column: 'duracion_min', value: '75' },
      ]),
    expectedLocation: { section: 'itinerario', rowNumber: LAST_ROW, column: 'hora_inicio' },
  },
  LAST_STOP_TRANSFER_NOT_NONE: {
    description: 'a transfer after the last stop of the trip',
    build: (text) =>
      setCell(text, {
        section: 'itinerario',
        rowNumber: LAST_ROW,
        column: 'traslado_modo',
        value: 'a pie',
      }),
    expectedLocation: { section: 'itinerario', rowNumber: LAST_ROW, column: 'traslado_modo' },
  },
  MEAL_OPTIONS_COUNT_INVALID: {
    description: 'a breakfast with two options',
    build: (text) =>
      setCell(text, {
        section: 'itinerario',
        rowNumber: SATURDAY_BREAKFAST_ROW,
        column: 'opciones_ids',
        value: 'R01;R02',
      }),
    expectedLocation: {
      section: 'itinerario',
      rowNumber: SATURDAY_BREAKFAST_ROW,
      column: 'opciones_ids',
    },
  },
  GUIDE_SECTIONS_INCOMPLETE: {
    description: 'a visited place with four guide sections',
    build: (text) => removeRow(text, { section: 'guia', rowNumber: 5 }),
    expectedLocation: { section: 'guia', column: 'lugar_id' },
  },
  GUIDE_TITLE_MISMATCH: {
    description: 'the first guide section with the fourth title',
    build: (text) =>
      setCell(text, { section: 'guia', rowNumber: 1, column: 'titulo', value: 'Curiosidad' }),
    expectedLocation: { section: 'guia', rowNumber: 1, column: 'titulo' },
  },
  GOOGLE_MAPS_URL_MISMATCH: {
    description: 'a map link pointing somewhere else',
    build: (text) =>
      setCell(text, {
        section: 'restaurantes',
        rowNumber: 1,
        column: 'google_maps_url',
        value: 'https://www.google.com/maps/search/?api=1&query=38.715700,-9.136700',
      }),
    expectedLocation: { section: 'restaurantes', rowNumber: 1, column: 'google_maps_url' },
  },
  MEAL_PRICE_RANGE_MIX: {
    description: 'two upscale breakfast options',
    build: (text) =>
      setCells(text, [
        { section: 'restaurantes', rowNumber: 1, column: 'gama', value: 'alta' },
        { section: 'restaurantes', rowNumber: 2, column: 'gama', value: 'alta' },
      ]),
    expectedLocation: {
      section: 'itinerario',
      rowNumber: SATURDAY_BREAKFAST_ROW,
      column: 'opciones_ids',
    },
  },
  GUIDE_TEXT_LENGTH_OUT_OF_RANGE: {
    description: 'a guide text far too short',
    build: (text) =>
      setCell(text, { section: 'guia', rowNumber: 1, column: 'texto', value: 'Un mirador muy alto.' }),
    expectedLocation: { section: 'guia', rowNumber: 1, column: 'texto' },
  },
  PLAN_B_MISSING: {
    description: 'an outdoor stop without plan B',
    build: (text) =>
      setCell(text, {
        section: 'itinerario',
        rowNumber: SENHORA_DO_MONTE_ROW,
        column: 'plan_b_ref_id',
        value: '',
      }),
    expectedLocation: {
      section: 'itinerario',
      rowNumber: SENHORA_DO_MONTE_ROW,
      column: 'plan_b_ref_id',
    },
  },
};
