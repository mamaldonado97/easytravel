import { describe, expect, it } from 'vitest';
import { sortIssues } from './sortIssues';
import { createIssue } from './validationIssue';

describe('sortIssues', () => {
  it('puts errors first, then by part of the trip and by place in the JSON', () => {
    const laterStop = createIssue({
      code: 'INVALID_TIME',
      section: 'itinerario',
      path: ['dias', 1, 'paradas', 10, 'hora_inicio'],
      message: 'later stop',
    });
    const earlierStop = createIssue({
      code: 'INVALID_TIME',
      section: 'itinerario',
      path: ['dias', 1, 'paradas', 2, 'hora_inicio'],
      message: 'earlier stop',
    });
    const place = createIssue({
      code: 'INVALID_URL',
      section: 'lugares',
      path: ['lugares', 0, 'fuente'],
      message: 'place',
    });
    const wholeList = createIssue({
      code: 'ID_SEQUENCE_GAP',
      section: 'lugares',
      path: ['lugares', 'id'],
      message: 'whole list',
    });
    const warning = createIssue({
      code: 'COORDINATE_PRECISION_LOW',
      section: 'lugares',
      path: ['lugares', 0, 'lat'],
      message: 'warning',
    });
    const global = createIssue({ code: 'JSON_NOT_FOUND', message: 'global' });
    expect(
      sortIssues([warning, laterStop, place, earlierStop, wholeList, global]).map(
        (issue) => issue.message,
      ),
    ).toEqual(['global', 'place', 'whole list', 'earlier stop', 'later stop', 'warning']);
  });

  it('puts an issue about a whole part before the issues located inside it', () => {
    const inside = createIssue({
      code: 'INVALID_TIME',
      section: 'itinerario',
      path: ['dias', 0, 'paradas', 0, 'hora_inicio'],
      message: 'inside',
    });
    const whole = createIssue({
      code: 'DEPARTURE_STOP_MISSING',
      section: 'itinerario',
      message: 'whole',
    });
    expect(sortIssues([inside, whole]).map((issue) => issue.message)).toEqual(['whole', 'inside']);
  });
});
