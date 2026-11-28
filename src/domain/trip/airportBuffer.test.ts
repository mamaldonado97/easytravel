import { describe, expect, it } from 'vitest';
import { getRequiredAirportBufferMinutes } from './airportBuffer';

describe('getRequiredAirportBufferMinutes', () => {
  it('asks for 90 minutes with carry-on only and 120 with a checked bag', () => {
    expect(getRequiredAirportBufferMinutes('carryOnOnly')).toBe(90);
    expect(getRequiredAirportBufferMinutes('checkedBag')).toBe(120);
  });
});
