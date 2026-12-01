import { describe, expect, it } from 'vitest';
import { formatClockTime, formatTimeSpan } from './formatters';

const MINUTES_PER_HOUR = 60;

describe('formatClockTime', () => {
  it('writes the hour without a leading zero', () => {
    expect(formatClockTime(9 * MINUTES_PER_HOUR)).toBe('9:00');
    expect(formatClockTime(22 * MINUTES_PER_HOUR + 45)).toBe('22:45');
  });

  it('wraps times past midnight of the next day', () => {
    expect(formatClockTime(24 * MINUTES_PER_HOUR + 35)).toBe('0:35');
  });
});

describe('formatTimeSpan', () => {
  it('joins start and end with "a", not a dash', () => {
    expect(formatTimeSpan(9 * MINUTES_PER_HOUR, 22 * MINUTES_PER_HOUR + 45)).toBe('9:00 a 22:45');
  });
});
