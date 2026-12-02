const GOOGLE_MAPS_SEARCH_BASE_URL = 'https://www.google.com/maps/search/?api=1&query=';

export interface NamedLocation {
  readonly name: string;
  readonly address: string | undefined;
}

/**
 * The text Google Maps searches for: the name of the place and its address.
 * Searching by name opens the place itself (with its card and reviews)
 * instead of a bare pin at some coordinates. Without an address, the trip's
 * destination keeps the search in the right city.
 */
export function buildPlaceQuery(location: NamedLocation, destination: string): string {
  const area = location.address ?? destination;
  return area.toLowerCase().includes(location.name.toLowerCase())
    ? area
    : `${location.name}, ${area}`;
}

/** Google Maps search link that opens the place by its name and address. */
export function buildGoogleMapsPlaceSearchUrl(placeQuery: string): string {
  return `${GOOGLE_MAPS_SEARCH_BASE_URL}${encodeURIComponent(placeQuery)}`;
}

/** An address to search for, with the trip's destination added unless it already names it. */
export function buildAddressQuery(address: string, destination: string): string {
  return address.toLowerCase().includes(destination.toLowerCase())
    ? address
    : `${address}, ${destination}`;
}
