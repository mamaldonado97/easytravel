import { es } from '../../../shared/i18n';
import { FlightFields } from './FlightFields';
import type { TripFormSectionProps } from './tripFormProps';
import styles from './planner.module.css';

const { fields } = es.planner;

export function FlightsFieldset(props: TripFormSectionProps) {
  return (
    <fieldset className={styles.fieldset}>
      <legend className={styles.legend}>{es.planner.sections.flights}</legend>
      <FlightFields
        {...props}
        fieldNames={{
          date: 'arrivalDate',
          time: 'arrivalTime',
          airport: 'arrivalAirport',
          airline: 'arrivalAirline',
        }}
        labels={{
          date: fields.arrivalDate,
          time: fields.arrivalTime,
          airport: fields.arrivalAirport,
          airline: fields.arrivalAirline,
        }}
      />
      <FlightFields
        {...props}
        fieldNames={{
          date: 'departureDate',
          time: 'departureTime',
          airport: 'departureAirport',
          airline: 'departureAirline',
        }}
        labels={{
          date: fields.departureDate,
          time: fields.departureTime,
          airport: fields.departureAirport,
          airline: fields.departureAirline,
        }}
      />
    </fieldset>
  );
}
