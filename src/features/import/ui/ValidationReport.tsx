import { es } from '../../../shared/i18n';
import { Icon, type IconName } from '../../../shared/ui';
import type { ImportValidationReport, LayerStatus } from '../model/validationReport';
import { IssueCard } from './IssueCard';
import styles from './import.module.css';

const LAYER_STATUS_ICON: Readonly<Record<LayerStatus, IconName>> = {
  passed: 'check',
  passedWithWarnings: 'alert',
  failed: 'alert',
  skipped: 'clock',
};

interface ValidationReportProps {
  readonly report: ImportValidationReport;
}

/** Summary per layer, then one card per issue (already sorted by severity and section). */
export function ValidationReport({ report }: ValidationReportProps) {
  const { layerNames } = es.importValidation;
  return (
    <>
      <section aria-labelledby="layers-title" className={styles.section}>
        <h2 id="layers-title" className={styles.sectionTitle}>
          {es.importScreen.layersTitle}
        </h2>
        <ol className={styles.layerList}>
          {report.layers.map((layer) => (
            <li
              key={layer.layer}
              className={`${styles.layer ?? ''} ${styles[`layer-${layer.status}`] ?? ''}`}
            >
              <Icon name={LAYER_STATUS_ICON[layer.status]} size={18} />
              <span className={styles.layerName}>{layerNames[layer.layer]}</span>
              <span className={styles.layerStatus}>
                {es.importScreen.layerStatus[layer.status]}
                {layer.errorCount + layer.warningCount > 0 &&
                  ` · ${es.importScreen.layerCounts(layer.errorCount, layer.warningCount)}`}
              </span>
            </li>
          ))}
        </ol>
      </section>
      <section aria-labelledby="issues-title" className={styles.section}>
        <h2 id="issues-title" className={styles.sectionTitle}>
          {es.importScreen.issuesTitle}
        </h2>
        {report.issues.length === 0 ? (
          <>
            <p className={styles.success}>{es.importScreen.noIssues}</p>
            <p className={styles.reviewNote}>{es.importScreen.reviewNote}</p>
          </>
        ) : (
          <ul className={styles.issueList}>
            {report.issues.map((issue, index) => (
              <li key={`${issue.code}-${String(index)}`}>
                <IssueCard issue={issue} />
              </li>
            ))}
          </ul>
        )}
      </section>
    </>
  );
}
