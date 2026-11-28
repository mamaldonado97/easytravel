import type { LuggageKind } from './trip';

export const AIRPORT_BUFFER_MINUTES_CARRY_ON = 90;
export const AIRPORT_BUFFER_MINUTES_CHECKED_BAG = 120;

/** How long before departure travellers must be at the airport, by the prompt's fixed rule. */
export function getRequiredAirportBufferMinutes(luggage: LuggageKind): number {
  return luggage === 'carryOnOnly'
    ? AIRPORT_BUFFER_MINUTES_CARRY_ON
    : AIRPORT_BUFFER_MINUTES_CHECKED_BAG;
}
