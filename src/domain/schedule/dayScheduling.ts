import { fail, succeed, type Result } from '../../shared/lib';
import { MINUTES_PER_DAY, type MinutesOfDay } from './timeOfDay';

/** A stop as the AI plans it: a duration, the transfer after it and, only when it matters, a fixed time. */
export interface PlannedStopTiming {
  readonly fixedStartTime: MinutesOfDay | undefined;
  readonly durationMinutes: number;
  readonly transferMinutes: number;
}

// A fixed time more than half a day before the running time is read as after midnight
// (a night out ending at 00:30), not as a jump back in time.
const HALF_DAY_MINUTES = MINUTES_PER_DAY / 2;

function placeOnRunningAxis(fixedStartTime: MinutesOfDay, earliestStart: number): number {
  let axisStart = fixedStartTime + Math.floor(earliestStart / MINUTES_PER_DAY) * MINUTES_PER_DAY;
  if (axisStart < earliestStart - HALF_DAY_MINUTES) {
    axisStart += MINUTES_PER_DAY;
  }
  return axisStart;
}

/**
 * Start time of every stop of a day. A stop with a fixed time starts then;
 * any other starts when the previous one ends plus its transfer. A fixed time
 * earlier than that is kept as it is, so the chaining rule can report it.
 * The first stop needs a fixed time, since nothing comes before it.
 */
export function scheduleDayStops(
  stops: readonly PlannedStopTiming[],
): Result<MinutesOfDay[], 'firstStopWithoutTime'> {
  const startTimes: MinutesOfDay[] = [];
  let earliestStart: number | undefined;
  for (const stop of stops) {
    let axisStart: number;
    if (stop.fixedStartTime !== undefined) {
      axisStart =
        earliestStart === undefined
          ? stop.fixedStartTime
          : placeOnRunningAxis(stop.fixedStartTime, earliestStart);
    } else if (earliestStart === undefined) {
      return fail('firstStopWithoutTime');
    } else {
      axisStart = earliestStart;
    }
    startTimes.push(axisStart % MINUTES_PER_DAY);
    earliestStart = axisStart + stop.durationMinutes + stop.transferMinutes;
  }
  return succeed(startTimes);
}
