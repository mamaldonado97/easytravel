import { z } from 'zod';
import {
  getSectionDefinition,
  LIST_SEPARATOR,
  UNVERIFIED_FIELDS_COLUMN,
  type AnySectionDefinition,
  type RawRow,
  type SectionName,
} from '../../../schema';
import { es } from '../../../shared/i18n';
import type { SectionTable } from './parseStrictCsv';
import {
  createIssue,
  ISSUE_CODE_DEFINITIONS,
  type ValidationIssue,
  type ValidationIssueCode,
} from './validationIssue';

export interface SectionRowsResult {
  /** Domain entities of the rows without errors, in row order. */
  readonly entities: readonly unknown[];
  readonly issues: readonly ValidationIssue[];
}

interface RowContext {
  readonly sectionName: SectionName;
  readonly definition: AnySectionDefinition;
  readonly rowNumber: number;
  readonly rawRow: RawRow;
}

const cellIssueParamsSchema = z.object({
  issueCode: z.string(),
  expectedDescription: z.string(),
});

function isValidationIssueCode(code: string): code is ValidationIssueCode {
  return Object.hasOwn(ISSUE_CODE_DEFINITIONS, code);
}

function buildCellMessage(code: ValidationIssueCode, column: string): string {
  const { messages } = es.importValidation;
  if (code === 'REQUIRED_FIELD_EMPTY') {
    return messages.requiredFieldEmpty(column);
  }
  return code === 'PLACEHOLDER_VALUE'
    ? messages.placeholderValue(column)
    : messages.invalidField(column);
}

function toCellIssue(context: RowContext, zodIssue: z.core.$ZodIssue): ValidationIssue {
  const column = String(zodIssue.path[0] ?? '');
  const params = cellIssueParamsSchema.safeParse('params' in zodIssue ? zodIssue.params : {});
  const rawCode = params.success ? params.data.issueCode : 'REQUIRED_FIELD_EMPTY';
  const code = isValidationIssueCode(rawCode) ? rawCode : 'REQUIRED_FIELD_EMPTY';
  return createIssue({
    code,
    section: context.sectionName,
    rowNumber: context.rowNumber,
    column,
    receivedValue: context.rawRow[column] ?? '',
    ...(params.success ? { expectedDescription: params.data.expectedDescription } : {}),
    message: buildCellMessage(code, column),
  });
}

function readUnverifiedColumns(rawRow: RawRow): string[] {
  const listText = rawRow[UNVERIFIED_FIELDS_COLUMN] ?? '';
  return listText === '' ? [] : listText.split(LIST_SEPARATOR);
}

/** Empty cells are allowed in `unverifiable` columns only if the row declares them unverified. */
function checkUnverifiedColumns(context: RowContext): ValidationIssue[] {
  const { messages } = es.importValidation;
  const unverifiedColumns = readUnverifiedColumns(context.rawRow);
  const location = { section: context.sectionName, rowNumber: context.rowNumber };
  const issues: ValidationIssue[] = unverifiedColumns
    .filter((column) => !context.definition.columnNames.includes(column))
    .map((column) =>
      createIssue({
        ...location,
        code: 'UNKNOWN_UNVERIFIED_COLUMN',
        column: UNVERIFIED_FIELDS_COLUMN,
        receivedValue: column,
        expectedDescription: es.formats.oneOf(context.definition.columnNames),
        message: messages.unknownUnverifiedColumn(column),
      }),
    );
  for (const column of context.definition.columnNames) {
    const isUndeclaredEmpty =
      context.definition.columns[column]?.presence === 'unverifiable' &&
      context.rawRow[column] === '' &&
      !unverifiedColumns.includes(column);
    if (isUndeclaredEmpty) {
      issues.push(
        createIssue({
          ...location,
          code: 'REQUIRED_FIELD_EMPTY',
          column,
          receivedValue: '',
          message: messages.unverifiableFieldEmpty(column),
        }),
      );
    }
  }
  return issues;
}

function collectRowWarnings(context: RowContext): ValidationIssue[] {
  const location = { section: context.sectionName, rowNumber: context.rowNumber };
  const warnings: ValidationIssue[] = [];
  for (const column of context.definition.columnNames) {
    const text = context.rawRow[column] ?? '';
    const format = context.definition.columns[column]?.format;
    // A value that does not even parse already has its error; a warning on top adds nothing.
    const isUsableValue = text !== '' && format?.parse(text).ok === true;
    const warningCode = isUsableValue ? format.inspectWarning?.(text) : undefined;
    if (warningCode !== undefined) {
      warnings.push(
        createIssue({
          ...location,
          code: warningCode,
          column,
          receivedValue: text,
          message: es.importValidation.messages.coordinatePrecisionLow(column),
        }),
      );
    }
  }
  const unverifiedColumns = readUnverifiedColumns(context.rawRow);
  if (unverifiedColumns.length > 0) {
    warnings.push(
      createIssue({
        ...location,
        code: 'UNVERIFIED_FIELDS_PRESENT',
        column: UNVERIFIED_FIELDS_COLUMN,
        receivedValue: unverifiedColumns.join(LIST_SEPARATOR),
        message: es.importValidation.messages.unverifiedFieldsPresent(unverifiedColumns),
      }),
    );
  }
  return warnings;
}

function toRawRow(header: readonly string[], cells: readonly string[]): RawRow {
  return Object.fromEntries(header.map((column, index) => [column, cells[index] ?? '']));
}

/**
 * Layer 3. Parses every row with the section's Zod schema, checks empty cells
 * against `campos_sin_verificar` and converts the valid rows to domain entities.
 * Expects a table whose shape already passed {@link checkTableShape}.
 */
export function validateSectionRows(table: SectionTable): SectionRowsResult {
  const definition = getSectionDefinition(table.sectionName);
  const entities: unknown[] = [];
  const issues: ValidationIssue[] = [];
  table.rows.forEach((cells, index) => {
    const context: RowContext = {
      sectionName: table.sectionName,
      definition,
      rowNumber: index + 1,
      rawRow: toRawRow(table.header, cells),
    };
    const parsed = definition.rawRowSchema.safeParse(context.rawRow);
    const rowErrors = [
      ...(parsed.success
        ? []
        : parsed.error.issues.map((zodIssue) => toCellIssue(context, zodIssue))),
      ...checkUnverifiedColumns(context),
    ];
    issues.push(...rowErrors, ...collectRowWarnings(context));
    if (parsed.success && rowErrors.length === 0) {
      entities.push(definition.toDomain(parsed.data));
    }
  });
  return { entities, issues };
}
