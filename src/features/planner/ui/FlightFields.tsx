import type { TripFormErrors, TripFormValues } from '../model/tripForm';
import { FormField } from './FormField';
import styles from './planner.module.css';

/** The arrival or the departure flight: which form fields it uses. */
export interface FlightFieldNames {
  readonly date: 'arrivalDate' | 'departureDate';
  readonly time: 'arrivalTime' | 'departureTime';
  readonly airport: 'arrivalAirport' | 'departureAirport';
  readonly airline: 'arrivalAirline' | 'departureAirline';
}

interface FlightFieldsProps {
  readonly fieldNames: FlightFieldNames;
  readonly labels: Readonly<Record<keyof FlightFieldNames, string>>;
  readonly values: TripFormValues;
  readonly errors: TripFormErrors;
  readonly onChange: (changes: Partial<TripFormValues>) => void;
}

/** Date, time, airport and airline of one flight. */
export function FlightFields({ fieldNames, labels, values, errors, onChange }: FlightFieldsProps) {
  return (
    <>
      <div className={styles.pair}>
        <FormField label={labels.date} error={errors[fieldNames.date]}>
          {(control) => (
            <input
              {...control}
              type="date"
              value={values[fieldNames.date]}
              onChange={(event) => {
                onChange({ [fieldNames.date]: event.target.value });
              }}
            />
          )}
        </FormField>
        <FormField label={labels.time} error={errors[fieldNames.time]}>
          {(control) => (
            <input
              {...control}
              type="time"
              value={values[fieldNames.time]}
              onChange={(event) => {
                onChange({ [fieldNames.time]: event.target.value });
              }}
            />
          )}
        </FormField>
      </div>
      <FormField label={labels.airport} error={errors[fieldNames.airport]}>
        {(control) => (
          <input
            {...control}
            type="text"
            value={values[fieldNames.airport]}
            onChange={(event) => {
              onChange({ [fieldNames.airport]: event.target.value });
            }}
          />
        )}
      </FormField>
      <FormField label={labels.airline}>
        {(control) => (
          <input
            {...control}
            type="text"
            value={values[fieldNames.airline]}
            onChange={(event) => {
              onChange({ [fieldNames.airline]: event.target.value });
            }}
          />
        )}
      </FormField>
    </>
  );
}
