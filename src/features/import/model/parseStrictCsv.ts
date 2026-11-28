import Papa from 'papaparse';
import type { SectionName } from '../../../schema';
import { es } from '../../../shared/i18n';
import type { SectionBlock } from './parseImportStructure';
import { createIssue, type ValidationIssue } from './validationIssue';

/** A section as a grid of strings: what both pasted text and a Google Sheet tab reduce to. */
export interface SectionTable {
  readonly sectionName: SectionName;
  readonly header: readonly string[];
  readonly rows: readonly (readonly string[])[];
}

export interface StrictCsvResult {
  readonly table: SectionTable | undefined;
  readonly issues: readonly ValidationIssue[];
}

/**
 * Every field quoted, `""` as the only escape, commas with no spaces around them.
 * PapaParse alone would also accept unquoted or loosely quoted fields.
 */
const STRICT_CSV_LINE = /^"(?:[^"]|"")*"(?:,"(?:[^"]|"")*")*$/;

function splitStrictCsvLine(lineText: string): string[] {
  const parsed = Papa.parse<string[]>(lineText, {
    delimiter: ',',
    quoteChar: '"',
    escapeChar: '"',
  });
  return parsed.data[0] ?? [];
}

/**
 * Layer 2a. Reads a section block as strict CSV. The first line is the
 * header; row numbers count from the first line after it.
 */
export function parseStrictCsvSection(block: SectionBlock): StrictCsvResult {
  const issues: ValidationIssue[] = [];
  const grid: string[][] = [];
  block.lines.forEach((line, index) => {
    if (!STRICT_CSV_LINE.test(line.text)) {
      issues.push(
        createIssue({
          code: 'CSV_MALFORMED_LINE',
          section: block.sectionName,
          ...(index > 0 ? { rowNumber: index } : {}),
          lineNumber: line.lineNumber,
          receivedValue: line.text,
          message: es.importValidation.messages.csvMalformedLine,
        }),
      );
      return;
    }
    grid.push(splitStrictCsvLine(line.text));
  });
  if (issues.length > 0) {
    return { table: undefined, issues };
  }
  const [header = [], ...rows] = grid;
  return { table: { sectionName: block.sectionName, header, rows }, issues };
}
