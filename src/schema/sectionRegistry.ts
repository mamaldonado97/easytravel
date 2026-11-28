import type {
  GuideSection,
  ItineraryStop,
  Place,
  PracticalInfo,
  Restaurant,
  TransportOption,
  TripDay,
  TripMeta,
  TripNotice,
  TripOverview,
} from '../domain/trip';
import type { ColumnMap, SectionDefinition, SectionName } from './sectionDefinition';
import { avisosSection } from './sections/avisos';
import { diasSection } from './sections/dias';
import { guiaSection } from './sections/guia';
import { infoPracticaSection } from './sections/infoPractica';
import { itinerarioSection } from './sections/itinerario';
import { lugaresSection } from './sections/lugares';
import { metaSection } from './sections/meta';
import { restaurantesSection } from './sections/restaurantes';
import { transporteSection } from './sections/transporte';
import { viajeSection } from './sections/viaje';

/** Domain entity produced by each row of each section. */
export interface SectionEntityByName {
  meta: TripMeta;
  viaje: TripOverview;
  dias: TripDay;
  lugares: Place;
  guia: GuideSection;
  restaurantes: Restaurant;
  itinerario: ItineraryStop;
  transporte: TransportOption;
  info_practica: PracticalInfo;
  avisos: TripNotice;
}

/** A section definition seen without its concrete column types, for generic processing. */
export type AnySectionDefinition = SectionDefinition<ColumnMap, unknown>;

export const SECTION_DEFINITIONS = {
  meta: metaSection,
  viaje: viajeSection,
  dias: diasSection,
  lugares: lugaresSection,
  guia: guiaSection,
  restaurantes: restaurantesSection,
  itinerario: itinerarioSection,
  transporte: transporteSection,
  info_practica: infoPracticaSection,
  avisos: avisosSection,
} as const satisfies Record<SectionName, unknown>;

/** The definition of a section, typed loosely so any section can be handled by the same code. */
export function getSectionDefinition(sectionName: SectionName): AnySectionDefinition {
  return SECTION_DEFINITIONS[sectionName] as unknown as AnySectionDefinition;
}
