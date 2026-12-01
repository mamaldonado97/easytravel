import type { Trip } from '../../../../domain/trip';
import {
  serializeTripDocument,
  TRIP_DOCUMENT_FORMAT,
  tripDocumentEnvelopeSchema,
  tripRequestSchema,
} from '../../../../schema';
import { validatePlanValue } from './validatePlan';

function readJson(text: string): unknown {
  try {
    return JSON.parse(text) as unknown;
  } catch {
    return undefined;
  }
}

/**
 * The trip of a saved document (`sourceText`), validated exactly as when it was imported
 * (and with its calculated fields worked out again), or `undefined` if it is
 * no longer valid.
 */
export function parseStoredTrip(sourceText: string): Trip | undefined {
  const envelope = tripDocumentEnvelopeSchema.safeParse(readJson(sourceText));
  if (!envelope.success) {
    return undefined;
  }
  const request = tripRequestSchema.safeParse(envelope.data.solicitud);
  if (!request.success) {
    return undefined;
  }
  return validatePlanValue({
    request: request.data,
    plan: envelope.data.plan,
    guide: envelope.data.guia,
  }).trip;
}

/** The `sourceText` to save for a validated v4 plan, optionally with its guide. */
export function buildTripDocumentText(params: {
  /** The trip form as JSON, in the shape of `tripRequestSchema`. */
  readonly request: unknown;
  readonly plan: unknown;
  readonly guide?: unknown;
}): string {
  return serializeTripDocument({
    formato: TRIP_DOCUMENT_FORMAT,
    solicitud: params.request,
    plan: params.plan,
    ...(params.guide === undefined ? {} : { guia: params.guide }),
  });
}
