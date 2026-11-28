import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

/** Reads a fixture file from `tests/fixtures/`. */
export function loadFixture(fileName: string): string {
  return readFileSync(fileURLToPath(new URL(fileName, import.meta.url)), 'utf8');
}

export const VALID_LISBON_FIXTURE = 'lisboa-v3-valida.txt';
