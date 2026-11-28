import { SECTION_NAMES } from '../../../schema';
import { es } from '../../../shared/i18n';
import { sortIssues } from './sortIssues';
import { isError, type ValidationIssue } from './validationIssue';

const labels = es.importValidation.correctionRequest;

function describeLocation(issue: ValidationIssue): string {
  const parts = [
    issue.section === undefined ? undefined : `${labels.sectionLabel} ${issue.section}`,
    issue.rowNumber === undefined ? undefined : `${labels.rowLabel} ${String(issue.rowNumber)}`,
    issue.column === undefined ? undefined : `${labels.columnLabel} ${issue.column}`,
    issue.rowNumber === undefined && issue.lineNumber !== undefined
      ? `${labels.lineLabel} ${String(issue.lineNumber)}`
      : undefined,
  ];
  return parts.filter((part) => part !== undefined).join(' · ');
}

function describeIssue(issue: ValidationIssue, position: number): string {
  const location = describeLocation(issue);
  const parts = [
    `${String(position)}.${location === '' ? '' : ` [${location}]`} ${issue.message}`,
    issue.receivedValue === undefined
      ? undefined
      : `${labels.receivedLabel}: "${issue.receivedValue}"`,
    issue.expectedDescription === undefined
      ? undefined
      : `${labels.expectedLabel}: ${issue.expectedDescription}`,
  ];
  return parts.filter((part) => part !== undefined).join(' — ');
}

/**
 * Text for the "Copiar corrección para la IA" button: every error with its
 * location, received and expected value, and the request to return only the
 * affected sections. Warnings are left out: they never block the import.
 */
export function buildAiCorrectionMessage(issues: readonly ValidationIssue[]): string {
  const errors = sortIssues(issues.filter(isError));
  const affectedSections = SECTION_NAMES.filter((sectionName) =>
    errors.some((issue) => issue.section === sectionName),
  );
  return [
    labels.intro(errors.length),
    '',
    ...errors.map((issue, index) => describeIssue(issue, index + 1)),
    '',
    ...(affectedSections.length > 0 ? [labels.affectedSections(affectedSections)] : []),
    labels.closing,
  ].join('\n');
}
