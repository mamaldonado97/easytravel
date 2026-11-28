import Papa from 'papaparse';
import { describe, expect, it } from 'vitest';
import { validateSectionTables, type SectionTable } from '../src/features/import';
import { SECTION_NAMES } from '../src/schema';
import { loadFixture, VALID_LISBON_FIXTURE } from './fixtures/loadFixture';
import { getSectionText } from './fixtures/mutateFixture';

const validText = loadFixture(VALID_LISBON_FIXTURE);

/** The ten tabs as a Sheets `values.batchGet` would return them. */
function readTables(): SectionTable[] {
  return SECTION_NAMES.map((sectionName) => {
    const lines = getSectionText(validText, sectionName).split('\n').slice(1, -1);
    const [header = [], ...rows] = lines.map((line) => Papa.parse<string[]>(line).data[0] ?? []);
    return { sectionName, header, rows };
  });
}

describe('validateSectionTables (reading a Google Sheet)', () => {
  it('validates the ten tabs exactly as an import', () => {
    const report = validateSectionTables(readTables());
    expect(report.issues).toEqual([]);
    expect(report.trip?.itinerary).toHaveLength(23);
  });

  it('reports a missing tab', () => {
    const report = validateSectionTables(
      readTables().filter((table) => table.sectionName !== 'avisos'),
    );
    expect(report.issues.map((issue) => issue.code)).toEqual(['MISSING_SECTION']);
    expect(report.trip).toBeUndefined();
  });

  it('catches a cell broken by hand in the Sheet', () => {
    const tables = readTables().map((table) =>
      table.sectionName === 'itinerario'
        ? {
            ...table,
            rows: table.rows.map((row, index) => (index === 3 ? row.with(4, '10:30') : row)),
          }
        : table,
    );
    const [issue] = validateSectionTables(tables).issues;
    expect(issue).toMatchObject({
      code: 'END_TIME_MISMATCH',
      section: 'itinerario',
      rowNumber: 4,
      column: 'hora_fin',
      receivedValue: '10:30',
      expectedDescription: '10:05',
    });
  });

  it('reports rows of the wrong width', () => {
    const tables = readTables().map((table) =>
      table.sectionName === 'avisos' ? { ...table, rows: [['consejo', 'Sin ref']] } : table,
    );
    expect(validateSectionTables(tables).issues.map((issue) => issue.code)).toEqual([
      'CSV_FIELD_COUNT_MISMATCH',
    ]);
  });
});
