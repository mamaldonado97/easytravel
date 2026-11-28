import { describe, expect, it } from 'vitest';
import { buildAiCorrectionMessage, validateImportText } from '../src/features/import';
import { loadFixture, VALID_LISBON_FIXTURE } from './fixtures/loadFixture';
import {
  duplicateRow,
  getRowText,
  removeSection,
  replaceRowText,
  setCell,
  setCells,
} from './fixtures/mutateFixture';

const validText = loadFixture(VALID_LISBON_FIXTURE);

function getIssueCodes(text: string) {
  return validateImportText(text).issues.map((issue) => issue.code);
}

describe('opening hours edge cases', () => {
  // Turns the 00:35 arrival at the accommodation into a visit to Wonderland, after midnight.
  const lateVisit = setCells(validText, [
    { section: 'itinerario', rowNumber: 2, column: 'tipo', value: 'actividad' },
    { section: 'itinerario', rowNumber: 2, column: 'ref_id', value: 'L09' },
    { section: 'itinerario', rowNumber: 2, column: 'plan_b_ref_id', value: 'L20' },
  ]);

  it('checks a visit after midnight against the next day', () => {
    const [issue] = validateImportText(lateVisit).issues;
    expect(issue).toMatchObject({
      code: 'OUTSIDE_OPENING_HOURS',
      section: 'itinerario',
      rowNumber: 2,
    });
  });

  it('accepts a visit after midnight when the next day opens at midnight', () => {
    const openAtMidnight = setCell(lateVisit, {
      section: 'lugares',
      rowNumber: 9,
      column: 'horario_dias_viaje',
      value: '2026-12-11 12:00-22:00; 2026-12-12 00:00-23:00; 2026-12-13 10:00-22:00',
    });
    expect(getIssueCodes(openAtMidnight)).toEqual([]);
  });

  it('skips the check when the hours are declared unverified', () => {
    const unverified = setCells(validText, [
      { section: 'lugares', rowNumber: 3, column: 'horario_dias_viaje', value: '' },
      {
        section: 'lugares',
        rowNumber: 3,
        column: 'campos_sin_verificar',
        value: 'horario_dias_viaje',
      },
    ]);
    expect(getIssueCodes(unverified)).toEqual(['UNVERIFIED_FIELDS_PRESENT']);
  });
});

describe('calendar edge cases', () => {
  it('reports an end date before the start date', () => {
    const inverted = setCell(validText, {
      section: 'viaje',
      rowNumber: 1,
      column: 'fecha_fin',
      value: '2026-12-10',
    });
    expect(getIssueCodes(inverted)).toContain('TRIP_DATES_INCONSISTENT');
  });

  it('reports a repeated day', () => {
    const repeated = duplicateRow(validText, { section: 'dias', rowNumber: 1 });
    expect(validateImportText(repeated).issues).toEqual([
      expect.objectContaining({ code: 'DAYS_TABLE_DATES_MISMATCH', rowNumber: 2 }),
    ]);
  });

  it('reports days going backwards', () => {
    const backwards = setCells(validText, [
      { section: 'itinerario', rowNumber: 23, column: 'dia', value: '2' },
      { section: 'itinerario', rowNumber: 23, column: 'fecha', value: '2026-12-12' },
    ]);
    expect(validateImportText(backwards).issues).toContainEqual(
      expect.objectContaining({
        code: 'STOP_ORDER_SEQUENCE_INVALID',
        column: 'dia',
        rowNumber: 23,
      }),
    );
  });
});

describe('reference edge cases', () => {
  it('requires the main meal option to be one of the options', () => {
    const notAnOption = setCell(validText, {
      section: 'itinerario',
      rowNumber: 3,
      column: 'ref_id',
      value: 'R04',
    });
    expect(validateImportText(notAnOption).issues).toEqual([
      expect.objectContaining({
        code: 'REFERENCE_TYPE_MISMATCH',
        column: 'ref_id',
        receivedValue: 'R04',
      }),
    ]);
  });

  it('rejects meal options on a stop that is not a meal', () => {
    const options = setCell(validText, {
      section: 'itinerario',
      rowNumber: 4,
      column: 'opciones_ids',
      value: 'R01;R02;R03',
    });
    expect(validateImportText(options).issues).toEqual([
      expect.objectContaining({ code: 'REFERENCE_TYPE_MISMATCH', column: 'opciones_ids' }),
    ]);
  });

  it('resolves transport ids in notices', () => {
    const withTransport = (id: string) =>
      setCell(validText, { section: 'avisos', rowNumber: 1, column: 'ref_id', value: id });
    expect(getIssueCodes(withTransport('T01'))).toEqual([]);
    expect(getIssueCodes(withTransport('T09'))).toEqual(['REFERENCE_NOT_FOUND']);
    expect(getIssueCodes(withTransport('AEROPUERTO_SALIDA'))).toEqual([]);
  });
});

describe('type edge cases', () => {
  it('rejects an unverifiable column left empty without declaring it', () => {
    const empty = setCell(validText, {
      section: 'lugares',
      rowNumber: 1,
      column: 'descripcion',
      value: '',
    });
    expect(validateImportText(empty).issues).toEqual([
      expect.objectContaining({ code: 'REQUIRED_FIELD_EMPTY', column: 'descripcion' }),
    ]);
  });

  it('does not judge the price mix when a range is unverified', () => {
    const unknownRange = setCells(validText, [
      { section: 'restaurantes', rowNumber: 1, column: 'gama', value: '' },
      { section: 'restaurantes', rowNumber: 1, column: 'campos_sin_verificar', value: 'gama' },
      { section: 'restaurantes', rowNumber: 2, column: 'gama', value: 'alta' },
      { section: 'restaurantes', rowNumber: 3, column: 'gama', value: 'alta' },
    ]);
    expect(getIssueCodes(unknownRange)).toEqual(['UNVERIFIED_FIELDS_PRESENT']);
  });

  it('reports a malformed header line without a row number', () => {
    const location = { section: 'avisos', rowNumber: 0 } as const;
    const header = getRowText(validText, location);
    const [issue] = validateImportText(
      replaceRowText(validText, location, header.replaceAll('"', '')),
    ).issues;
    expect(issue).toMatchObject({ code: 'CSV_MALFORMED_LINE', section: 'avisos' });
    expect(issue?.rowNumber).toBeUndefined();
  });
});

describe('issue ordering and messages', () => {
  it('puts errors first, then follows section, row and column order', () => {
    const broken = setCells(validText, [
      { section: 'lugares', rowNumber: 2, column: 'lng', value: 'x' },
      { section: 'lugares', rowNumber: 2, column: 'id', value: 'x' },
      { section: 'lugares', rowNumber: 1, column: 'lat', value: '38.7192' },
      { section: 'viaje', rowNumber: 1, column: 'moneda', value: 'x' },
    ]);
    const issues = validateImportText(broken).issues;
    expect(issues.map((issue) => [issue.section, issue.rowNumber, issue.column])).toEqual([
      ['viaje', 1, 'moneda'],
      ['lugares', 2, 'id'],
      ['lugares', 2, 'lng'],
      ['lugares', 1, 'lat'],
    ]);
  });

  it('describes issues without a received value', () => {
    const message = buildAiCorrectionMessage(
      validateImportText(removeSection(validText, 'avisos')).issues,
    );
    expect(message).toContain('1. [sección avisos] Falta la sección «avisos».');
  });
});
