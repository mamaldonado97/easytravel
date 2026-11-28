import type { Trip } from '../../../domain/trip';
import { SECTION_NAMES, type SectionName } from '../../../schema';
import { es } from '../../../shared/i18n';
import { assembleTrip } from './assembleTrip';
import { validateBusinessRules } from './businessRules/validateBusinessRules';
import { checkTableShape } from './checkTableShape';
import { parseImportStructure, type ImportTextKind } from './parseImportStructure';
import { parseStrictCsvSection, type SectionTable } from './parseStrictCsv';
import { sortIssues } from './sortIssues';
import { validateReferences } from './validateReferences';
import { validateSectionRows } from './validateSectionRows';
import {
  createIssue,
  getIssueLayer,
  isError,
  VALIDATION_LAYERS,
  type ValidationIssue,
  type ValidationLayer,
} from './validationIssue';

export type LayerStatus = 'passed' | 'passedWithWarnings' | 'failed' | 'skipped';

export interface LayerSummary {
  readonly layer: ValidationLayer;
  readonly status: LayerStatus;
  readonly errorCount: number;
  readonly warningCount: number;
}

export interface ImportValidationReport {
  readonly kind: ImportTextKind;
  readonly layers: readonly LayerSummary[];
  /** Errors first, then by section, row and column. */
  readonly issues: readonly ValidationIssue[];
  /** The parsed trip, present only when there are no errors. */
  readonly trip: Trip | undefined;
  readonly canCreateSheet: boolean;
}

interface PipelineState {
  readonly issues: ValidationIssue[];
  readonly layersRun: Set<ValidationLayer>;
}

function summarizeLayer(state: PipelineState, layer: ValidationLayer): LayerSummary {
  const layerIssues = state.issues.filter((issue) => getIssueLayer(issue.code) === layer);
  const errorCount = layerIssues.filter(isError).length;
  const warningCount = layerIssues.length - errorCount;
  const ranStatus = warningCount > 0 ? 'passedWithWarnings' : 'passed';
  const status: LayerStatus = !state.layersRun.has(layer)
    ? 'skipped'
    : errorCount > 0
      ? 'failed'
      : ranStatus;
  return { layer, status, errorCount, warningCount };
}

function buildReport(params: {
  readonly kind: ImportTextKind;
  readonly state: PipelineState;
  readonly trip: Trip | undefined;
}): ImportValidationReport {
  const hasErrors = params.state.issues.some(isError);
  const trip = hasErrors ? undefined : params.trip;
  return {
    kind: params.kind,
    layers: VALIDATION_LAYERS.map((layer) => summarizeLayer(params.state, layer)),
    issues: sortIssues(params.state.issues),
    trip,
    canCreateSheet: params.kind === 'fullOutput' && trip !== undefined,
  };
}

function runShapeAndTypeLayers(state: PipelineState, tables: readonly SectionTable[]) {
  state.layersRun.add('csv');
  const entitiesBySection = new Map<SectionName, readonly unknown[]>();
  const tablesWithValidShape = tables.filter((table) => {
    const shapeIssues = checkTableShape(table);
    state.issues.push(...shapeIssues);
    return !shapeIssues.some(isError);
  });
  if (tablesWithValidShape.length > 0) {
    state.layersRun.add('types');
  }
  for (const table of tablesWithValidShape) {
    const rowsResult = validateSectionRows(table);
    state.issues.push(...rowsResult.issues);
    entitiesBySection.set(table.sectionName, rowsResult.entities);
  }
  return entitiesBySection;
}

/** Layers 4 and 5 need every section; they run only when the first three found no errors. */
function runCrossSectionLayers(state: PipelineState, trip: Trip | undefined): Trip | undefined {
  if (trip === undefined || state.issues.some(isError)) {
    return undefined;
  }
  state.layersRun.add('references');
  const referenceIssues = validateReferences(trip);
  state.issues.push(...referenceIssues);
  if (referenceIssues.some(isError)) {
    return trip;
  }
  state.layersRun.add('businessRules');
  state.issues.push(...validateBusinessRules(trip));
  return trip;
}

/**
 * Validates pasted prompt output through the five layers. A correction text
 * (only some sections) goes through the first three; the full set is checked
 * once it is merged into the draft.
 */
export function validateImportText(text: string): ImportValidationReport {
  const structure = parseImportStructure(text);
  const state: PipelineState = { issues: [...structure.issues], layersRun: new Set(['structure']) };
  if (structure.hasUnsupportedVersion) {
    return buildReport({ kind: structure.kind, state, trip: undefined });
  }
  const tables: SectionTable[] = [];
  for (const block of structure.blocks) {
    const csv = parseStrictCsvSection(block);
    state.issues.push(...csv.issues);
    if (csv.table !== undefined) {
      tables.push(csv.table);
    }
  }
  const entitiesBySection = runShapeAndTypeLayers(state, tables);
  const trip =
    structure.kind === 'fullOutput'
      ? runCrossSectionLayers(state, assembleTrip(entitiesBySection))
      : undefined;
  return buildReport({ kind: structure.kind, state, trip });
}

/**
 * Validates the ten tabs read from a Google Sheet exactly as an import is
 * validated, from the table shape onwards.
 */
export function validateSectionTables(tables: readonly SectionTable[]): ImportValidationReport {
  const presentSections = new Set(tables.map((table) => table.sectionName));
  const missingSectionIssues = SECTION_NAMES.filter((name) => !presentSections.has(name)).map(
    (sectionName) =>
      createIssue({
        code: 'MISSING_SECTION',
        section: sectionName,
        message: es.importValidation.messages.missingSection(sectionName),
      }),
  );
  const state: PipelineState = { issues: missingSectionIssues, layersRun: new Set(['structure']) };
  const entitiesBySection = runShapeAndTypeLayers(state, tables);
  const trip = runCrossSectionLayers(state, assembleTrip(entitiesBySection));
  return buildReport({ kind: 'fullOutput', state, trip });
}
