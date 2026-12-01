import { describe, expect, it } from 'vitest';
import {
  canIssueArise,
  ISSUE_CODE_DEFINITIONS,
  VALIDATION_ISSUE_CODES,
  validatePlanText,
  validatePlanValue,
  type ImportValidationReport,
} from '../src/features/import';
import { INVALID_V4_FIXTURES, type V4FixtureInput } from './fixtures/invalidV4Fixtures';
import { loadV4GuideEntries, loadV4Plan, loadV4Request } from './fixtures/v4Fixture';

function validate(input: V4FixtureInput): ImportValidationReport {
  const request = loadV4Request();
  return 'text' in input
    ? validatePlanText({ request, text: input.text })
    : validatePlanValue({ request, plan: input.plan, guide: input.guide });
}

describe('invalid v4 fixtures', () => {
  it('cover every issue code the v4 format can raise', () => {
    const v4Codes = VALIDATION_ISSUE_CODES.filter((code) => canIssueArise(code, 'v4'));
    expect(Object.keys(INVALID_V4_FIXTURES).sort()).toEqual(v4Codes.sort());
  });

  describe.each(Object.entries(INVALID_V4_FIXTURES))('%s', (code, fixture) => {
    const report = validate(fixture.build({ plan: loadV4Plan(), guide: loadV4GuideEntries() }));
    const { severity } = ISSUE_CODE_DEFINITIONS[code as keyof typeof ISSUE_CODE_DEFINITIONS];
    const otherIssues = report.issues.filter(
      (issue) => !(fixture.accompanyingWarnings ?? []).includes(issue.code),
    );

    it(`raises only ${code} when ${fixture.description}`, () => {
      expect(otherIssues.map((issue) => issue.code)).toEqual([code]);
    });

    it('locates it at the expected JSON path or line', () => {
      const [issue] = otherIssues;
      expect({ path: issue?.path, lineNumber: issue?.lineNumber }).toEqual({
        path: fixture.expectedPath,
        lineNumber: fixture.expectedLineNumber,
      });
    });

    it(severity === 'error' ? 'blocks saving the trip' : 'still allows saving the trip', () => {
      expect(report.canCreateSheet).toBe(severity === 'warning');
    });

    it('has a readable message', () => {
      expect(otherIssues[0]?.message.length).toBeGreaterThan(10);
    });
  });
});
