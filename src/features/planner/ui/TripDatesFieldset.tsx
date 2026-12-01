import { es } from '../../../shared/i18n';
import { FormField } from './FormField';
import type { TripFormSectionProps } from './tripFormProps';
import styles from './planner.module.css';

const { fields } = es.planner;

export function TripDatesFieldset({ values, errors, onChange }: TripFormSectionProps) {
  return (
    <fieldset className={styles.fieldset}>
      <legend className={styles.legend}>{es.planner.sections.trip}</legend>
      <FormField
        label={fields.destination}
        hint={fields.destinationHint}
        error={errors.destination}
      >
        {(control) => (
          <input
            {...control}
            type="text"
            autoComplete="off"
            value={values.destination}
            onChange={(event) => {
              onChange({ destination: event.target.value });
            }}
          />
        )}
      </FormField>
      <div className={styles.pair}>
        <FormField label={fields.startDate} error={errors.startDate}>
          {(control) => (
            <input
              {...control}
              type="date"
              value={values.startDate}
              onChange={(event) => {
                onChange({ startDate: event.target.value });
              }}
            />
          )}
        </FormField>
        <FormField label={fields.endDate} error={errors.endDate}>
          {(control) => (
            <input
              {...control}
              type="date"
              min={values.startDate}
              value={values.endDate}
              onChange={(event) => {
                onChange({ endDate: event.target.value });
              }}
            />
          )}
        </FormField>
      </div>
    </fieldset>
  );
}
