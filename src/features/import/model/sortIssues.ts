import { SECTION_NAMES } from '../../../schema';
import type { ValidationIssue } from './validationIssue';

const SEVERITY_RANK = { error: 0, warning: 1 } as const;
const NOT_APPLICABLE_RANK = -1;

type PathSegment = string | number;

function getSectionRank(issue: ValidationIssue): number {
  return issue.section === undefined ? NOT_APPLICABLE_RANK : SECTION_NAMES.indexOf(issue.section);
}

function compareSegments(first: PathSegment, second: PathSegment): number {
  if (typeof first === 'number' && typeof second === 'number') {
    return first - second;
  }
  return String(first).localeCompare(String(second));
}

/** Shorter paths (the whole list) first, then position by position, list indexes numerically. */
function comparePaths(
  first: readonly PathSegment[] = [],
  second: readonly PathSegment[] = [],
): number {
  for (let index = 0; index < Math.min(first.length, second.length); index += 1) {
    const difference = compareSegments(first[index] ?? '', second[index] ?? '');
    if (difference !== 0) {
      return difference;
    }
  }
  return first.length - second.length;
}

/** Errors before warnings; then by part of the trip and by place in the JSON. Equal issues keep their order. */
export function sortIssues(issues: readonly ValidationIssue[]): ValidationIssue[] {
  return [...issues].sort(
    (first, second) =>
      SEVERITY_RANK[first.severity] - SEVERITY_RANK[second.severity] ||
      getSectionRank(first) - getSectionRank(second) ||
      comparePaths(first.path, second.path),
  );
}
