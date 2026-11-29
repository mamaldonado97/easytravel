/** Builders for every app URL, so paths are written in one place. */
export const routes = {
  home: () => '/',
  importTrip: () => '/importar',
  trip: (tripId: string) => `/viaje/${encodeURIComponent(tripId)}`,
  day: (tripId: string, date: string) => `/viaje/${encodeURIComponent(tripId)}/dia/${date}`,
  place: (tripId: string, placeId: string) =>
    `/viaje/${encodeURIComponent(tripId)}/lugar/${encodeURIComponent(placeId)}`,
  meal: (tripId: string, stopId: string) =>
    `/viaje/${encodeURIComponent(tripId)}/comida/${encodeURIComponent(stopId)}`,
  map: (tripId: string, date: string) => `/viaje/${encodeURIComponent(tripId)}/mapa/${date}`,
  summary: (tripId: string) => `/viaje/${encodeURIComponent(tripId)}/resumen`,
  sheetReport: (tripId: string) => `/viaje/${encodeURIComponent(tripId)}/informe`,
  share: (tripId: string) => `/viaje/${encodeURIComponent(tripId)}/compartir`,
} as const;

/** Route patterns for the router, matching {@link routes}. */
export const ROUTE_PATTERNS = {
  home: '/',
  importTrip: '/importar',
  trip: '/viaje/:tripId',
  day: 'dia/:date',
  place: 'lugar/:placeId',
  meal: 'comida/:stopId',
  map: 'mapa/:date',
  summary: 'resumen',
  sheetReport: 'informe',
  share: 'compartir',
} as const;
