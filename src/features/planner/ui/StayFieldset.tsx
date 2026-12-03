import type { LuggageKind, TripPace } from '../../../domain/trip';
import { es } from '../../../shared/i18n';
import { FormField } from './FormField';
import type { TripFormSectionProps } from './tripFormProps';
import styles from './planner.module.css';

const { fields, luggageOptions, paceOptions } = es.planner;
const LUGGAGE_KINDS: readonly LuggageKind[] = ['carryOnOnly', 'checkedBag'];
const PACES: readonly TripPace[] = ['relaxed', 'normal', 'active'];

function isLuggageKind(value: string): value is LuggageKind {
  return LUGGAGE_KINDS.some((kind) => kind === value);
}

function isTripPace(value: string): value is TripPace {
  return PACES.some((pace) => pace === value);
}

export function StayFieldset({ values, errors, onChange }: TripFormSectionProps) {
  return (
    <fieldset className={styles.fieldset}>
      <legend className={styles.legend}>{es.planner.sections.stay}</legend>
      <FormField
        label={fields.accommodationAddress}
        hint={fields.accommodationAddressHint}
        error={errors.accommodationAddress}
      >
        {(control) => (
          <input
            {...control}
            type="text"
            autoComplete="street-address"
            value={values.accommodationAddress}
            onChange={(event) => {
              onChange({ accommodationAddress: event.target.value });
            }}
          />
        )}
      </FormField>
      <div className={styles.pair}>
        <FormField label={fields.travelerCount} error={errors.travelerCount}>
          {(control) => (
            <input
              {...control}
              type="number"
              inputMode="numeric"
              min={1}
              value={values.travelerCount}
              onChange={(event) => {
                onChange({ travelerCount: event.target.value });
              }}
            />
          )}
        </FormField>
        {/* Luggage only changes the airport rules: by car it stays in the boot. */}
        {values.travelMode === 'flight' && (
          <FormField label={fields.luggage}>
            {(control) => (
              <select
                {...control}
                value={values.luggage}
                onChange={(event) => {
                  if (isLuggageKind(event.target.value)) {
                    onChange({ luggage: event.target.value });
                  }
                }}
              >
                {LUGGAGE_KINDS.map((kind) => (
                  <option key={kind} value={kind}>
                    {luggageOptions[kind]}
                  </option>
                ))}
              </select>
            )}
          </FormField>
        )}
      </div>
      <FormField label={fields.pace}>
        {(control) => (
          <select
            {...control}
            value={values.pace}
            onChange={(event) => {
              if (isTripPace(event.target.value)) {
                onChange({ pace: event.target.value });
              }
            }}
          >
            {PACES.map((pace) => (
              <option key={pace} value={pace}>
                {paceOptions[pace]}
              </option>
            ))}
          </select>
        )}
      </FormField>
    </fieldset>
  );
}
