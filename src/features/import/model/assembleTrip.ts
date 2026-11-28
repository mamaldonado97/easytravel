import type { Trip } from '../../../domain/trip';
import type { SectionEntityByName, SectionName } from '../../../schema';

export type EntitiesBySection = ReadonlyMap<SectionName, readonly unknown[]>;

// Entities were produced by the section's own `toDomain`, so the cast only restores a type the
// generic pipeline had to forget.
function getEntities<Name extends SectionName>(
  entitiesBySection: EntitiesBySection,
  sectionName: Name,
): readonly SectionEntityByName[Name][] | undefined {
  return entitiesBySection.get(sectionName) as readonly SectionEntityByName[Name][] | undefined;
}

/** Builds the trip from the converted rows of all ten sections, or `undefined` if any is missing. */
export function assembleTrip(entitiesBySection: EntitiesBySection): Trip | undefined {
  const meta = getEntities(entitiesBySection, 'meta')?.[0];
  const overview = getEntities(entitiesBySection, 'viaje')?.[0];
  const days = getEntities(entitiesBySection, 'dias');
  const places = getEntities(entitiesBySection, 'lugares');
  const guideSections = getEntities(entitiesBySection, 'guia');
  const restaurants = getEntities(entitiesBySection, 'restaurantes');
  const itinerary = getEntities(entitiesBySection, 'itinerario');
  const transportOptions = getEntities(entitiesBySection, 'transporte');
  const practicalInfo = getEntities(entitiesBySection, 'info_practica');
  const notices = getEntities(entitiesBySection, 'avisos');
  if (
    meta === undefined ||
    overview === undefined ||
    days === undefined ||
    places === undefined ||
    guideSections === undefined ||
    restaurants === undefined ||
    itinerary === undefined ||
    transportOptions === undefined ||
    practicalInfo === undefined ||
    notices === undefined
  ) {
    return undefined;
  }
  return {
    meta,
    overview,
    days,
    places,
    guideSections,
    restaurants,
    itinerary,
    transportOptions,
    practicalInfo,
    notices,
  };
}
