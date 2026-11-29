import { useCurrentTrip } from '../../trips';
import { es } from '../../../shared/i18n';
import { routes } from '../../../shared/lib';
import { EmptyState, ScreenHeader } from '../../../shared/ui';
import { validateImportText } from '../model/validateImport';
import { ValidationReport } from './ValidationReport';
import styles from './import.module.css';

/**
 * Why the trip's Google Sheet no longer validates, with the same report as an
 * import. Meanwhile the app keeps showing the last valid version.
 */
export function SheetReportScreen() {
  const { tripId, trip, storage } = useCurrentTrip();
  const invalidSheetText = storage.kind === 'googleSheet' ? storage.invalidSheetText : undefined;
  return (
    <div>
      <ScreenHeader
        title={es.sync.reportTitle}
        subtitle={trip.overview.destination}
        backTo={routes.day(tripId, trip.overview.startDate)}
      />
      {invalidSheetText === undefined ? (
        <EmptyState iconName="check" message={es.sync.reportNoProblems} />
      ) : (
        <>
          <p className={styles.instructions}>{es.sync.reportIntro}</p>
          <ValidationReport report={validateImportText(invalidSheetText)} />
        </>
      )}
    </div>
  );
}
