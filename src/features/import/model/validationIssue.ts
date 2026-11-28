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

interface IssueCodeDefinition {
  readonly layer: ValidationLayer;
  readonly severity: ValidationSeverity;
}

function error(layer: ValidationLayer): IssueCodeDefinition {
  return { layer, severity: 'error' };
}

function warning(layer: ValidationLayer): IssueCodeDefinition {
  return { layer, severity: 'warning' };
}

/** Every issue the validator can raise, with the layer that raises it and its severity. */
export const ISSUE_CODE_DEFINITIONS = {
  MISSING_START_MARKER: error('structure'),
  MISSING_END_MARKER: error('structure'),
  TEXT_OUTSIDE_MARKERS: error('structure'),
  UNKNOWN_SECTION: error('structure'),
  MISSING_SECTION: error('structure'),
  DUPLICATE_SECTION: error('structure'),
  SECTION_OUT_OF_ORDER: error('structure'),
  UNCLOSED_SECTION: error('structure'),
  RESUME_MARKER_MISMATCH: error('structure'),
  UNSUPPORTED_SCHEMA_VERSION: error('structure'),

  CSV_MALFORMED_LINE: error('csv'),
  CSV_HEADER_MISMATCH: error('csv'),
  CSV_FIELD_COUNT_MISMATCH: error('csv'),
  SECTION_ROW_COUNT_INVALID: error('csv'),

  REQUIRED_FIELD_EMPTY: error('types'),
  PLACEHOLDER_VALUE: error('types'),
  ENUM_VALUE_NOT_ALLOWED: error('types'),
  INVALID_DATE: error('types'),
  INVALID_TIME: error('types'),
  INVALID_DATE_TIME: error('types'),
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
  COORDINATE_PRECISION_LOW: warning('types'),
  UNVERIFIED_FIELDS_PRESENT: warning('types'),

  DUPLICATE_ID: error('references'),
  ID_SEQUENCE_GAP: error('references'),
  REFERENCE_NOT_FOUND: error('references'),
  REFERENCE_TYPE_MISMATCH: error('references'),
  PLAN_B_NOT_COVERED: error('references'),

  TRIP_DATES_INCONSISTENT: error('businessRules'),
  DAYS_TABLE_DATES_MISMATCH: error('businessRules'),
  WEEKDAY_MISMATCH: error('businessRules'),
  ITINERARY_DATE_OUTSIDE_TRIP: error('businessRules'),
  DAY_NUMBER_DATE_MISMATCH: error('businessRules'),
  STOP_ORDER_SEQUENCE_INVALID: error('businessRules'),
  END_TIME_MISMATCH: error('businessRules'),
  TIME_CHAINING_VIOLATION: error('businessRules'),
  OPENING_HOURS_DATES_MISMATCH: error('businessRules'),
  CLOSED_ON_DATE: error('businessRules'),
  OUTSIDE_OPENING_HOURS: error('businessRules'),
  AIRPORT_BUFFER_RULE_MISMATCH: error('businessRules'),
  DEPARTURE_STOP_MISSING: error('businessRules'),
  AIRPORT_ARRIVAL_TOO_LATE: error('businessRules'),
  LAST_STOP_TRANSFER_NOT_NONE: error('businessRules'),
  MEAL_OPTIONS_COUNT_INVALID: error('businessRules'),
  GUIDE_SECTIONS_INCOMPLETE: error('businessRules'),
  GUIDE_TITLE_MISMATCH: error('businessRules'),
  GOOGLE_MAPS_URL_MISMATCH: error('businessRules'),
  MEAL_PRICE_RANGE_MIX: warning('businessRules'),
  GUIDE_TEXT_LENGTH_OUT_OF_RANGE: warning('businessRules'),
  PLAN_B_MISSING: warning('businessRules'),
} as const satisfies Record<string, IssueCodeDefinition>;

export type ValidationIssueCode = keyof typeof ISSUE_CODE_DEFINITIONS;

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
