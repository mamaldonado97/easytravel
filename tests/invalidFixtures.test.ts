import { describe, expect, it } from 'vitest';
import {
  canIssueArise,
  ISSUE_CODE_DEFINITIONS,
  VALIDATION_ISSUE_CODES,
  validateImportText,
} from '../src/features/import';
import { INVALID_FIXTURES } from './fixtures/invalidFixtures';
import { loadFixture, VALID_LISBON_FIXTURE } from './fixtures/loadFixture';

const validText = loadFixture(VALID_LISBON_FIXTURE);

describe('invalid fixtures', () => {
  it('cover every issue code the v3 format can raise', () => {
    const v3Codes = VALIDATION_ISSUE_CODES.filter((code) => canIssueArise(code, 'v3'));
    expect(Object.keys(INVALID_FIXTURES).sort()).toEqual(v3Codes.sort());
  });

  describe.each(Object.entries(INVALID_FIXTURES))('%s', (code, fixture) => {
    const report = validateImportText(fixture.build(validText));
    const { severity } = ISSUE_CODE_DEFINITIONS[code as keyof typeof ISSUE_CODE_DEFINITIONS];
    const otherIssues = report.issues.filter(
      (issue) => !(fixture.accompanyingWarnings ?? []).includes(issue.code),
    );

    it(`raises only ${code} when ${fixture.description}`, () => {
      expect(otherIssues.map((issue) => issue.code)).toEqual([code]);
    });

    it('locates it in the expected section, row and column', () => {
      const [issue] = otherIssues;
      expect({
        section: issue?.section,
        rowNumber: issue?.rowNumber,
        column: issue?.column,
      }).toEqual({
        section: undefined,
        rowNumber: undefined,
        column: undefined,
        ...fixture.expectedLocation,
      });
    });

    it(
      severity === 'error' ? 'blocks creating the Sheet' : 'still allows creating the Sheet',
      () => {
        expect(report.canCreateSheet).toBe(severity === 'warning');
      },
    );

    it('has a readable message', () => {
      expect(otherIssues[0]?.message.length).toBeGreaterThan(10);
    });
  });
});
