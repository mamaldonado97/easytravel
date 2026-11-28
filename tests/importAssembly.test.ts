import { describe, expect, it } from 'vitest';
import {
  applyCorrectionToDraft,
  buildAiCorrectionMessage,
  validateImportText,
} from '../src/features/import';
import { loadFixture, VALID_LISBON_FIXTURE } from './fixtures/loadFixture';
import { getSectionText, replaceLine, setCell } from './fixtures/mutateFixture';

const validText = loadFixture(VALID_LISBON_FIXTURE);
const CLOSING_REQUEST =
  'Corrige solo estos errores y devuelve únicamente las secciones afectadas, completas y con sus marcadores ===TABLA:x=== / ===FIN:x===.';

/** Splits the valid output as an AI would when it runs out of space after a section. */
function splitAfter(text: string, sectionName: string, nextSectionName: string): string {
  return replaceLine(
    text,
    `===FIN:${sectionName}===`,
    `===FIN:${sectionName}===\n\`\`\`\n===CONTINUA===\n\nvale, continúa\n\n\`\`\`text\n===REANUDA:${nextSectionName}===`,
  );
}

describe('assembling several responses', () => {
  it('accepts an output split with CONTINUA / REANUDA, ignoring fences', () => {
    const parts = replaceLine(
      validText,
      '===FIN:guia===',
      '===FIN:guia===\n```\n===CONTINUA===\n```text\n===REANUDA:restaurantes===',
    );
    const report = validateImportText(parts);
    expect(report.issues).toEqual([]);
    expect(report.canCreateSheet).toBe(true);
  });

  it('accepts three parts and Windows line endings', () => {
    const twoCuts = replaceLine(
      replaceLine(
        validText,
        '===FIN:dias===',
        '===FIN:dias===\n```\n===CONTINUA===\n```text\n===REANUDA:lugares===',
      ),
      '===FIN:itinerario===',
      '===FIN:itinerario===\n```\n===CONTINUA===\n```text\n===REANUDA:transporte===',
    );
    expect(validateImportText(twoCuts.replaceAll('\n', '\r\n')).issues).toEqual([]);
  });

  it('reports text typed between the parts', () => {
    const report = validateImportText(splitAfter(validText, 'guia', 'restaurantes'));
    expect(report.issues.map((issue) => issue.code)).toEqual(['TEXT_OUTSIDE_MARKERS']);
  });

  it('reports a section cut in the middle', () => {
    const cut = validText.slice(0, validText.indexOf('"L05"'));
    const codes = validateImportText(cut).issues.map((issue) => issue.code);
    expect(codes).toContain('UNCLOSED_SECTION');
    expect(codes).toContain('MISSING_END_MARKER');
    expect(codes).toContain('MISSING_SECTION');
  });

  it('reports an empty paste as a missing start', () => {
    const report = validateImportText('');
    expect(report.issues.map((issue) => issue.code)).toEqual([
      'MISSING_START_MARKER',
      'MISSING_END_MARKER',
      ...Array.from({ length: 10 }, () => 'MISSING_SECTION'),
    ]);
    expect(report.layers.find((layer) => layer.layer === 'types')?.status).toBe('skipped');
  });

  it('flags a table closed with the wrong marker', () => {
    const wrongClose = replaceLine(validText, '===FIN:avisos===', '===FIN:aviso===');
    expect(validateImportText(wrongClose).issues.map((issue) => issue.code)).toEqual([
      'UNCLOSED_SECTION',
    ]);
  });
});

describe('correction texts', () => {
  const brokenDraft = setCell(validText, {
    section: 'lugares',
    rowNumber: 1,
    column: 'lat',
    value: '38,719209',
  });
  const correction = `\`\`\`text\n${getSectionText(validText, 'lugares')}\n\`\`\``;

  it('is recognised as a correction and checked up to the types layer', () => {
    const report = validateImportText(correction);
    expect(report.kind).toBe('correction');
    expect(report.issues).toEqual([]);
    expect(report.canCreateSheet).toBe(false);
    expect(report.layers.map((layer) => layer.status)).toEqual([
      'passed',
      'passed',
      'passed',
      'skipped',
      'skipped',
    ]);
  });

  it('replaces only the sections it brings and fixes the draft', () => {
    expect(validateImportText(brokenDraft).canCreateSheet).toBe(false);
    const result = applyCorrectionToDraft(brokenDraft, correction);
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.value.replacedSections).toEqual(['lugares']);
      const report = validateImportText(result.value.text);
      expect(report.issues).toEqual([]);
      expect(report.canCreateSheet).toBe(true);
    }
  });

  it('keeps a still-broken section if the correction does not touch it', () => {
    const avisosCorrection = getSectionText(validText, 'avisos');
    const result = applyCorrectionToDraft(brokenDraft, avisosCorrection);
    expect(
      result.ok && validateImportText(result.value.text).issues.map((issue) => issue.code),
    ).toEqual(['INVALID_COORDINATE']);
  });

  it('replaces the whole draft with a full output', () => {
    const result = applyCorrectionToDraft(brokenDraft, validText);
    expect(result.ok && result.value.replacedSections).toHaveLength(10);
    expect(result.ok && result.value.text).toBe(validText);
  });

  it('refuses a correction with structural errors', () => {
    const result = applyCorrectionToDraft(brokenDraft, '===TABLA:lugares===\n"id"');
    expect(result.ok).toBe(false);
    expect(!result.ok && result.error.map((issue) => issue.code)).toEqual(['UNCLOSED_SECTION']);
  });
});

describe('buildAiCorrectionMessage', () => {
  it('lists each error with its location, values and the closing request', () => {
    const broken = setCell(
      setCell(validText, { section: 'lugares', rowNumber: 1, column: 'lat', value: '38,719209' }),
      { section: 'viaje', rowNumber: 1, column: 'moneda', value: '€' },
    );
    const message = buildAiCorrectionMessage(validateImportText(broken).issues);
    const lines = message.split('\n');
    expect(lines[0]).toBe('Al importar tu salida, la app ha encontrado 2 errores:');
    expect(lines[2]).toContain('[sección viaje · fila 1 · columna moneda]');
    expect(lines[2]).toContain('recibido: "€"');
    expect(lines[2]).toContain('esperado: un código de moneda ISO 4217');
    expect(lines[3]).toContain('[sección lugares · fila 1 · columna lat]');
    expect(message).toContain('Secciones afectadas: viaje, lugares.');
    expect(lines.at(-1)).toBe(CLOSING_REQUEST);
  });

  it('leaves warnings out and uses line numbers for text-level errors', () => {
    const broken = `Aquí tienes:\n${setCell(validText, {
      section: 'guia',
      rowNumber: 1,
      column: 'texto',
      value: 'Texto corto.',
    })}`;
    const message = buildAiCorrectionMessage(validateImportText(broken).issues);
    expect(message).toContain('1 error:');
    expect(message).toContain('[línea 1]');
    expect(message).not.toContain('palabras');
    expect(message).not.toContain('Secciones afectadas');
  });
});

describe('pasted text quirks', () => {
  it('ignores a byte order mark and surrounding spaces', () => {
    const withQuirks = `\uFEFF${validText
      .split('\n')
      .map((line) => `  ${line} `)
      .join('\n')}`;
    expect(validateImportText(withQuirks).issues).toEqual([]);
  });
});
