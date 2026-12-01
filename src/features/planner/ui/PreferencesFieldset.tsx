import { es } from '../../../shared/i18n';
import { FormField } from './FormField';
import { RestDatesChoice } from './RestDatesChoice';
import type { TripFormSectionProps } from './tripFormProps';
import styles from './planner.module.css';

const { fields } = es.planner;

type FreeTextField = 'mustSee' | 'avoid' | 'interests' | 'diet' | 'ticketPolicy';

const FREE_TEXT_FIELDS: readonly { field: FreeTextField; placeholder?: string }[] = [
  { field: 'mustSee' },
  { field: 'avoid' },
  { field: 'interests', placeholder: fields.interestsPlaceholder },
  { field: 'diet' },
  { field: 'ticketPolicy' },
];

export function PreferencesFieldset(props: TripFormSectionProps) {
  const { values, onChange } = props;
  return (
    <fieldset className={styles.fieldset}>
      <legend className={styles.legend}>{es.planner.sections.preferences}</legend>
      <RestDatesChoice {...props} />
      {FREE_TEXT_FIELDS.map(({ field, placeholder }) => (
        <FormField key={field} label={fields[field]}>
          {(control) => (
            <textarea
              {...control}
              placeholder={placeholder}
              value={values[field]}
              onChange={(event) => {
                onChange({ [field]: event.target.value });
              }}
            />
          )}
        </FormField>
      ))}
      <label className={styles.checkbox}>
        <input
          type="checkbox"
          checked={values.includesDayTrips}
          onChange={(event) => {
            onChange({ includesDayTrips: event.target.checked });
          }}
        />
        {fields.includesDayTrips}
      </label>
    </fieldset>
  );
}
