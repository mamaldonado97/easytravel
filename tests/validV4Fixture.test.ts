import { describe, expect, it } from 'vitest';
import { formatTimeOfDay } from '../src/domain/schedule';
import {
  buildTripDocumentText,
  parseStoredTrip,
  validatePlanText,
  validatePlanValue,
} from '../src/features/import';
import {
  loadV4GuideEntries,
  loadV4Plan,
  loadV4Request,
  loadV4RequestValue,
} from './fixtures/v4Fixture';

describe('valid Lisbon fixture', () => {
  const report = validatePlanValue({ request: loadV4Request(), plan: loadV4Plan() });

  it('passes every layer without issues', () => {
    expect(report.issues).toEqual([]);
    expect(report.layers.map((layer) => [layer.layer, layer.status])).toEqual([
      ['structure', 'passed'],
      ['types', 'passed'],
      ['references', 'passed'],
      ['businessRules', 'passed'],
    ]);
    expect(report.canCreateSheet).toBe(true);
  });

  it('chains the stops without a time after the previous one and its transfer', () => {
    const saturday = report.trip?.itinerary.filter((stop) => stop.date === '2026-12-12') ?? [];
    expect(
      saturday
        .slice(0, 3)
        .map((stop) => [
          stop.title,
          formatTimeOfDay(stop.startTime),
          formatTimeOfDay(stop.endTime),
        ]),
    ).toEqual([
      ['Desayuno en Martim Moniz', '09:00', '09:30'],
      ['Miradouro da Senhora do Monte', '09:45', '10:05'],
      ['Graça', '10:12', '10:32'],
    ]);
    // The arrival takes the flight's time and rolls past midnight into the accommodation.
    expect(
      report.trip?.itinerary.slice(0, 2).map((stop) => formatTimeOfDay(stop.startTime)),
    ).toEqual(['23:55', '00:35']);
  });

  it('keeps the whole derived itinerary as it was checked against the v3 fixture', () => {
    // When this was written, every day number, order, start and end time matched the v3 fixture.
    expect(
      report.trip?.itinerary.map((stop) => [
        stop.dayNumber,
        stop.order,
        formatTimeOfDay(stop.startTime),
        formatTimeOfDay(stop.endTime),
        stop.refId,
        stop.transferToNext.distanceMeters,
      ]),
    ).toMatchSnapshot();
  });

  it('calculates what the AI no longer writes', () => {
    const trip = report.trip;
    expect(trip?.meta.schemaVersion).toBe('4');
    expect(trip?.days.map((day) => day.weekday)).toEqual(['friday', 'saturday', 'sunday']);
    expect(trip?.places[0]?.googleMapsUrl).toBe(
      'https://www.google.com/maps/search/?api=1&query=38.719209,-9.132777',
    );
    expect(trip?.places[0]?.verifiedOn).toBe('2026-11-28');
    expect(trip?.overview.travel).toMatchObject({ mode: 'flight', airportBufferMinutes: 90 });
    const [firstDay] = trip?.days ?? [];
    // Published times for Lisbon that day: 07:42 and 17:13.
    expect(firstDay?.sunrise).toBeGreaterThanOrEqual(7 * 60 + 40);
    expect(firstDay?.sunset).toBeLessThanOrEqual(17 * 60 + 16);
    expect(trip?.itinerary.at(-1)?.transferToNext.mode).toBe('none');
  });

  it('has no guide until one is added', () => {
    expect(report.trip?.guideSections).toEqual([]);
  });

  it('accepts the guide and gives it the fixed titles in order', () => {
    const withGuide = validatePlanValue({
      request: loadV4Request(),
      plan: loadV4Plan(),
      guide: loadV4GuideEntries(),
    });
    expect(withGuide.issues).toEqual([]);
    expect(withGuide.trip?.guideSections).toHaveLength(70);
    expect(withGuide.trip?.guideSections.slice(0, 5).map((section) => section.topic)).toEqual([
      'whatYouSee',
      'history',
      'lookCloser',
      'curiosity',
      'guideTip',
    ]);
  });

  it('finds the JSON inside a code block with text around it', () => {
    const text = `Aquí tienes el plan:\n\`\`\`json\n${JSON.stringify(loadV4Plan(), null, 2)}\n\`\`\`\n¡Buen viaje!`;
    expect(validatePlanText({ request: loadV4Request(), text }).issues).toEqual([]);
  });

  it('is read back from the saved document', () => {
    const sourceText = buildTripDocumentText({
      request: loadV4RequestValue(),
      plan: loadV4Plan(),
      guide: loadV4GuideEntries(),
    });
    expect(parseStoredTrip(sourceText)?.itinerary).toHaveLength(23);
    expect(parseStoredTrip(sourceText)?.guideSections).toHaveLength(70);
    expect(parseStoredTrip('{"formato":"otro"}')).toBeUndefined();
    expect(parseStoredTrip('{ no es json')).toBeUndefined();
    expect(parseStoredTrip('===INICIO_SALIDA v3===')).toBeUndefined();
  });

  it('cannot be read back when the saved form is no longer valid', () => {
    const sourceText = buildTripDocumentText({
      request: { ...loadV4RequestValue(), viajeros: 0 },
      plan: loadV4Plan(),
    });
    expect(parseStoredTrip(sourceText)).toBeUndefined();
  });
});
