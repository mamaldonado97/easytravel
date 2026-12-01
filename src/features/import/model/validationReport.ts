import type { Trip } from '../../../domain/trip';
import type { ImportTextKind } from './parseImportStructure';
import { sortIssues } from './sortIssues';
import {
  canIssueArise,
  getIssueLayer,
  isError,
  VALIDATION_ISSUE_CODES,
  VALIDATION_LAYERS,
  type ImportFormat,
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
  readonly format: ImportFormat;
  readonly kind: ImportTextKind;
  /** Only the layers the format has: the v4 JSON has no CSV layer. */
  readonly layers: readonly LayerSummary[];
  /** Errors first, then by section, row and column. */
  readonly issues: readonly ValidationIssue[];
  /** The parsed trip, present only when there are no errors. */
  readonly trip: Trip | undefined;
  readonly canCreateSheet: boolean;
}

/** What a validation run has found so far, and which layers it got to run. */
export interface PipelineState {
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

function listLayersOfFormat(format: ImportFormat): ValidationLayer[] {
  return VALIDATION_LAYERS.filter((layer) =>
    VALIDATION_ISSUE_CODES.some(
      (code) => getIssueLayer(code) === layer && canIssueArise(code, format),
    ),
  );
}

export function buildReport(params: {
  readonly format: ImportFormat;
  readonly kind: ImportTextKind;
  readonly state: PipelineState;
  readonly trip: Trip | undefined;
}): ImportValidationReport {
  const hasErrors = params.state.issues.some(isError);
  const trip = hasErrors ? undefined : params.trip;
  return {
    format: params.format,
    kind: params.kind,
    layers: listLayersOfFormat(params.format).map((layer) => summarizeLayer(params.state, layer)),
    issues: sortIssues(params.state.issues),
    trip,
    canCreateSheet: params.kind === 'fullOutput' && trip !== undefined,
  };
}
