// Single source of truth for the v3 import format (see docs/prompt-viaje-v3.md).
export {
  GUIDE_SECTION_TOPICS_IN_ORDER,
  guideSectionTopicEnum,
  luggageEnum,
  mealMomentEnum,
  priceRangeEnum,
  stopKindEnum,
  transferModeEnum,
  tripPaceEnum,
  type CsvEnum,
} from './enums';
export {
  COORDINATE_DECIMALS,
  LIST_SEPARATOR,
  SCHEMA_VERSION,
  type FieldFailureCode,
  type FieldFormat,
  type FieldWarningCode,
} from './formats';
export {
  ACCOMMODATION_ID,
  ARRIVAL_AIRPORT_ID,
  DEPARTURE_AIRPORT_ID,
  ID_NUMBER_DIGITS,
  PLACE_ID_PREFIX,
  RESTAURANT_ID_PREFIX,
  TRANSPORT_ID_PREFIX,
  TRIP_ANCHOR_IDS,
} from './ids';
export {
  SECTION_NAMES,
  UNVERIFIED_FIELDS_COLUMN,
  type CellIssueParams,
  type ColumnDefinition,
  type ColumnMap,
  type ColumnPresence,
  type ParsedRow,
  type RawRow,
  type SectionDefinition,
  type SectionName,
} from './sectionDefinition';
export {
  getSectionDefinition,
  SECTION_DEFINITIONS,
  type AnySectionDefinition,
  type SectionEntityByName,
} from './sectionRegistry';
export { GUIDE_SECTIONS_PER_PLACE } from './sections/guia';
export { serializeGridsAsImportText, serializeTripToGrids, type SectionGrid } from './tripTables';
export * from './v4';
