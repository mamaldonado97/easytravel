import { es } from '../../../../shared/i18n';
import { fail, succeed, type Result } from '../../../../shared/lib';
import { createIssue, type ValidationIssue } from '../validationIssue';

const LINE_AND_COLUMN_PATTERN = /line (\d+) column (\d+)/;
const POSITION_PATTERN = /position (\d+)/;

const WHITESPACE_CHARACTERS = new Set([' ', '\n', '\r', '\t']);
const CLOSING_CHARACTERS = new Set(['}', ']']);

function isClosingNext(text: string, fromIndex: number): boolean {
  let index = fromIndex;
  while (WHITESPACE_CHARACTERS.has(text.charAt(index))) {
    index += 1;
  }
  return CLOSING_CHARACTERS.has(text.charAt(index));
}

/**
 * Drops commas right before `}` or `]`, outside strings: the most common slip
 * of a model writing JSON by hand, and harmless to fix.
 */
export function removeTrailingCommas(jsonText: string): string {
  let result = '';
  let isInString = false;
  let isEscaped = false;
  for (let index = 0; index < jsonText.length; index += 1) {
    const character = jsonText.charAt(index);
    if (isInString) {
      if (isEscaped) {
        isEscaped = false;
      } else if (character === '\\') {
        isEscaped = true;
      } else if (character === '"') {
        isInString = false;
      }
      result += character;
      continue;
    }
    if (character === ',' && isClosingNext(jsonText, index + 1)) {
      continue;
    }
    isInString = character === '"';
    result += character;
  }
  return result;
}

function countLines(text: string): number {
  return text.split('\n').length;
}

/** Line of the pasted text where `JSON.parse` stopped, if its message says so. */
function findErrorLine(params: {
  readonly message: string;
  readonly jsonText: string;
  readonly linesBefore: number;
}): number | undefined {
  const lineAndColumn = LINE_AND_COLUMN_PATTERN.exec(params.message);
  if (lineAndColumn !== null) {
    return params.linesBefore + Number(lineAndColumn[1]);
  }
  const position = POSITION_PATTERN.exec(params.message);
  if (position === null) {
    return undefined;
  }
  return params.linesBefore + countLines(params.jsonText.slice(0, Number(position[1])));
}

/**
 * Finds the JSON object in what the AI answered: inside a code block or with
 * sentences around it, from the first `{` to the last `}`.
 */
export function extractJsonValue(text: string): Result<unknown, ValidationIssue> {
  const start = text.indexOf('{');
  const end = text.lastIndexOf('}');
  if (start === -1 || end < start) {
    return fail(
      createIssue({ code: 'JSON_NOT_FOUND', message: es.importValidation.messages.jsonNotFound }),
    );
  }
  const jsonText = removeTrailingCommas(text.slice(start, end + 1));
  try {
    return succeed(JSON.parse(jsonText) as unknown);
  } catch (parseError) {
    const message = parseError instanceof Error ? parseError.message : '';
    const lineNumber = findErrorLine({
      message,
      jsonText,
      linesBefore: countLines(text.slice(0, start)) - 1,
    });
    return fail(
      createIssue({
        code: 'JSON_SYNTAX_ERROR',
        ...(lineNumber === undefined ? {} : { lineNumber }),
        message: es.importValidation.messages.jsonSyntaxError,
      }),
    );
  }
}
