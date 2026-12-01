import {
  describeJsonValue,
  isEmptyJsonValue,
  planPlaceRecord,
  planRestaurantRecord,
  planTripRecord,
  UNVERIFIED_FIELDS_COLUMN,
  type JsonFieldMap,
  type JsonPath,
} from '../../../../schema';
import { es } from '../../../../shared/i18n';
import { createIssue, type ValidationIssue } from '../validationIssue';
import { locateInJson } from './jsonIssues';

const { messages } = es.importValidation;

/** Only what the checks read of a record definition, so any record fits. */
interface CheckedRecord {
  readonly fields: JsonFieldMap;
  readonly fieldNames: readonly string[];
}

interface RecordToCheck {
  readonly record: CheckedRecord;
  readonly value: Readonly<Record<string, unknown>>;
  readonly path: JsonPath;
}

function isJsonObject(value: unknown): value is Readonly<Record<string, unknown>> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function readUnverifiedFields(value: unknown): string[] {
  if (Array.isArray(value)) {
    return value.filter((item) => typeof item === 'string');
  }
  return typeof value === 'string' && value.trim() !== '' ? value.split(';') : [];
}

/** Empty values are allowed in `unverifiable` fields only if the object declares them unverified. */
function checkUnverifiedFields({ record, value, path }: RecordToCheck): ValidationIssue[] {
  if (!Object.hasOwn(record.fields, UNVERIFIED_FIELDS_COLUMN)) {
    return [];
  }
  const unverifiedFields = readUnverifiedFields(value[UNVERIFIED_FIELDS_COLUMN]);
  const listPath = [...path, UNVERIFIED_FIELDS_COLUMN];
  const issues: ValidationIssue[] = unverifiedFields
    .filter((field) => !record.fieldNames.includes(field))
    .map((field) =>
      createIssue({
        code: 'UNKNOWN_UNVERIFIED_COLUMN',
        ...locateInJson(listPath),
        receivedValue: field,
        expectedDescription: es.formats.oneOf(record.fieldNames),
        message: messages.unknownUnverifiedColumn(field),
      }),
    );
  for (const field of record.fieldNames) {
    const isUndeclaredEmpty =
      record.fields[field]?.presence === 'unverifiable' &&
      isEmptyJsonValue(value[field]) &&
      !unverifiedFields.includes(field);
    if (isUndeclaredEmpty) {
      issues.push(
        createIssue({
          code: 'REQUIRED_FIELD_EMPTY',
          ...locateInJson([...path, field]),
          receivedValue: '',
          message: messages.unverifiableFieldEmpty(field),
        }),
      );
    }
  }
  if (unverifiedFields.length > 0) {
    issues.push(
      createIssue({
        code: 'UNVERIFIED_FIELDS_PRESENT',
        ...locateInJson(listPath),
        receivedValue: unverifiedFields.join(', '),
        message: messages.unverifiedFieldsPresent(unverifiedFields),
      }),
    );
  }
  return issues;
}

function collectFieldWarnings({ record, value, path }: RecordToCheck): ValidationIssue[] {
  return record.fieldNames.flatMap((field) => {
    const format = record.fields[field]?.format;
    const fieldValue = value[field];
    // A value that does not even parse already has its error; a warning on top adds nothing.
    const isUsableValue = !isEmptyJsonValue(fieldValue) && format?.parse(fieldValue).ok === true;
    const warningCode = isUsableValue ? format.inspectWarning?.(fieldValue) : undefined;
    return warningCode === undefined
      ? []
      : [
          createIssue({
            code: warningCode,
            ...locateInJson([...path, field]),
            receivedValue: describeJsonValue(fieldValue),
            message: messages.coordinatePrecisionLow(field),
          }),
        ];
  });
}

function listRecordsToCheck(plan: Readonly<Record<string, unknown>>): RecordToCheck[] {
  const toCheck: RecordToCheck[] = [];
  if (isJsonObject(plan.viaje)) {
    toCheck.push({ record: planTripRecord, value: plan.viaje, path: ['viaje'] });
  }
  const lists = [
    { key: 'lugares', record: planPlaceRecord },
    { key: 'restaurantes', record: planRestaurantRecord },
  ] as const;
  for (const { key, record } of lists) {
    const items = plan[key];
    if (Array.isArray(items)) {
      items.forEach((item: unknown, index) => {
        if (isJsonObject(item)) {
          toCheck.push({ record, value: item, path: [key, index] });
        }
      });
    }
  }
  return toCheck;
}

/**
 * The checks that need several fields of the same object at once, which a
 * per-field schema cannot do: unverified fields and imprecise coordinates.
 */
export function checkPlanRecords(plan: Readonly<Record<string, unknown>>): ValidationIssue[] {
  return listRecordsToCheck(plan).flatMap((toCheck) => [
    ...checkUnverifiedFields(toCheck),
    ...collectFieldWarnings(toCheck),
  ]);
}
