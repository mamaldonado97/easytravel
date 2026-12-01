import type { Trip } from '../../../domain/trip';
import { SECTION_NAMES, type SectionName } from '../../../schema';
import { es } from '../../../shared/i18n';
import { assembleTrip } from './assembleTrip';
import { validateBusinessRules } from './businessRules/validateBusinessRules';
import { checkTableShape } from './checkTableShape';
import { parseImportStructure } from './parseImportStructure';
import { parseStrictCsvSection, type SectionTable } from './parseStrictCsv';
import { validateReferences } from './validateReferences';
import { validateSectionRows } from './validateSectionRows';
import { createIssue, isError } from './validationIssue';
import { buildReport, type ImportValidationReport, type PipelineState } from './validationReport';

export type { ImportValidationReport, LayerStatus, LayerSummary } from './validationReport';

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
    return buildReport({ format: 'v3', kind: structure.kind, state, trip: undefined });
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
  return buildReport({ format: 'v3', kind: structure.kind, state, trip });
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
  return buildReport({ format: 'v3', kind: 'fullOutput', state, trip });
}
