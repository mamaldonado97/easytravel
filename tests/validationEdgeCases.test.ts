import { describe, expect, it } from 'vitest';
import { buildPlanCorrectionMessage, validatePlanValue } from '../src/features/import';
import { loadV4Plan, loadV4Request, type JsonObject } from './fixtures/v4Fixture';

type Path = readonly (string | number)[];

/** The valid Lisbon plan with some values replaced (`undefined` removes the key). */
function changePlan(changes: readonly (readonly [Path, unknown])[]): JsonObject {
  const plan = loadV4Plan();
  for (const [path, value] of changes) {
    let parent = plan as Record<string | number, unknown>;
    for (const segment of path.slice(0, -1)) {
      parent = parent[segment] as Record<string | number, unknown>;
    }
    const key = path.at(-1) ?? '';
    if (value === undefined) {
      Reflect.deleteProperty(parent, key);
    } else {
      parent[key] = value;
    }
  }
  return plan;
}

function validate(plan: JsonObject) {
  return validatePlanValue({ request: loadV4Request(), plan });
}

function getIssueCodes(plan: JsonObject) {
  return validate(plan).issues.map((issue) => issue.code);
}

const ARRIVAL_DAY_STOPS: Path = ['dias', 0, 'paradas'];
const SATURDAY_STOPS: Path = ['dias', 1, 'paradas'];

describe('opening hours edge cases', () => {
  // Turns the 00:35 arrival at the accommodation into a visit to Wonderland, after midnight.
  const lateVisit = (wonderlandHours?: Record<string, string>) =>
    changePlan([
      [[...ARRIVAL_DAY_STOPS, 1, 'tipo'], 'actividad'],
      [[...ARRIVAL_DAY_STOPS, 1, 'ref_id'], 'L09'],
      [[...ARRIVAL_DAY_STOPS, 1, 'plan_b_ref_id'], 'L20'],
      ...(wonderlandHours === undefined
        ? []
        : [[['lugares', 8, 'horario_dias_viaje'], wonderlandHours] as const]),
    ]);

  it('checks a visit after midnight against the next day', () => {
    const [issue] = validate(lateVisit()).issues;
    expect(issue).toMatchObject({
      code: 'OUTSIDE_OPENING_HOURS',
      path: [...ARRIVAL_DAY_STOPS, 1, 'ref_id'],
    });
  });

  it('accepts a visit after midnight when the next day opens at midnight', () => {
    const openAtMidnight = lateVisit({
      '2026-12-11': '12:00-22:00',
      '2026-12-12': '00:00-23:00',
      '2026-12-13': '10:00-22:00',
    });
    expect(getIssueCodes(openAtMidnight)).toEqual([]);
  });

  it('skips the check when the hours are declared unverified', () => {
    const unverified = changePlan([
      [['lugares', 2, 'horario_dias_viaje'], null],
      [['lugares', 2, 'campos_sin_verificar'], ['horario_dias_viaje']],
    ]);
    expect(getIssueCodes(unverified)).toEqual(['UNVERIFIED_FIELDS_PRESENT']);
  });
});

describe('calendar edge cases', () => {
  it('reports a repeated day', () => {
    const plan = loadV4Plan();
    const days = plan.dias as JsonObject[];
    days.push({ ...days[0], paradas: [] });
    expect(validate(plan).issues).toEqual([
      expect.objectContaining({ code: 'DAYS_TABLE_DATES_MISMATCH', path: ['dias', 3, 'fecha'] }),
    ]);
  });

  it('reports a missing day', () => {
    const plan = loadV4Plan();
    const days = plan.dias as JsonObject[];
    // The Saturday is emptied of its date rather than removed, to keep its stops' references.
    days.splice(1, 1, { ...days[1], fecha: '2026-12-14' });
    expect(getIssueCodes(plan)).toContain('DAYS_TABLE_DATES_MISMATCH');
  });

  it('uses the days in date order whatever order they are written in', () => {
    const plan = loadV4Plan();
    (plan.dias as JsonObject[]).reverse();
    const report = validate(plan);
    expect(report.issues).toEqual([]);
    expect(report.trip?.itinerary[0]?.title).toBe('Llegada al aeropuerto de Lisboa');
  });
});

describe('reference edge cases', () => {
  it('requires the main meal option to be one of the options', () => {
    const notAnOption = changePlan([[[...SATURDAY_STOPS, 0, 'ref_id'], 'R04']]);
    expect(validate(notAnOption).issues).toEqual([
      expect.objectContaining({
        code: 'REFERENCE_TYPE_MISMATCH',
        path: [...SATURDAY_STOPS, 0, 'ref_id'],
        receivedValue: 'R04',
      }),
    ]);
  });

  it('rejects meal options on a stop that is not a meal', () => {
    const options = changePlan([
      [
        [...SATURDAY_STOPS, 1, 'opciones_ids'],
        ['R01', 'R02', 'R03'],
      ],
    ]);
    expect(validate(options).issues).toEqual([
      expect.objectContaining({
        code: 'REFERENCE_TYPE_MISMATCH',
        path: [...SATURDAY_STOPS, 1, 'opciones_ids'],
      }),
    ]);
  });

  it('resolves transport ids and trip anchors in notices', () => {
    const withReference = (id: string) => changePlan([[['avisos', 0, 'ref_id'], id]]);
    expect(getIssueCodes(withReference('T01'))).toEqual([]);
    expect(getIssueCodes(withReference('T09'))).toEqual(['REFERENCE_NOT_FOUND']);
    expect(getIssueCodes(withReference('AEROPUERTO_SALIDA'))).toEqual([]);
  });
});

describe('type edge cases', () => {
  it('rejects an unverifiable field left empty without declaring it', () => {
    const empty = changePlan([[['lugares', 0, 'descripcion'], undefined]]);
    expect(validate(empty).issues).toEqual([
      expect.objectContaining({
        code: 'REQUIRED_FIELD_EMPTY',
        path: ['lugares', 0, 'descripcion'],
      }),
    ]);
  });

  it('does not judge the price mix when a range is unverified', () => {
    const unknownRange = changePlan([
      [['restaurantes', 0, 'gama'], null],
      [['restaurantes', 0, 'campos_sin_verificar'], ['gama']],
      [['restaurantes', 1, 'gama'], 'alta'],
      [['restaurantes', 2, 'gama'], 'alta'],
    ]);
    expect(getIssueCodes(unknownRange)).toEqual(['UNVERIFIED_FIELDS_PRESENT']);
  });
});

describe('issue ordering and messages', () => {
  it('puts errors first, then follows the parts of the trip and the JSON order', () => {
    const broken = changePlan([
      [['lugares', 1, 'lng'], 'x'],
      [['lugares', 1, 'id'], 'x'],
      [['lugares', 0, 'lat'], 38.72],
      [['viaje', 'moneda'], 'x'],
    ]);
    expect(validate(broken).issues.map((issue) => issue.path)).toEqual([
      ['viaje', 'moneda'],
      ['lugares', 1, 'id'],
      ['lugares', 1, 'lng'],
      ['lugares', 0, 'lat'],
    ]);
  });

  it('describes issues without a received value', () => {
    const message = buildPlanCorrectionMessage(
      validate(changePlan([[['dias'], undefined]])).issues,
    );
    expect(message).toContain('1. [dias] Falta la sección «dias».');
  });
});
