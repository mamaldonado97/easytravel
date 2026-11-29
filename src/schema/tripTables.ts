import type { Trip } from '../domain/trip';
import { SECTION_NAMES, type SectionName } from './sectionDefinition';
import { getSectionDefinition, type SectionEntityByName } from './sectionRegistry';
import { SCHEMA_VERSION } from './formats';

/** A section as a grid of strings with its header: one tab of the trip's Google Sheet. */
export interface SectionGrid {
  readonly sectionName: SectionName;
  readonly header: readonly string[];
  readonly rows: readonly (readonly string[])[];
}

type SectionEntities = { readonly [Name in SectionName]: readonly SectionEntityByName[Name][] };

function getSectionEntities(trip: Trip): SectionEntities {
  return {
    meta: [trip.meta],
    viaje: [trip.overview],
    dias: trip.days,
    lugares: trip.places,
    guia: trip.guideSections,
    restaurantes: trip.restaurants,
    itinerario: trip.itinerary,
    transporte: trip.transportOptions,
    info_practica: trip.practicalInfo,
    avisos: trip.notices,
  };
}

/** The ten tabs of a trip, written with each section's `fromDomain` in header order. */
export function serializeTripToGrids(trip: Trip): SectionGrid[] {
  const entitiesBySection = getSectionEntities(trip);
  return SECTION_NAMES.map((sectionName) => {
    const definition = getSectionDefinition(sectionName);
    const rows = (entitiesBySection[sectionName] as readonly unknown[]).map((entity) => {
      const rawRow = definition.fromDomain(entity);
      return definition.columnNames.map((columnName) => rawRow[columnName] ?? '');
    });
    return { sectionName, header: definition.columnNames, rows };
  });
}

function toStrictCsvLine(fields: readonly string[]): string {
  return fields.map((field) => `"${field.replaceAll('"', '""')}"`).join(',');
}

/**
 * Writes grids back as a v3 prompt output. Lets a trip read from a Sheet be
 * cached and validated exactly like a pasted one.
 */
export function serializeGridsAsImportText(grids: readonly SectionGrid[]): string {
  const sectionTexts = SECTION_NAMES.flatMap((sectionName) =>
    grids
      .filter((grid) => grid.sectionName === sectionName)
      .map((grid) =>
        [
          `===TABLA:${sectionName}===`,
          toStrictCsvLine(grid.header),
          ...grid.rows.map(toStrictCsvLine),
          `===FIN:${sectionName}===`,
        ].join('\n'),
      ),
  );
  return [`===INICIO_SALIDA v${SCHEMA_VERSION}===`, ...sectionTexts, '===FIN_SALIDA==='].join('\n');
}
