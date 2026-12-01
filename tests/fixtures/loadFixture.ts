import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

/** Reads a fixture file from `tests/fixtures/`. */
export function loadFixture(fileName: string): string {
  return readFileSync(fileURLToPath(new URL(fileName, import.meta.url)), 'utf8');
}

/** The Lisbon fixtures: the trip form, the AI's plan and the AI's guide. */
export const V4_LISBON_REQUEST_FIXTURE = 'lisboa-v4-solicitud.json';
export const V4_LISBON_PLAN_FIXTURE = 'lisboa-v4-plan.json';
export const V4_LISBON_GUIDE_FIXTURE = 'lisboa-v4-guia.json';

/** A fixture file parsed as JSON, for tests that change it before validating. */
export function loadJsonFixture(fileName: string): unknown {
  return JSON.parse(loadFixture(fileName)) as unknown;
}
