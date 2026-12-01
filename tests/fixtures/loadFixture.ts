import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

/** Reads a fixture file from `tests/fixtures/`. */
export function loadFixture(fileName: string): string {
  return readFileSync(fileURLToPath(new URL(fileName, import.meta.url)), 'utf8');
}

export const VALID_LISBON_FIXTURE = 'lisboa-v3-valida.txt';

/** The v4 Lisbon fixtures: the same trip as the v3 one, as form, AI plan and AI guide. */
export const V4_LISBON_REQUEST_FIXTURE = 'lisboa-v4-solicitud.json';
export const V4_LISBON_PLAN_FIXTURE = 'lisboa-v4-plan.json';
export const V4_LISBON_GUIDE_FIXTURE = 'lisboa-v4-guia.json';

/** A fixture file parsed as JSON, for tests that change it before validating. */
export function loadJsonFixture(fileName: string): unknown {
  return JSON.parse(loadFixture(fileName)) as unknown;
}
