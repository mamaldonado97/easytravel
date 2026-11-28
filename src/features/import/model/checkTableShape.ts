import { getSectionDefinition } from '../../../schema';
import { es } from '../../../shared/i18n';
import type { SectionTable } from './parseStrictCsv';
import { createIssue, type ValidationIssue } from './validationIssue';

function isSameHeader(header: readonly string[], expected: readonly string[]): boolean {
  return (
    header.length === expected.length && header.every((column, index) => column === expected[index])
  );
}

/**
 * Layer 2b. Checks that the header is exactly the defined one, every row has
 * as many fields as the header and the section has an allowed number of rows.
 * Shared by pasted text and Google Sheets.
 */
export function checkTableShape(table: SectionTable): ValidationIssue[] {
  const definition = getSectionDefinition(table.sectionName);
  const { messages, expected } = es.importValidation;
  if (!isSameHeader(table.header, definition.columnNames)) {
    return [
      createIssue({
        code: 'CSV_HEADER_MISMATCH',
        section: table.sectionName,
        receivedValue: expected.exactHeader(table.header),
        expectedDescription: expected.exactHeader(definition.columnNames),
        message: messages.csvHeaderMismatch(table.sectionName),
      }),
    ];
  }
  const issues: ValidationIssue[] = [];
  table.rows.forEach((row, index) => {
    if (row.length !== table.header.length) {
      issues.push(
        createIssue({
          code: 'CSV_FIELD_COUNT_MISMATCH',
          section: table.sectionName,
          rowNumber: index + 1,
          receivedValue: String(row.length),
          expectedDescription: expected.fieldCount(table.header.length),
          message: messages.csvFieldCountMismatch(row.length, table.header.length),
        }),
      );
    }
  });
  const rowCount = table.rows.length;
  if (rowCount < definition.minimumRowCount || rowCount > definition.maximumRowCount) {
    issues.push(
      createIssue({
        code: 'SECTION_ROW_COUNT_INVALID',
        section: table.sectionName,
        receivedValue: String(rowCount),
        expectedDescription: expected.rowCount(
          definition.minimumRowCount,
          definition.maximumRowCount,
        ),
        message: messages.sectionRowCountInvalid(table.sectionName, rowCount),
      }),
    );
  }
  return issues;
}
