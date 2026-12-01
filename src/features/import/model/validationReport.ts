import type { Trip } from '../../../domain/trip';
import { sortIssues } from './sortIssues';
import {
  getIssueLayer,
  isError,
  VALIDATION_LAYERS,
  type ValidationIssue,
  type ValidationLayer,
} from './validationIssue';

/** A whole answer to validate as a trip, or a correction with only some of its parts. */
export type ImportTextKind = 'fullOutput' | 'correction';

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

export function buildReport(params: {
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

/**
 * The report as the traveller sees it: only what blocks saving. Warnings are
 * left out on purpose; a general reminder to review the trip replaces them.
 */
export function hideWarnings(report: ImportValidationReport): ImportValidationReport {
  return {
    ...report,
    issues: report.issues.filter(isError),
    layers: report.layers.map((layer) => ({
      ...layer,
      warningCount: 0,
      status: layer.status === 'passedWithWarnings' ? 'passed' : layer.status,
    })),
  };
}
