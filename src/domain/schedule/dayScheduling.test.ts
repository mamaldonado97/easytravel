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

  it('waits for the place to open before a stop without a fixed time', () => {
    const opensAtTen = [{ startMinutes: 600, endMinutes: 1080 }];
    const result = scheduleDayStops([
      stop({ fixedStartTime: 510, durationMinutes: 20, transferMinutes: 10 }),
      stop({ openingIntervals: opensAtTen }),
    ]);
    expect(result).toEqual({ ok: true, value: [510, 600] });
  });

  it('moves on to the next interval when the visit does not fit before the break', () => {
    const splitDay = [
      { startMinutes: 600, endMinutes: 630 },
      { startMinutes: 900, endMinutes: 1200 },
    ];
    expect(
      scheduleDayStops([
        stop({ fixedStartTime: 600, transferMinutes: 0 }),
        stop({ openingIntervals: splitDay }),
      ]),
    ).toEqual({ ok: true, value: [600, 900] });
  });

  it('leaves the stop where it is when nothing fits, for the opening rule to report', () => {
    const closed = scheduleDayStops([
      stop({ fixedStartTime: NINE }),
      stop({ openingIntervals: [] }),
    ]);
    expect(closed).toEqual({ ok: true, value: [540, 610] });
  });

  it('keeps a fixed time even if the place is not open yet', () => {
    const result = scheduleDayStops([
      stop({ fixedStartTime: NINE, openingIntervals: [{ startMinutes: 600, endMinutes: 1080 }] }),
    ]);
    expect(result).toEqual({ ok: true, value: [540] });
  });

  it('moves a flexible fixed time back when the previous stop ends later', () => {
    const result = scheduleDayStops([
      stop({ fixedStartTime: NINE }),
      stop({ fixedStartTime: 560, isFixedTimeFlexible: true }),
    ]);
    expect(result).toEqual({ ok: true, value: [540, 610] });
  });
});
