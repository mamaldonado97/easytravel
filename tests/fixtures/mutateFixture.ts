import Papa from 'papaparse';
import type { SectionName } from '../../src/schema';

/** Helpers that derive an invalid prompt output from the valid fixture by editing one thing. */

interface CellLocation {
  readonly section: SectionName;
  /** 1 = first data row after the header. */
  readonly rowNumber: number;
}

interface CellEdit extends CellLocation {
  readonly column: string;
  readonly value: string;
}

function toCsvLine(fields: readonly string[]): string {
  return fields.map((field) => `"${field.replaceAll('"', '""')}"`).join(',');
}

function splitCsvLine(line: string): string[] {
  return Papa.parse<string[]>(line, { delimiter: ',', quoteChar: '"' }).data[0] ?? [];
}

function findSectionLines(lines: readonly string[], section: SectionName) {
  const startIndex = lines.indexOf(`===TABLA:${section}===`);
  const endIndex = lines.indexOf(`===FIN:${section}===`);
  if (startIndex === -1 || endIndex === -1) {
    throw new Error(`Section ${section} not found in fixture`);
  }
  return { headerIndex: startIndex + 1, endIndex };
}

function editLines(text: string, edit: (lines: string[]) => void): string {
  const lines = text.split('\n');
  edit(lines);
  return lines.join('\n');
}

function getRowIndex(lines: readonly string[], location: CellLocation): number {
  const { headerIndex, endIndex } = findSectionLines(lines, location.section);
  const rowIndex = headerIndex + location.rowNumber;
  if (rowIndex >= endIndex) {
    throw new Error(`Row ${String(location.rowNumber)} not found in ${location.section}`);
  }
  return rowIndex;
}

export function setCell(text: string, edit: CellEdit): string {
  return editLines(text, (lines) => {
    const { headerIndex } = findSectionLines(lines, edit.section);
    const header = splitCsvLine(lines[headerIndex] ?? '');
    const columnIndex = header.indexOf(edit.column);
    if (columnIndex === -1) {
      throw new Error(`Column ${edit.column} not found in ${edit.section}`);
    }
    const rowIndex = getRowIndex(lines, edit);
    const fields = splitCsvLine(lines[rowIndex] ?? '');
    fields[columnIndex] = edit.value;
    lines[rowIndex] = toCsvLine(fields);
  });
}

export function setCells(text: string, edits: readonly CellEdit[]): string {
  return edits.reduce((currentText, edit) => setCell(currentText, edit), text);
}

export function removeRow(text: string, location: CellLocation): string {
  return editLines(text, (lines) => {
    lines.splice(getRowIndex(lines, location), 1);
  });
}

export function duplicateRow(text: string, location: CellLocation): string {
  return editLines(text, (lines) => {
    const rowIndex = getRowIndex(lines, location);
    lines.splice(rowIndex + 1, 0, lines[rowIndex] ?? '');
  });
}

export function replaceRowText(text: string, location: CellLocation, rawLine: string): string {
  return editLines(text, (lines) => {
    lines[getRowIndex(lines, location)] = rawLine;
  });
}

export function getRowText(text: string, location: CellLocation): string {
  const lines = text.split('\n');
  return lines[getRowIndex(lines, location)] ?? '';
}

export function getSectionText(text: string, section: SectionName): string {
  const lines = text.split('\n');
  const { headerIndex, endIndex } = findSectionLines(lines, section);
  return lines.slice(headerIndex - 1, endIndex + 1).join('\n');
}

export function removeSection(text: string, section: SectionName): string {
  return text.replace(`${getSectionText(text, section)}\n`, '');
}

export function replaceLine(text: string, line: string, replacement: string): string {
  return editLines(text, (lines) => {
    const index = lines.indexOf(line);
    if (index === -1) {
      throw new Error(`Line not found: ${line}`);
    }
    lines.splice(index, 1, ...(replacement === '' ? [] : [replacement]));
  });
}
