import type { SubmitEvent } from 'react';
import { es } from '../../../shared/i18n';
import { Button } from '../../../shared/ui';
import { FlightsFieldset } from './FlightsFieldset';
import { PreferencesFieldset } from './PreferencesFieldset';
import { StayFieldset } from './StayFieldset';
import { TripDatesFieldset } from './TripDatesFieldset';
import type { TripFormSectionProps } from './tripFormProps';
import styles from './planner.module.css';

interface TripFormProps extends TripFormSectionProps {
  readonly onSubmit: () => void;
}

/** Step 1: the trip's data, from which the prompt is prepared. */
export function TripForm({ onSubmit, ...sectionProps }: TripFormProps) {
  const hasErrors = Object.keys(sectionProps.errors).length > 0;

  function submit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    onSubmit();
  }

  return (
    <form className={styles.form} onSubmit={submit} noValidate>
      <p className={styles.intro}>{es.planner.formIntro}</p>
      <TripDatesFieldset {...sectionProps} />
      <FlightsFieldset {...sectionProps} />
      <StayFieldset {...sectionProps} />
      <PreferencesFieldset {...sectionProps} />
      <div className={styles.actions}>
        {hasErrors && (
          <p role="alert" className={styles.error}>
            {es.planner.errors.formHasErrors}
          </p>
        )}
        <Button type="submit" iconName="summary" isFullWidth>
          {es.planner.generatePrompt}
        </Button>
      </div>
    </form>
  );
}
