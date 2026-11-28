import { getSectionDefinition, SECTION_NAMES } from '../../../schema';
import type { ValidationIssue } from './validationIssue';

const SEVERITY_RANK = { error: 0, warning: 1 } as const;
const NOT_APPLICABLE_RANK = -1;

function getSectionRank(issue: ValidationIssue): number {
  return issue.section === undefined ? NOT_APPLICABLE_RANK : SECTION_NAMES.indexOf(issue.section);
}

function getColumnRank(issue: ValidationIssue): number {
  if (issue.section === undefined || issue.column === undefined) {
    return NOT_APPLICABLE_RANK;
  }
  return getSectionDefinition(issue.section).columnNames.indexOf(issue.column);
}

/** Errors before warnings; then by section order, row and column. Equal issues keep their order. */
export function sortIssues(issues: readonly ValidationIssue[]): ValidationIssue[] {
  return [...issues].sort(
    (first, second) =>
      SEVERITY_RANK[first.severity] - SEVERITY_RANK[second.severity] ||
      getSectionRank(first) - getSectionRank(second) ||
      (first.rowNumber ?? NOT_APPLICABLE_RANK) - (second.rowNumber ?? NOT_APPLICABLE_RANK) ||
      getColumnRank(first) - getColumnRank(second),
  );
}
