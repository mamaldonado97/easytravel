import { tripRequestSchema, type ParsedTripRequest } from '../../src/schema';
import {
  loadJsonFixture,
  V4_LISBON_GUIDE_FIXTURE,
  V4_LISBON_PLAN_FIXTURE,
  V4_LISBON_REQUEST_FIXTURE,
} from './loadFixture';

/** A fresh, mutable copy of a JSON fixture. */
export type JsonObject = Record<string, unknown>;

export function loadV4RequestValue(): JsonObject {
  return loadJsonFixture(V4_LISBON_REQUEST_FIXTURE) as JsonObject;
}

/** The Lisbon form as the validators receive it, already parsed. */
export function loadV4Request(): ParsedTripRequest {
  return tripRequestSchema.parse(loadV4RequestValue());
}

export function loadV4Plan(): JsonObject {
  return loadJsonFixture(V4_LISBON_PLAN_FIXTURE) as JsonObject;
}

/** The `guia` entries of the guide fixture. */
export function loadV4GuideEntries(): JsonObject[] {
  return (loadJsonFixture(V4_LISBON_GUIDE_FIXTURE) as { guia: JsonObject[] }).guia;
}
