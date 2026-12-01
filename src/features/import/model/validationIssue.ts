import type { FieldFailureCode, FieldWarningCode, SectionName } from '../../../schema';

export type ValidationLayer = 'structure' | 'csv' | 'types' | 'references' | 'businessRules';
export type ValidationSeverity = 'error' | 'warning';

export const VALIDATION_LAYERS: readonly ValidationLayer[] = [
  'structure',
  'csv',
  'types',
  'references',
  'businessRules',
];

/** The pasted CSV of the v3 prompt, or the JSON of the v4 one (ADR 0012). */
export type ImportFormat = 'v3' | 'v4';

interface IssueCodeDefinition {
  readonly layer: ValidationLayer;
  readonly severity: ValidationSeverity;
  /** Formats in which the issue can arise; the v4 one calculates what many v3 checks compare. */
  readonly formats: readonly ImportFormat[];
}

const BOTH_FORMATS = ['v3', 'v4'] as const;
const V3_ONLY = ['v3'] as const;
const V4_ONLY = ['v4'] as const;

// Generic so that each definition keeps its literal formats, from which the per-format code types come.
function error<const Formats extends readonly ImportFormat[] = typeof BOTH_FORMATS>(
  layer: ValidationLayer,
  formats: Formats = BOTH_FORMATS as unknown as Formats,
) {
  return { layer, severity: 'error', formats } as const satisfies IssueCodeDefinition;
}

function warning<const Formats extends readonly ImportFormat[] = typeof BOTH_FORMATS>(
  layer: ValidationLayer,
  formats: Formats = BOTH_FORMATS as unknown as Formats,
) {
  return { layer, severity: 'warning', formats } as const satisfies IssueCodeDefinition;
}

/** Every issue the validator can raise, with the layer that raises it and its severity. */
export const ISSUE_CODE_DEFINITIONS = {
  MISSING_START_MARKER: error('structure', V3_ONLY),
  MISSING_END_MARKER: error('structure', V3_ONLY),
  TEXT_OUTSIDE_MARKERS: error('structure', V3_ONLY),
  UNKNOWN_SECTION: error('structure', V3_ONLY),
  MISSING_SECTION: error('structure'),
  DUPLICATE_SECTION: error('structure', V3_ONLY),
  SECTION_OUT_OF_ORDER: error('structure', V3_ONLY),
  UNCLOSED_SECTION: error('structure', V3_ONLY),
  RESUME_MARKER_MISMATCH: error('structure', V3_ONLY),
  UNSUPPORTED_SCHEMA_VERSION: error('structure'),
  JSON_NOT_FOUND: error('structure', V4_ONLY),
  JSON_SYNTAX_ERROR: error('structure', V4_ONLY),

  CSV_MALFORMED_LINE: error('csv', V3_ONLY),
  CSV_HEADER_MISMATCH: error('csv', V3_ONLY),
  CSV_FIELD_COUNT_MISMATCH: error('csv', V3_ONLY),
  SECTION_ROW_COUNT_INVALID: error('csv', V3_ONLY),

  REQUIRED_FIELD_EMPTY: error('types'),
  PLACEHOLDER_VALUE: error('types'),
  ENUM_VALUE_NOT_ALLOWED: error('types'),
  INVALID_DATE: error('types'),
  INVALID_TIME: error('types'),
  INVALID_DATE_TIME: error('types', V3_ONLY),
  INVALID_NUMBER: error('types'),
  INVALID_COORDINATE: error('types'),
  INVALID_BOOLEAN: error('types'),
  INVALID_OPENING_HOURS: error('types'),
  INVALID_ID_FORMAT: error('types'),
  INVALID_URL: error('types'),
  INVALID_PHONE: error('types'),
  INVALID_TIME_ZONE: error('types'),
  INVALID_CURRENCY: error('types'),
  UNKNOWN_UNVERIFIED_COLUMN: error('types'),
  JSON_TYPE_MISMATCH: error('types', V4_ONLY),
  DAY_START_TIME_MISSING: error('types', V4_ONLY),
  COORDINATE_PRECISION_LOW: warning('types'),
  UNVERIFIED_FIELDS_PRESENT: warning('types'),

  DUPLICATE_ID: error('references'),
  ID_SEQUENCE_GAP: error('references'),
  REFERENCE_NOT_FOUND: error('references'),
  REFERENCE_TYPE_MISMATCH: error('references'),
  PLAN_B_NOT_COVERED: error('references'),

  TRIP_DATES_INCONSISTENT: error('businessRules', V3_ONLY),
  DAYS_TABLE_DATES_MISMATCH: error('businessRules'),
  WEEKDAY_MISMATCH: error('businessRules', V3_ONLY),
  ITINERARY_DATE_OUTSIDE_TRIP: error('businessRules', V3_ONLY),
  DAY_NUMBER_DATE_MISMATCH: error('businessRules', V3_ONLY),
  STOP_ORDER_SEQUENCE_INVALID: error('businessRules', V3_ONLY),
  END_TIME_MISMATCH: error('businessRules', V3_ONLY),
  TIME_CHAINING_VIOLATION: error('businessRules'),
  OPENING_HOURS_DATES_MISMATCH: error('businessRules'),
  CLOSED_ON_DATE: error('businessRules'),
  OUTSIDE_OPENING_HOURS: error('businessRules'),
  AIRPORT_BUFFER_RULE_MISMATCH: error('businessRules', V3_ONLY),
  DEPARTURE_STOP_MISSING: error('businessRules'),
  AIRPORT_ARRIVAL_TOO_LATE: error('businessRules'),
  LAST_STOP_TRANSFER_NOT_NONE: error('businessRules', V3_ONLY),
  MEAL_OPTIONS_COUNT_INVALID: error('businessRules'),
  GUIDE_SECTIONS_INCOMPLETE: error('businessRules'),
  GUIDE_TITLE_MISMATCH: error('businessRules', V3_ONLY),
  GOOGLE_MAPS_URL_MISMATCH: error('businessRules', V3_ONLY),
  MEAL_PRICE_RANGE_MIX: warning('businessRules'),
  GUIDE_TEXT_LENGTH_OUT_OF_RANGE: warning('businessRules'),
  PLAN_B_MISSING: warning('businessRules'),
} as const satisfies Record<string, IssueCodeDefinition>;

export type ValidationIssueCode = keyof typeof ISSUE_CODE_DEFINITIONS;

type CodesInFormat<Format extends ImportFormat> = {
  [
    Code in ValidationIssueCode
  ]: Format extends (typeof ISSUE_CODE_DEFINITIONS)[Code]['formats'][number] ? Code : never;
}[ValidationIssueCode];

/** Issue codes each format can raise: each one needs its fixture in that format. */
export type V3ValidationIssueCode = CodesInFormat<'v3'>;
export type V4ValidationIssueCode = CodesInFormat<'v4'>;

export function canIssueArise(code: ValidationIssueCode, format: ImportFormat): boolean {
  const formats: readonly ImportFormat[] = ISSUE_CODE_DEFINITIONS[code].formats;
  return formats.includes(format);
}

// Compile-time proof that every failure a field format can report is a known issue code.
type AssertSubset<Subset extends Superset, Superset> = Subset;
export type FieldIssueCode = AssertSubset<
  FieldFailureCode | FieldWarningCode | 'REQUIRED_FIELD_EMPTY',
  ValidationIssueCode
>;

export const VALIDATION_ISSUE_CODES = Object.keys(ISSUE_CODE_DEFINITIONS) as ValidationIssueCode[];

export interface ValidationIssue {
  readonly severity: ValidationSeverity;
  readonly code: ValidationIssueCode;
  /** Absent only for problems with the text as a whole, such as a missing start marker. */
  readonly section?: SectionName;
  /** 1 = first data row after the header. */
  readonly rowNumber?: number;
  /** Column name exactly as in the CSV. */
  readonly column?: string;
  /** Line of the pasted text, for structural problems that have no row. */
  readonly lineNumber?: number;
  /** v4 only: where the value is in the pasted JSON, such as `["dias", 1, "paradas", 3, "traslado_min"]`. */
  readonly path?: readonly (string | number)[];
  readonly receivedValue?: string;
  /** In Spanish, readable by the user. */
  readonly message: string;
  readonly expectedDescription?: string;
}

export type IssueDetails = Omit<ValidationIssue, 'severity'>;

/** Builds an issue, taking its severity from the code's definition. */
export function createIssue(details: IssueDetails): ValidationIssue {
  return { ...details, severity: ISSUE_CODE_DEFINITIONS[details.code].severity };
}

export function getIssueLayer(code: ValidationIssueCode): ValidationLayer {
  return ISSUE_CODE_DEFINITIONS[code].layer;
}

export function isError(issue: ValidationIssue): boolean {
  return issue.severity === 'error';
}
