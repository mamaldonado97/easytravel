import { z } from 'zod';
import type { JsonPath, RowPathIndex, SectionName } from '../../../../schema';
import { es } from '../../../../shared/i18n';
import { buildFieldMessage } from '../fieldIssueMessages';
import {
  createIssue,
  ISSUE_CODE_DEFINITIONS,
  type ValidationIssue,
  type ValidationIssueCode,
} from '../validationIssue';

const { messages } = es.importValidation;

const fieldIssueParamsSchema = z.object({
  issueCode: z.string(),
  expectedDescription: z.string(),
  receivedValue: z.string(),
});

function isValidationIssueCode(code: string): code is ValidationIssueCode {
  return Object.hasOwn(ISSUE_CODE_DEFINITIONS, code);
}

/** The v3 section a JSON path belongs to: stops are the `itinerario`, days are `dias`. */
export function getSectionOfPath(path: JsonPath): SectionName | undefined {
  const [rootKey, , childKey] = path;
  if (rootKey === 'dias') {
    return childKey === 'paradas' ? 'itinerario' : 'dias';
  }
  const sectionNames: readonly unknown[] = [
    'viaje',
    'lugares',
    'restaurantes',
    'transporte',
    'info_practica',
    'avisos',
    'guia',
  ];
  return sectionNames.includes(rootKey) ? (rootKey as SectionName) : undefined;
}

/** The field a path ends in, if it ends in one rather than in a list position. */
function getFieldOfPath(path: JsonPath): string | undefined {
  const lastSegment = path.at(-1);
  return typeof lastSegment === 'string' ? lastSegment : undefined;
}

/** Location of an issue in the JSON, with the v3 section kept for sorting and grouping. */
export function locateInJson(path: JsonPath) {
  const section = getSectionOfPath(path);
  const column = getFieldOfPath(path);
  return {
    path,
    ...(section === undefined ? {} : { section }),
    ...(column === undefined ? {} : { column }),
  };
}

function toTypeMismatchIssue(zodIssue: z.core.$ZodIssue, path: JsonPath): ValidationIssue {
  const isTopLevelKeyMissing =
    path.length === 1 && zodIssue.code === 'invalid_type' && zodIssue.input === undefined;
  if (isTopLevelKeyMissing) {
    return createIssue({
      code: 'MISSING_SECTION',
      ...locateInJson(path),
      message: messages.missingSection(String(path[0])),
    });
  }
  const isListExpected = zodIssue.code === 'invalid_type' && zodIssue.expected === 'array';
  return createIssue({
    code: 'JSON_TYPE_MISMATCH',
    ...locateInJson(path),
    expectedDescription: isListExpected ? es.jsonFormats.list : es.jsonFormats.object,
    message: messages.jsonTypeMismatch(path.join('.')),
  });
}

/** Turns a Zod issue of the v4 contracts into a validation issue located by its JSON path. */
export function toJsonIssue(zodIssue: z.core.$ZodIssue, basePath: JsonPath = []): ValidationIssue {
  const path = [
    ...basePath,
    ...zodIssue.path.map((segment) => (typeof segment === 'number' ? segment : String(segment))),
  ];
  const params = fieldIssueParamsSchema.safeParse('params' in zodIssue ? zodIssue.params : {});
  if (!params.success || !isValidationIssueCode(params.data.issueCode)) {
    return toTypeMismatchIssue(zodIssue, path);
  }
  const code = params.data.issueCode;
  const location = locateInJson(path);
  return createIssue({
    code,
    ...location,
    receivedValue: params.data.receivedValue,
    expectedDescription: params.data.expectedDescription,
    message: buildFieldMessage(code, location.column ?? path.join('.')),
  });
}

/**
 * Adds the JSON path to an issue the shared rules raised against a row of
 * the domain trip, so it points at what the AI has to change.
 */
export function addJsonPath(issue: ValidationIssue, rowPaths: RowPathIndex): ValidationIssue {
  if (issue.section === undefined) {
    return issue;
  }
  const sectionPaths = rowPaths.get(issue.section);
  const rowPath = issue.rowNumber === undefined ? undefined : sectionPaths?.[issue.rowNumber - 1];
  const fallbackPath: JsonPath = [issue.section === 'itinerario' ? 'dias' : issue.section];
  const basePath = rowPath ?? fallbackPath;
  // A guide row is a text in a list, so its v3 column (`texto`, `titulo`) has no JSON key.
  const hasColumnKey =
    issue.column !== undefined && !(issue.section === 'guia' && rowPath !== undefined);
  const path = hasColumnKey ? [...basePath, issue.column] : basePath;
  return { ...issue, path };
}
