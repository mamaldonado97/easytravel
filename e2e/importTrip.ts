import { readFileSync } from 'node:fs';
import { expect, type Page } from '@playwright/test';

const lisbonText = readFileSync(
  new URL('../tests/fixtures/lisboa-v3-valida.txt', import.meta.url),
  'utf8',
);

/** Imports the Lisbon fixture and saves it on the device; leaves the page on the trip's first day. */
export async function importLisbonTrip(page: Page): Promise<void> {
  await page.goto('/');
  await page.getByRole('link', { name: 'Importar un texto del formato anterior' }).click();
  await page.getByLabel('Respuesta de la IA').fill(lisbonText);
  await expect(page.getByText('Todo correcto: el viaje está listo.')).toBeVisible();
  await page.getByRole('button', { name: 'Guardar viaje' }).click();
  await expect(page.getByRole('heading', { name: 'Lisboa', level: 1 })).toBeVisible();
}
