import { describe, expect, it } from 'vitest';
import { buildDayTimeline } from './dayTimeline';
import {
  addDaysToIsoDate,
  countDaysBetween,
  getWeekdayOfIsoDate,
  listIsoDatesBetween,
  parseIsoDate,
  type IsoDate,
} from './isoDate';
import { getVisitOpeningStatus, isOpenAt, type OpeningHoursByDate } from './openingHours';
import { formatTimeOfDay, getMinutesSinceDate, parseTimeOfDay } from './timeOfDay';

const friday = '2026-12-11' as IsoDate;
const saturday = '2026-12-12' as IsoDate;
const sunday = '2026-12-13' as IsoDate;

describe('parseIsoDate', () => {
  it('accepts a real date', () => {
    expect(parseIsoDate('2026-12-11')).toEqual({ ok: true, value: '2026-12-11' });
  });

  it.each(['2026-02-30', '2026-13-01', '2026-1-01', '11/12/2026', ''])('rejects %s', (text) => {
    expect(parseIsoDate(text).ok).toBe(false);
  });
});

describe('date arithmetic', () => {
  it('adds days across a month boundary', () => {
    expect(addDaysToIsoDate('2026-12-31' as IsoDate, 1)).toBe('2027-01-01');
    expect(addDaysToIsoDate(friday, -1)).toBe('2026-12-10');
  });

  it('counts days between dates', () => {
    expect(countDaysBetween(friday, sunday)).toBe(2);
    expect(countDaysBetween(sunday, friday)).toBe(-2);
  });

  it('lists the dates of a range, both ends included', () => {
    expect(listIsoDatesBetween(friday, sunday)).toEqual([friday, saturday, sunday]);
    expect(listIsoDatesBetween(sunday, friday)).toEqual([]);
  });

  it('knows the day of the week', () => {
    expect(getWeekdayOfIsoDate(friday)).toBe('friday');
    expect(getWeekdayOfIsoDate(sunday)).toBe('sunday');
  });
});

describe('time of day', () => {
  it('parses 24-hour times into minutes', () => {
    expect(parseTimeOfDay('00:00')).toEqual({ ok: true, value: 0 });
    expect(parseTimeOfDay('23:59')).toEqual({ ok: true, value: 1439 });
  });

  it.each(['24:00', '9:45', '12:60', '12.30'])('rejects %s', (text) => {
    expect(parseTimeOfDay(text).ok).toBe(false);
  });

  it('formats minutes, wrapping past midnight', () => {
    expect(formatTimeOfDay(585)).toBe('09:45');
    expect(formatTimeOfDay(1475)).toBe('00:35');
    expect(formatTimeOfDay(-5)).toBe('23:55');
  });

  it('measures a moment from the start of another date', () => {
    expect(getMinutesSinceDate({ date: sunday, minutesOfDay: 60 }, saturday)).toBe(1500);
  });
});

describe('opening hours', () => {
  const barHours: OpeningHoursByDate = [
    {
      date: friday,
      hours: { kind: 'intervals', intervals: [{ startMinutes: 1140, endMinutes: 1560 }] },
    },
    { date: saturday, hours: { kind: 'closed' } },
    { date: sunday, hours: { kind: 'openAllDay' } },
  ];
  const museumHours: OpeningHoursByDate = [
    {
      date: saturday,
      hours: {
        kind: 'intervals',
        intervals: [
          { startMinutes: 600, endMinutes: 840 },
          { startMinutes: 960, endMinutes: 1140 },
        ],
      },
    },
  ];

  it('is open inside an interval and closed outside it', () => {
    expect(isOpenAt(museumHours, { date: saturday, minutesOfDay: 700 })).toBe(true);
    expect(isOpenAt(museumHours, { date: saturday, minutesOfDay: 900 })).toBe(false);
  });

  it('counts the night interval of the previous day after midnight', () => {
    expect(isOpenAt(barHours, { date: saturday, minutesOfDay: 60 })).toBe(true);
    expect(isOpenAt(barHours, { date: saturday, minutesOfDay: 180 })).toBe(false);
  });

  it('handles closed and all-day dates', () => {
    expect(isOpenAt(barHours, { date: saturday, minutesOfDay: 720 })).toBe(false);
    expect(isOpenAt(barHours, { date: sunday, minutesOfDay: 720 })).toBe(true);
  });

  it('is closed on dates without hours', () => {
    expect(isOpenAt(museumHours, { date: friday, minutesOfDay: 700 })).toBe(false);
  });

  it('requires a visit to fit in one interval', () => {
    expect(
      getVisitOpeningStatus(museumHours, { date: saturday, startMinutes: 600, endMinutes: 840 }),
    ).toBe('open');
    expect(
      getVisitOpeningStatus(museumHours, { date: saturday, startMinutes: 800, endMinutes: 1000 }),
    ).toBe('outsideOpeningHours');
  });

  it('accepts visits that run past midnight inside a night interval', () => {
    expect(
      getVisitOpeningStatus(barHours, { date: friday, startMinutes: 1380, endMinutes: 1500 }),
    ).toBe('open');
  });

  it('reports closed days, all-day openings and unknown dates', () => {
    expect(
      getVisitOpeningStatus(barHours, { date: saturday, startMinutes: 600, endMinutes: 660 }),
    ).toBe('closedAllDay');
    expect(getVisitOpeningStatus(barHours, { date: sunday, startMinutes: 0, endMinutes: 60 })).toBe(
      'open',
    );
    expect(
      getVisitOpeningStatus(museumHours, { date: sunday, startMinutes: 0, endMinutes: 60 }),
    ).toBe('unknownDate');
  });
});

describe('buildDayTimeline', () => {
  const stop = (startTime: number, durationMinutes: number, transferMinutes: number) => ({
    startTime,
    durationMinutes,
    transferMinutes,
  });

  it('computes the earliest start from the previous stop and its transfer', () => {
    const [first, second] = buildDayTimeline([stop(540, 30, 15), stop(585, 20, 0)]);
    expect(first?.earliestStartMinutes).toBeUndefined();
    expect(second?.earliestStartMinutes).toBe(585);
    expect(second?.endMinutes).toBe(605);
  });

  it('moves early-morning stops after a late one to the next day', () => {
    const [, second, third] = buildDayTimeline([
      stop(1435, 20, 20),
      stop(35, 0, 0),
      stop(60, 10, 0),
    ]);
    expect(second?.startMinutes).toBe(1475);
    expect(third?.startMinutes).toBe(1500);
  });

  it('does not treat a daytime stop out of order as after midnight', () => {
    const [, second] = buildDayTimeline([stop(720, 30, 0), stop(700, 30, 0)]);
    expect(second?.startMinutes).toBe(700);
    expect(second?.earliestStartMinutes).toBe(750);
  });
});
