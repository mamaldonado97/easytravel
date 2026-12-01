import type { TripFormErrors, TripFormValues } from '../model/tripForm';

/** What every block of the trip form receives. */
export interface TripFormSectionProps {
  readonly values: TripFormValues;
  readonly errors: TripFormErrors;
  readonly onChange: (changes: Partial<TripFormValues>) => void;
}
