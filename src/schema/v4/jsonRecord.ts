import { z } from 'zod';
import type { CellIssueParams, ColumnPresence } from '../sectionDefinition';
import { isEmptyJsonValue, type JsonFieldFormat } from './jsonFormats';

export interface JsonFieldDefinition<Value, Presence extends ColumnPresence = ColumnPresence> {
  readonly presence: Presence;
  readonly format: JsonFieldFormat<Value>;
}

type AnyJsonFieldDefinition = JsonFieldDefinition<unknown>;
export type JsonFieldMap = Readonly<Record<string, AnyJsonFieldDefinition>>;

type FieldValue<Field> =
  Field extends JsonFieldDefinition<infer Value, infer Presence>
    ? Presence extends 'required'
      ? Value
      : Value | undefined
    : never;

/** A JSON object after every field was read, still keyed by the Spanish field names. */
export type ParsedJsonRecord<Fields extends JsonFieldMap> = {
  readonly [FieldName in keyof Fields]: FieldValue<Fields[FieldName]>;
};

export function requiredField<Value>(
  format: JsonFieldFormat<Value>,
): JsonFieldDefinition<Value, 'required'> {
  return { presence: 'required', format };
}

export function optionalField<Value>(
  format: JsonFieldFormat<Value>,
): JsonFieldDefinition<Value, 'optional'> {
  return { presence: 'optional', format };
}

/** May be empty only if the object lists it in `campos_sin_verificar`. */
export function unverifiableField<Value>(
  format: JsonFieldFormat<Value>,
): JsonFieldDefinition<Value, 'unverifiable'> {
  return { presence: 'unverifiable', format };
}

/** {@link CellIssueParams} plus the value as received, since a JSON value is not always text. */
export interface JsonFieldIssueParams extends CellIssueParams {
  readonly receivedValue: string;
}

/** The value written back as JSON, for issue messages. */
export function describeJsonValue(value: unknown): string {
  if (value === undefined) {
    return '';
  }
  return typeof value === 'string' ? value : JSON.stringify(value);
}

function createFieldSchema(field: AnyJsonFieldDefinition) {
  // `optional()` lets the AI leave out empty fields; the transform still runs on a missing key,
  // so a required one is reported as empty.
  return z
    .unknown()
    .optional()
    .transform((value, context) => {
      const reportIssue = (issueCode: JsonFieldIssueParams['issueCode']) => {
        const params: JsonFieldIssueParams = {
          issueCode,
          expectedDescription: field.format.expectedDescription,
          receivedValue: describeJsonValue(value),
        };
        context.addIssue({ code: 'custom', message: issueCode, params });
        return z.NEVER;
      };
      if (isEmptyJsonValue(value)) {
        return field.presence === 'required' ? reportIssue('REQUIRED_FIELD_EMPTY') : undefined;
      }
      const result = field.format.parse(value);
      return result.ok ? result.value : reportIssue(result.error);
    });
}

export interface JsonRecordDefinition<Fields extends JsonFieldMap> {
  readonly fields: Fields;
  /** Field names in the order they are documented to the AI. */
  readonly fieldNames: readonly (keyof Fields & string)[];
  /** Zod schemas per field, to compose objects that also hold nested lists. */
  readonly shape: {
    readonly [FieldName in keyof Fields]: z.ZodType<FieldValue<Fields[FieldName]>>;
  };
  /** Validates a JSON object; issues carry {@link JsonFieldIssueParams}. Unknown keys are ignored. */
  readonly schema: z.ZodType<ParsedJsonRecord<Fields>>;
}

/** Declares one kind of object of the v4 JSON. The order of `fields` is the documented order. */
export function defineJsonRecord<Fields extends JsonFieldMap>(
  fields: Fields,
): JsonRecordDefinition<Fields> {
  const fieldNames = Object.keys(fields) as (keyof Fields & string)[];
  // The shape is assembled from the field map, so Zod cannot infer its precise type.
  const shape = Object.fromEntries(
    fieldNames.map((fieldName) => [
      fieldName,
      createFieldSchema(fields[fieldName] as AnyJsonFieldDefinition),
    ]),
  ) as unknown as JsonRecordDefinition<Fields>['shape'];
  return {
    fields,
    fieldNames,
    shape,
    schema: z.object(shape) as unknown as z.ZodType<ParsedJsonRecord<Fields>>,
  };
}
