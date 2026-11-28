import Papa from 'papaparse';
import { describe, expect, it } from 'vitest';
import {
  getSectionDefinition,
  SECTION_DEFINITIONS,
  SECTION_NAMES,
  type SectionName,
} from '../src/schema';
import { getSectionText } from './fixtures/mutateFixture';
import { loadFixture, VALID_LISBON_FIXTURE } from './fixtures/loadFixture';

const validText = loadFixture(VALID_LISBON_FIXTURE);

function readRawRows(sectionName: SectionName): Record<string, string>[] {
  const [, headerLine = '', ...rowLines] = getSectionText(validText, sectionName).split('\n');
  const parse = (line: string) => Papa.parse<string[]>(line).data[0] ?? [];
  const header = parse(headerLine);
  return rowLines.slice(0, -1).map((line) => {
    const entries = parse(line).map((cell, index): [string, string] => [header[index] ?? '', cell]);
    return Object.fromEntries(entries);
  });
}

describe('schema registry', () => {
  it('registers every section under its own name, in prompt order', () => {
    expect(Object.keys(SECTION_DEFINITIONS)).toEqual(SECTION_NAMES);
    for (const sectionName of SECTION_NAMES) {
      expect(getSectionDefinition(sectionName).sectionName).toBe(sectionName);
    }
  });

  it('declares the header of the prompt for itinerario', () => {
    expect(getSectionDefinition('itinerario').columnNames).toEqual([
      'dia',
      'fecha',
      'orden',
      'hora_inicio',
      'hora_fin',
      'duracion_min',
      'tipo',
      'ref_id',
      'titulo',
      'opciones_ids',
      'plan_b_ref_id',
      'traslado_modo',
      'traslado_min',
      'traslado_distancia_m',
      'traslado_coste_pp',
      'traslado_detalle',
      'notas',
    ]);
  });
});

describe.each(SECTION_NAMES)('%s round trip', (sectionName) => {
  it('writes back exactly the rows it reads (toDomain → fromDomain)', () => {
    const definition = getSectionDefinition(sectionName);
    for (const rawRow of readRawRows(sectionName)) {
      const parsed = definition.rawRowSchema.safeParse(rawRow);
      expect(parsed.success).toBe(true);
      if (parsed.success) {
        expect(definition.fromDomain(definition.toDomain(parsed.data))).toEqual(rawRow);
      }
    }
  });
});
