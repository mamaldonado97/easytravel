import { describe, expect, it } from 'vitest';
import { calculateStraightLineMeters, estimateTransferDistanceMeters } from './walkingDistance';

const PRACA_DO_COMERCIO = { latitude: 38.707283, longitude: -9.136361 };
const CASTELO_DE_SAO_JORGE = { latitude: 38.713909, longitude: -9.133476 };

describe('transfer distances', () => {
  it('measures the straight line between two points', () => {
    // About 780 m between the square and the castle.
    expect(calculateStraightLineMeters(PRACA_DO_COMERCIO, CASTELO_DE_SAO_JORGE)).toBeCloseTo(
      780,
      -1,
    );
  });

  it('is zero for the same point', () => {
    expect(estimateTransferDistanceMeters(PRACA_DO_COMERCIO, PRACA_DO_COMERCIO)).toBe(0);
  });

  it('adds the street detour and rounds to tens of metres', () => {
    const estimate = estimateTransferDistanceMeters(PRACA_DO_COMERCIO, CASTELO_DE_SAO_JORGE);
    expect(estimate % 10).toBe(0);
    expect(estimate).toBeGreaterThan(1000);
    expect(estimate).toBeLessThan(1100);
  });
});
