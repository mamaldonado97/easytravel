import { describe, expect, it } from 'vitest';
import {
  buildTripDocumentText,
  parseStoredTrip,
  validateImportText,
  validatePlanText,
  validatePlanValue,
} from '../src/features/import';
import { loadFixture, VALID_LISBON_FIXTURE } from './fixtures/loadFixture';
import {
  loadV4GuideEntries,
  loadV4Plan,
  loadV4Request,
  loadV4RequestValue,
} from './fixtures/v4Fixture';

const v3Trip = validateImportText(loadFixture(VALID_LISBON_FIXTURE)).trip;

describe('valid Lisbon fixture in v4', () => {
  const report = validatePlanValue({ request: loadV4Request(), plan: loadV4Plan() });

  it('passes every layer without issues', () => {
    expect(report.issues).toEqual([]);
    expect(report.format).toBe('v4');
    expect(report.layers.map((layer) => [layer.layer, layer.status])).toEqual([
      ['structure', 'passed'],
      ['types', 'passed'],
      ['references', 'passed'],
      ['businessRules', 'passed'],
    ]);
    expect(report.canCreateSheet).toBe(true);
  });

  it('derives the same itinerary as the v3 fixture, times and order included', () => {
    const stopTimes = (trip: typeof v3Trip) =>
      trip?.itinerary.map((stop) => [
        stop.dayNumber,
        stop.order,
        stop.startTime,
        stop.endTime,
        stop.refId,
      ]);
    expect(stopTimes(report.trip)).toEqual(stopTimes(v3Trip));
  });

  it('calculates what the AI no longer writes', () => {
    expect(report.trip?.meta.schemaVersion).toBe('4');
    expect(report.trip?.days.map((day) => day.weekday)).toEqual(
      v3Trip?.days.map((day) => day.weekday),
    );
    expect(report.trip?.places.map((place) => place.googleMapsUrl)).toEqual(
      v3Trip?.places.map((place) => place.googleMapsUrl),
    );
    expect(report.trip?.overview.airportBufferMinutes).toBe(90);
    const [firstDay] = report.trip?.days ?? [];
    // The v3 fixture says 07:42 and 17:13 for the first day.
    expect(firstDay?.sunrise).toBeGreaterThanOrEqual(7 * 60 + 40);
    expect(firstDay?.sunset).toBeLessThanOrEqual(17 * 60 + 16);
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
    expect(withGuide.trip?.guideSections).toEqual(v3Trip?.guideSections);
  });

  it('finds the JSON inside a code block with text around it', () => {
    const text = `Aquí tienes el plan:\n\`\`\`json\n${JSON.stringify(loadV4Plan(), null, 2)}\n\`\`\`\n¡Buen viaje!`;
    expect(validatePlanText({ request: loadV4Request(), text }).issues).toEqual([]);
  });

  it('is read back from the saved document, as are v3 trips', () => {
    const sourceText = buildTripDocumentText({
      request: loadV4RequestValue(),
      plan: loadV4Plan(),
      guide: loadV4GuideEntries(),
    });
    expect(parseStoredTrip(sourceText)?.itinerary).toHaveLength(23);
    expect(parseStoredTrip(sourceText)?.guideSections).toHaveLength(70);
    expect(parseStoredTrip(loadFixture(VALID_LISBON_FIXTURE))?.meta.schemaVersion).toBe('3');
    expect(parseStoredTrip('{"formato":"otro"}')).toBeUndefined();
    expect(parseStoredTrip('{ no es json')).toBeUndefined();
  });
});
