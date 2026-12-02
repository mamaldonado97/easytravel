// The prompt is the contract with the AI, not interface copy: it lives here in Spanish, next to
// the code that generates it, instead of in es.ts (ADR 0012).
import { formatTimeOfDay } from '../../../domain/schedule';
import type { ItineraryStop, Place, Trip } from '../../../domain/trip';
import {
  GUIDE_FORMAT,
  GUIDE_SECTION_TOPICS_IN_ORDER,
  GUIDE_SECTIONS_PER_PLACE,
  guideSectionTopicEnum,
  ticketRecommendationEnum,
} from '../../../schema';
import { formatLongDate } from '../../../shared/i18n';

const GUIDE_TEXT_MINIMUM_WORDS = 60;
const GUIDE_TEXT_MAXIMUM_WORDS = 120;

/** A place the trip visits, with the first visit's context for the guide's tips. */
export interface GuidedPlace {
  readonly place: Place;
  readonly visit: ItineraryStop;
  readonly nextStop: ItineraryStop | undefined;
}

/** The places the itinerary visits, once each, in the order of their first visit. */
export function listGuidedPlaces(trip: Trip): GuidedPlace[] {
  const guidedPlaces: GuidedPlace[] = [];
  trip.itinerary.forEach((stop, index) => {
    const place = trip.places.find((candidate) => candidate.id === stop.refId);
    const isFirstVisit = !guidedPlaces.some((guided) => guided.place.id === stop.refId);
    if (stop.kind === 'activity' && place !== undefined && isFirstVisit) {
      const nextStop = trip.itinerary[index + 1];
      guidedPlaces.push({
        place,
        visit: stop,
        nextStop: nextStop?.date === stop.date ? nextStop : undefined,
      });
    }
  });
  return guidedPlaces;
}

function describePlace({ place, visit, nextStop }: GuidedPlace): string {
  return [
    `- ${place.id} · ${place.name}`,
    place.address === undefined ? undefined : `(${place.address})`,
    `· visita el ${formatLongDate(visit.date)} a las ${formatTimeOfDay(visit.startTime)}`,
    `durante ${String(visit.durationMinutes)} min`,
    nextStop === undefined ? undefined : `· después: ${nextStop.title}`,
    `· recomendación: ${ticketRecommendationEnum.format.serialize(place.recommendation)}`,
  ]
    .filter((part) => part !== undefined)
    .join(' ');
}

const TOPIC_GUIDANCE = [
  'qué tiene delante el viajero y por qué importa',
  'los hechos históricos principales',
  'detalles concretos en los que fijarse; si la recomendación es «exterior», solo lo que se ve desde fuera',
  'una anécdota o un dato sorprendente; las leyendas, presentadas como tales («cuenta la leyenda…»)',
  'un consejo práctico y coherente con el itinerario: la hora, la siguiente parada, una alternativa gratis',
];

function describeSections(): string {
  return GUIDE_SECTION_TOPICS_IN_ORDER.map(
    (topic, index) =>
      `${String(index + 1)}. ${guideSectionTopicEnum.format.serialize(topic)}: ${TOPIC_GUIDANCE[index] ?? ''}.`,
  ).join('\n');
}

/**
 * The prompt for the optional guide: a local guide's explanation of every
 * place the itinerary visits, in five sections, as JSON the app can check.
 */
export function buildGuidePrompt(trip: Trip): string {
  const guidedPlaces = listGuidedPlaces(trip);
  return [
    `Eres un guía local que acompaña a un viajero en ${trip.overview.destination}. Escribe la explicación de cada lugar de su itinerario, para que la lea o la escuche durante la visita. Usa solo hechos verificables; háblale de tú. Responde en español.`,
    ['## LUGARES DEL ITINERARIO', ...guidedPlaces.map(describePlace)].join('\n'),
    [
      `## CADA LUGAR TIENE ${String(GUIDE_SECTIONS_PER_PLACE)} APARTADOS, EN ESTE ORDEN`,
      describeSections(),
      `Cada apartado tiene entre ${String(GUIDE_TEXT_MINIMUM_WORDS)} y ${String(GUIDE_TEXT_MAXIMUM_WORDS)} palabras, sin saltos de línea ni títulos.`,
    ].join('\n'),
    [
      '## FORMATO DE LA RESPUESTA (obligatorio)',
      '- Responde SOLO con un bloque ```json que contenga un único objeto JSON válido. Nada de texto fuera del bloque.',
      `- Forma: {"formato": "${GUIDE_FORMAT}", "guia": [{"lugar_id": "L01", "apartados": ["…", "…", "…", "…", "…"]}]}`,
      `- Una entrada por cada lugar de la lista (${String(guidedPlaces.length)} en total), en ese orden, con sus ${String(GUIDE_SECTIONS_PER_PLACE)} apartados. El orden indica cuál es cada apartado.`,
      '- Si la respuesta se corta, cuando te escriban "continúa" sigue exactamente desde el último carácter, sin repetir nada.',
    ].join('\n'),
  ].join('\n\n');
}
