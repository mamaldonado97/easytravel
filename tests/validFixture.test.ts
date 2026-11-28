import { describe, expect, it } from 'vitest';
import { validateImportText } from '../src/features/import';
import { loadFixture, VALID_LISBON_FIXTURE } from './fixtures/loadFixture';

describe('valid Lisbon fixture', () => {
  const report = validateImportText(loadFixture(VALID_LISBON_FIXTURE));

  it('passes every layer without issues', () => {
    expect(report.issues).toEqual([]);
    expect(report.layers.map((layer) => layer.status)).toEqual([
      'passed',
      'passed',
      'passed',
      'passed',
      'passed',
    ]);
  });

  it('produces a trip ready to become a Google Sheet', () => {
    expect(report.canCreateSheet).toBe(true);
    expect(report.trip?.overview.destination).toBe('Lisboa');
    expect(report.trip?.places).toHaveLength(20);
    expect(report.trip?.restaurants).toHaveLength(18);
    expect(report.trip?.guideSections).toHaveLength(70);
    expect(report.trip?.itinerary).toHaveLength(23);
  });
});
