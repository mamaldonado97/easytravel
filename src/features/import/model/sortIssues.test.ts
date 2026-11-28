import { describe, expect, it } from 'vitest';
import { sortIssues } from './sortIssues';
import { createIssue } from './validationIssue';

describe('sortIssues', () => {
  it('orders issues without section, row or column before located ones', () => {
    const located = createIssue({
      code: 'INVALID_URL',
      section: 'lugares',
      rowNumber: 1,
      column: 'fuente',
      message: 'located',
    });
    const sectionOnly = createIssue({
      code: 'ID_SEQUENCE_GAP',
      section: 'lugares',
      message: 'section',
    });
    const rowWithoutColumn = createIssue({
      code: 'TRIP_DATES_INCONSISTENT',
      section: 'lugares',
      rowNumber: 1,
      message: 'row',
    });
    const global = createIssue({ code: 'MISSING_END_MARKER', message: 'global' });
    expect(
      sortIssues([located, rowWithoutColumn, sectionOnly, global]).map((issue) => issue.message),
    ).toEqual(['global', 'section', 'row', 'located']);
  });
});
