import { describe, expect, it } from 'vitest';
import {
  buildGuideCorrectionMessage,
  buildTripDocumentText,
  parseStoredTrip,
  validateGuideText,
} from '../src/features/import';
import { buildGuidePrompt, listGuidedPlaces } from '../src/features/guide';
import { loadV4GuideEntries, loadV4Plan, loadV4RequestValue } from './fixtures/v4Fixture';

/** The Lisbon trip as saved by the planner: no guide yet. */
const tripWithoutGuide = buildTripDocumentText({
  request: loadV4RequestValue(),
  plan: loadV4Plan(),
});

function guideAnswer(entries: unknown = loadV4GuideEntries()): string {
  return [
    '```json',
    JSON.stringify({ formato: 'wayze-guia-v4', guia: entries }, null, 2),
    '```',
  ].join('\n');
}

function validate(text: string) {
  return validateGuideText({ tripSourceText: tripWithoutGuide, text });
}

describe('guide prompt', () => {
  const trip = parseStoredTrip(tripWithoutGuide);
  if (trip === undefined) {
    throw new Error('The Lisbon fixture no longer validates');
  }

  it('lists each visited place once, in the order of its first visit', () => {
    const guidedPlaces = listGuidedPlaces(trip);
    expect(guidedPlaces).toHaveLength(14);
    expect(guidedPlaces[0]?.place.name).toBe('Miradouro da Senhora do Monte');
    expect(guidedPlaces[0]?.nextStop?.title).toBe('Graça');
  });

  it('is fixed by a snapshot, so any change to what the AI reads is reviewed', () => {
    expect(buildGuidePrompt(trip)).toMatchSnapshot();
  });
});

describe('validateGuideText', () => {
  it('accepts the guide and returns the trip document with it', () => {
    const { report, sourceText } = validate(guideAnswer());
    expect(report.issues.filter((issue) => issue.severity === 'error')).toEqual([]);
    expect(parseStoredTrip(sourceText ?? '')?.guideSections).toHaveLength(70);
  });

  it('accepts the bare list of places too', () => {
    const text = JSON.stringify(loadV4GuideEntries());
    expect(validate(text).sourceText).toBeDefined();
  });

  it('asks for every visited place', () => {
    const { report, sourceText } = validate(guideAnswer(loadV4GuideEntries().slice(1)));
    expect(sourceText).toBeUndefined();
    expect(report.issues.map((issue) => issue.code)).toContain('GUIDE_SECTIONS_INCOMPLETE');
    expect(buildGuideCorrectionMessage(report.issues)).toContain(
      'vuelve a enviar la guía completa',
    );
  });

  it('rejects the answer to another prompt', () => {
    const { report } = validate(JSON.stringify({ formato: 'wayze-plan-v4', guia: [] }));
    expect(report.issues.map((issue) => issue.code)).toEqual(['UNSUPPORTED_SCHEMA_VERSION']);
  });

  it('asks for the list when the answer has none', () => {
    const { report } = validate('{"formato": "wayze-guia-v4"}');
    expect(report.issues.map((issue) => issue.code)).toEqual(['MISSING_SECTION']);
  });

  it('asks to continue an answer that was cut', () => {
    const text = guideAnswer();
    const { report } = validate(text.slice(0, text.length / 2));
    expect(report.issues.map((issue) => issue.code)).toEqual(['JSON_TRUNCATED']);
    expect(buildGuideCorrectionMessage(report.issues)).toContain('Continúa exactamente');
  });

  it('rejects an answer without JSON, or a trip that is not a saved document', () => {
    expect(validate('Lo siento, no puedo.').report.issues.map((issue) => issue.code)).toEqual([
      'JSON_NOT_FOUND',
    ]);
    const { report } = validateGuideText({ tripSourceText: 'no es un viaje', text: guideAnswer() });
    expect(report.issues.map((issue) => issue.code)).toEqual(['JSON_NOT_FOUND']);
  });
});
