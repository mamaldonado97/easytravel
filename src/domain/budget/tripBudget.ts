import {
  findPlace,
  findRestaurant,
  getSelectedMealOptionId,
  type MealSelections,
  type Trip,
} from '../trip';

export interface AmountRange {
  readonly minimum: number;
  readonly maximum: number;
}

/** Spending per person, excluding flights and accommodation. */
export interface TripBudget {
  readonly meals: AmountRange;
  readonly transfers: number;
  /** Only places whose recommendation is to pay for the ticket. */
  readonly tickets: number;
  readonly total: AmountRange;
  /** Some chosen restaurant had no price, so the meal range is a lower bound. */
  readonly hasUnknownMealPrices: boolean;
}

function sumMeals(trip: Trip, selections: MealSelections) {
  let minimum = 0;
  let maximum = 0;
  let hasUnknownMealPrices = false;
  for (const stop of trip.itinerary.filter((candidate) => candidate.kind === 'meal')) {
    const restaurant = findRestaurant(trip, getSelectedMealOptionId(stop, selections));
    const lowPrice = restaurant?.minimumPricePerPerson ?? restaurant?.maximumPricePerPerson;
    const highPrice = restaurant?.maximumPricePerPerson ?? restaurant?.minimumPricePerPerson;
    if (lowPrice === undefined || highPrice === undefined) {
      hasUnknownMealPrices = true;
      continue;
    }
    minimum += lowPrice;
    maximum += highPrice;
  }
  return { meals: { minimum, maximum }, hasUnknownMealPrices };
}

function sumTickets(trip: Trip): number {
  return trip.itinerary
    .filter((stop) => stop.kind === 'activity')
    .map((stop) => findPlace(trip, stop.refId))
    .filter((place) => place?.recommendation === 'pay')
    .reduce((total, place) => total + (place?.adultPrice ?? 0), 0);
}

/**
 * Budget per person: the chosen meal options (as a min–max range), every
 * transfer and the tickets the guide recommends paying for.
 */
export function calculateTripBudget(trip: Trip, selections: MealSelections): TripBudget {
  const { meals, hasUnknownMealPrices } = sumMeals(trip, selections);
  const transfers = trip.itinerary.reduce(
    (total, stop) => total + stop.transferToNext.costPerPerson,
    0,
  );
  const tickets = sumTickets(trip);
  const fixedCosts = transfers + tickets;
  return {
    meals,
    transfers,
    tickets,
    total: { minimum: meals.minimum + fixedCosts, maximum: meals.maximum + fixedCosts },
    hasUnknownMealPrices,
  };
}
