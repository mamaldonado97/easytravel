import type { TravelMode } from '../../../domain/trip';
import { es } from '../../../shared/i18n';
import { FormField } from './FormField';
import { JourneyEndFields, type JourneyEndLabels } from './JourneyEndFields';
import type { TripFormSectionProps } from './tripFormProps';
import styles from './planner.module.css';

const { fields, travelModeOptions } = es.planner;
const TRAVEL_MODES: readonly TravelMode[] = ['flight', 'car'];

function isTravelMode(value: string): value is TravelMode {
  return TRAVEL_MODES.some((mode) => mode === value);
}

const ARRIVAL_LABELS: Readonly<Record<TravelMode, JourneyEndLabels>> = {
  flight: {
    date: fields.arrivalDate,
    time: fields.arrivalTime,
    airport: fields.arrivalAirport,
  },
  car: {
    date: fields.arrivalDate,
    time: fields.arrivalTime,
    timeHint: fields.carArrivalTimeHint,
  },
};

const DEPARTURE_LABELS: Readonly<Record<TravelMode, JourneyEndLabels>> = {
  flight: {
    date: fields.departureDate,
    time: fields.departureTime,
    airport: fields.departureAirport,
  },
  car: {
    date: fields.carDepartureDate,
    time: fields.carDepartureTime,
    timeHint: fields.carDepartureTimeHint,
  },
};

/** How the traveller gets there and back: by plane with its flights, or by car. */
export function TravelFieldset(props: TripFormSectionProps) {
  const { values, onChange } = props;
  return (
    <fieldset className={styles.fieldset}>
      <legend className={styles.legend}>{es.planner.sections.travel}</legend>
      <FormField label={fields.travelMode}>
        {(control) => (
          <select
            {...control}
            value={values.travelMode}
            onChange={(event) => {
              if (isTravelMode(event.target.value)) {
                onChange({ travelMode: event.target.value });
              }
            }}
          >
            {TRAVEL_MODES.map((mode) => (
              <option key={mode} value={mode}>
                {travelModeOptions[mode]}
              </option>
            ))}
          </select>
        )}
      </FormField>
      <JourneyEndFields
        {...props}
        fieldNames={{ date: 'arrivalDate', time: 'arrivalTime', airport: 'arrivalAirport' }}
        labels={ARRIVAL_LABELS[values.travelMode]}
      />
      <JourneyEndFields
        {...props}
        fieldNames={{ date: 'departureDate', time: 'departureTime', airport: 'departureAirport' }}
        labels={DEPARTURE_LABELS[values.travelMode]}
      />
    </fieldset>
  );
}
