import type { TripAnchorId } from '../domain/trip';
import { es } from '../shared/i18n';
import { createIdFormat, createListFormat } from './formats';

export const PLACE_ID_PREFIX = 'L';
export const RESTAURANT_ID_PREFIX = 'R';
export const TRANSPORT_ID_PREFIX = 'T';
export const ID_NUMBER_DIGITS = 2;

export const ACCOMMODATION_ID: TripAnchorId = 'ALOJAMIENTO';
export const ARRIVAL_AIRPORT_ID: TripAnchorId = 'AEROPUERTO_LLEGADA';
export const DEPARTURE_AIRPORT_ID: TripAnchorId = 'AEROPUERTO_SALIDA';
export const TRIP_ANCHOR_IDS: readonly TripAnchorId[] = [
  ACCOMMODATION_ID,
  ARRIVAL_AIRPORT_ID,
  DEPARTURE_AIRPORT_ID,
];

export const placeIdFormat = createIdFormat({
  prefixes: [PLACE_ID_PREFIX],
  specialIds: [],
  description: es.formats.placeId,
});

export const restaurantIdFormat = createIdFormat({
  prefixes: [RESTAURANT_ID_PREFIX],
  specialIds: [],
  description: es.formats.restaurantId,
});

export const transportIdFormat = createIdFormat({
  prefixes: [TRANSPORT_ID_PREFIX],
  specialIds: [],
  description: es.formats.transportId,
});

/** `ref_id` of an itinerary stop: a place, a restaurant or a trip anchor. */
export const stopReferenceIdFormat = createIdFormat({
  prefixes: [PLACE_ID_PREFIX, RESTAURANT_ID_PREFIX],
  specialIds: TRIP_ANCHOR_IDS,
  description: es.formats.stopReferenceId(TRIP_ANCHOR_IDS),
});

/** `ref_id` of a notice: anything with an id. */
export const noticeReferenceIdFormat = createIdFormat({
  prefixes: [PLACE_ID_PREFIX, RESTAURANT_ID_PREFIX, TRANSPORT_ID_PREFIX],
  specialIds: TRIP_ANCHOR_IDS,
  description: es.formats.noticeReferenceId(TRIP_ANCHOR_IDS),
});

export const restaurantIdListFormat = createListFormat(
  restaurantIdFormat,
  es.formats.restaurantIdList,
);
