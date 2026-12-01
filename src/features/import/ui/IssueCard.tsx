import { es } from '../../../shared/i18n';
import { Badge } from '../../../shared/ui';
import { formatJsonPath } from '../model/v4/planCorrection';
import type { ValidationIssue } from '../model/validationIssue';
import styles from './import.module.css';

interface IssueCardProps {
  readonly issue: ValidationIssue;
}

function describeLocation(issue: ValidationIssue): string {
  const { location } = es.importScreen;
  if (issue.path !== undefined) {
    return `${es.importScreen.pathLabel}: ${formatJsonPath(issue.path)}`;
  }
  return [
    issue.section === undefined ? undefined : `${location.section} ${issue.section}`,
    issue.rowNumber === undefined ? undefined : `${location.row} ${String(issue.rowNumber)}`,
    issue.column === undefined ? undefined : `${location.column} ${issue.column}`,
    issue.rowNumber === undefined && issue.lineNumber !== undefined
      ? `${location.line} ${String(issue.lineNumber)}`
      : undefined,
  ]
    .filter((part) => part !== undefined)
    .join(' · ');
}

export function IssueCard({ issue }: IssueCardProps) {
  const isError = issue.severity === 'error';
  const location = describeLocation(issue);
  return (
    <article className={`${styles.issueCard ?? ''} ${isError ? (styles.issueError ?? '') : ''}`}>
      <header className={styles.issueHeader}>
        <Badge tone={isError ? 'error' : 'paid'}>{es.importScreen.severity[issue.severity]}</Badge>
        {location !== '' && <span className={styles.issueLocation}>{location}</span>}
      </header>
      <p className={styles.issueMessage}>{issue.message}</p>
      {(issue.receivedValue !== undefined || issue.expectedDescription !== undefined) && (
        <dl className={styles.issueValues}>
          {issue.receivedValue !== undefined && (
            <>
              <dt>{es.importScreen.received}</dt>
              <dd>
                <code>
                  {issue.receivedValue === '' ? es.importScreen.emptyValue : issue.receivedValue}
                </code>
              </dd>
            </>
          )}
          {issue.expectedDescription !== undefined && (
            <>
              <dt>{es.importScreen.expected}</dt>
              <dd>{issue.expectedDescription}</dd>
            </>
          )}
        </dl>
      )}
    </article>
  );
}
