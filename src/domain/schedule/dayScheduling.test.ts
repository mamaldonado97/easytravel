import { describe, expect, it } from 'vitest';
import { scheduleDayStops, type PlannedStopTiming } from './dayScheduling';

const NINE = 9 * 60;

function stop(timing: Partial<PlannedStopTiming>): PlannedStopTiming {
  return { fixedStartTime: undefined, durationMinutes: 60, transferMinutes: 10, ...timing };
}

describe('scheduleDayStops', () => {
  it('chains stops without a fixed time after the previous one and its transfer', () => {
    const result = scheduleDayStops([stop({ fixedStartTime: NINE }), stop({}), stop({})]);
    expect(result).toEqual({ ok: true, value: [540, 610, 680] });
  });

  it('keeps a later fixed time, leaving free time before it', () => {
    const result = scheduleDayStops([
      stop({ fixedStartTime: NINE }),
      stop({ fixedStartTime: 720 }),
    ]);
    expect(result).toEqual({ ok: true, value: [540, 720] });
  });

  it('keeps an earlier fixed time as it is for the chaining rule to report', () => {
    const result = scheduleDayStops([
      stop({ fixedStartTime: NINE }),
      stop({ fixedStartTime: 560 }),
    ]);
    expect(result).toEqual({ ok: true, value: [540, 560] });
  });

  it('rolls past midnight, also when a fixed time comes after it', () => {
    const lateArrival = stop({
      fixedStartTime: 23 * 60 + 55,
      durationMinutes: 15,
      transferMinutes: 25,
    });
    expect(scheduleDayStops([lateArrival, stop({})])).toEqual({ ok: true, value: [1435, 35] });
    expect(scheduleDayStops([lateArrival, stop({ fixedStartTime: 40 })])).toEqual({
      ok: true,
      value: [1435, 40],
    });
  });

  it('needs a fixed time on the first stop', () => {
    expect(scheduleDayStops([stop({})])).toEqual({ ok: false, error: 'firstStopWithoutTime' });
  });

  it('schedules an empty day as no stops', () => {
    expect(scheduleDayStops([])).toEqual({ ok: true, value: [] });
  });
});
