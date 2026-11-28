import { z } from 'zod';
import type { FieldFailureCode, FieldFormat } from './formats';

export const SECTION_NAMES = [
  'meta',
  'viaje',
  'dias',
  'lugares',
  'guia',
  'restaurantes',
  'itinerario',
  'transporte',
  'info_practica',
  'avisos',
] as const;

export type SectionName = (typeof SECTION_NAMES)[number];

/** Column that lists, per row, which other columns were left empty because they could not be verified. */
export const UNVERIFIED_FIELDS_COLUMN = 'campos_sin_verificar';

/**
 * - `required`: never empty.
 * - `optional`: may be empty.
 * - `unverifiable`: may be empty only if the row lists it in `campos_sin_verificar`.
 */
export type ColumnPresence = 'required' | 'optional' | 'unverifiable';

export interface ColumnDefinition<Value, Presence extends ColumnPresence = ColumnPresence> {
  readonly presence: Presence;
  readonly format: FieldFormat<Value>;
}

type AnyColumnDefinition = ColumnDefinition<unknown>;
export type ColumnMap = Readonly<Record<string, AnyColumnDefinition>>;

type ColumnValue<Column> =
  Column extends ColumnDefinition<infer Value, infer Presence>
    ? Presence extends 'required'
      ? Value
      : Value | undefined
    : never;

/** A row after every cell was parsed, still keyed by the Spanish CSV column names. */
export type ParsedRow<Columns extends ColumnMap> = {
  readonly [ColumnName in keyof Columns]: ColumnValue<Columns[ColumnName]>;
};

/** A row exactly as text, keyed by CSV column name. */
export type RawRow<Columns extends ColumnMap = ColumnMap> = Readonly<
  Record<keyof Columns & string, string>
>;

export function requiredColumn<Value>(
  format: FieldFormat<Value>,
): ColumnDefinition<Value, 'required'> {
  return { presence: 'required', format };
}

export function optionalColumn<Value>(
  format: FieldFormat<Value>,
): ColumnDefinition<Value, 'optional'> {
  return { presence: 'optional', format };
}

export function unverifiableColumn<Value>(
  format: FieldFormat<Value>,
): ColumnDefinition<Value, 'unverifiable'> {
  return { presence: 'unverifiable', format };
}

/** Extra data attached to every Zod issue raised while parsing a cell. */
export interface CellIssueParams {
  readonly issueCode: FieldFailureCode | 'REQUIRED_FIELD_EMPTY';
  readonly expectedDescription: string;
}

function createCellSchema(column: ColumnDefinition<unknown>) {
  return z.string().transform((text, context) => {
    if (text === '') {
      if (column.presence !== 'required') {
        return undefined;
      }
      const params: CellIssueParams = {
        issueCode: 'REQUIRED_FIELD_EMPTY',
        expectedDescription: column.format.expectedDescription,
      };
      context.addIssue({ code: 'custom', message: params.issueCode, params });
      return z.NEVER;
    }
    const result = column.format.parse(text);
    if (!result.ok) {
      const params: CellIssueParams = {
        issueCode: result.error,
        expectedDescription: column.format.expectedDescription,
      };
      context.addIssue({ code: 'custom', message: params.issueCode, params });
      return z.NEVER;
    }
    return result.value;
  });
}

export interface SectionDefinition<Columns extends ColumnMap, Entity> {
  readonly sectionName: SectionName;
  readonly columns: Columns;
  /** Column names in the exact order of the CSV header. */
  readonly columnNames: readonly (keyof Columns & string)[];
  readonly minimumRowCount: number;
  readonly maximumRowCount: number;
  /** Validates and parses a row of raw strings; issues carry {@link CellIssueParams}. */
  readonly rawRowSchema: z.ZodType<ParsedRow<Columns>, RawRow<Columns>>;
  toDomain(row: ParsedRow<Columns>): Entity;
  fromDomain(entity: Entity): RawRow<Columns>;
}

interface SectionSpecification<Columns extends ColumnMap, Entity> {
  readonly sectionName: SectionName;
  readonly columns: Columns;
  readonly minimumRowCount?: number;
  readonly maximumRowCount?: number;
  readonly toDomain: (row: ParsedRow<Columns>) => Entity;
  readonly toParsedRow: (entity: Entity) => ParsedRow<Columns>;
}

function serializeRow<Columns extends ColumnMap>(
  columns: Columns,
  row: ParsedRow<Columns>,
): RawRow<Columns> {
  const columnEntries = Object.entries(columns) as [
    keyof Columns & string,
    ColumnDefinition<unknown>,
  ][];
  return Object.fromEntries(
    columnEntries.map(([columnName, column]) => {
      const value: unknown = row[columnName];
      return [columnName, value === undefined ? '' : column.format.serialize(value)];
    }),
  ) as RawRow<Columns>;
}

/**
 * Declares one section of the v3 format. The order of `columns` is the order
 * of the CSV header, so this is the only place where a column is listed.
 */
export function defineSection<Columns extends ColumnMap, Entity>(
  specification: SectionSpecification<Columns, Entity>,
): SectionDefinition<Columns, Entity> {
  const { columns } = specification;
  const columnNames = Object.keys(columns) as (keyof Columns & string)[];
  const cellSchemas = Object.fromEntries(
    columnNames.map((columnName) => [
      columnName,
      createCellSchema(columns[columnName] as ColumnDefinition<unknown>),
    ]),
  );
  return {
    sectionName: specification.sectionName,
    columns,
    columnNames,
    minimumRowCount: specification.minimumRowCount ?? 0,
    maximumRowCount: specification.maximumRowCount ?? Number.POSITIVE_INFINITY,
    // The object is assembled from the column map, so Zod cannot infer its precise type.
    rawRowSchema: z.object(cellSchemas) as unknown as z.ZodType<
      ParsedRow<Columns>,
      RawRow<Columns>
    >,
    toDomain: specification.toDomain,
    fromDomain: (entity) => serializeRow(columns, specification.toParsedRow(entity)),
  };
}
