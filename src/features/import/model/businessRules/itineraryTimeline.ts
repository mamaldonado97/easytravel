import { buildDayTimeline, type TimelineEntry } from '../../../../domain/schedule';
import type { ItineraryStop } from '../../../../domain/trip';

/** An itinerary stop together with its row in the CSV, shaped for the day timeline. */
export interface RowedStop {
  readonly stop: ItineraryStop;
  readonly rowNumber: number;
  readonly startTime: number;
  readonly durationMinutes: number;
  readonly transferMinutes: number;
}

export type RowedTimelineEntry = TimelineEntry<RowedStop>;

/** Groups the itinerary by `dia`, keeping row order, and lays each day on a continuous timeline. */
export function buildItineraryTimelines(
  itinerary: readonly ItineraryStop[],
): RowedTimelineEntry[][] {
  const stopsByDay = new Map<number, RowedStop[]>();
  itinerary.forEach((stop, index) => {
    const rowedStop: RowedStop = {
      stop,
      rowNumber: index + 1,
      startTime: stop.startTime,
      durationMinutes: stop.durationMinutes,
      transferMinutes: stop.transferToNext.minutes,
    };
    const dayStops = stopsByDay.get(stop.dayNumber) ?? [];
    dayStops.push(rowedStop);
    stopsByDay.set(stop.dayNumber, dayStops);
  });
  return [...stopsByDay.values()].map((dayStops) => buildDayTimeline(dayStops));
}
