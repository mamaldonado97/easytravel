import type { FieldFailureCode } from './formats';

/** The parts of a trip, in the order issues are listed. */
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

/** Field that lists, per object, which other fields were left empty because they could not be verified. */
export const UNVERIFIED_FIELDS_COLUMN = 'campos_sin_verificar';

/**
 * - `required`: never empty.
 * - `optional`: may be empty.
 * - `unverifiable`: may be empty only if the object lists it in `campos_sin_verificar`.
 */
export type ColumnPresence = 'required' | 'optional' | 'unverifiable';

/** Extra data attached to every Zod issue raised while reading a field. */
export interface CellIssueParams {
  readonly issueCode: FieldFailureCode | 'REQUIRED_FIELD_EMPTY';
  readonly expectedDescription: string;
}
