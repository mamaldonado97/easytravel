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

// A line that only opens or closes a code block.
const CODE_FENCE_LINE_PATTERN = /^[ \t]*```[\w-]*[ \t]*$/;

/**
 * Keeps only what is inside code blocks, joined, when the answer has any: the
 * parts of an answer cut and resumed with "continúa" come each in its own
 * block, with sentences in between. Each line keeps its place, blanked when
 * dropped, so line numbers still point at the pasted text.
 */
function keepCodeBlocks(text: string): string {
  const lines = text.split('\n');
  if (!lines.some((line) => CODE_FENCE_LINE_PATTERN.test(line))) {
    return text;
  }
  let isInBlock = false;
  return lines
    .map((line) => {
      if (CODE_FENCE_LINE_PATTERN.test(line)) {
        isInBlock = !isInBlock;
        return '';
      }
      return isInBlock ? line : '';
    })
    .join('\n');
}

/** Whether the JSON stops before closing every object, list or string it opened. */
export function isCutShort(jsonText: string): boolean {
  let depth = 0;
  let isInString = false;
  let isEscaped = false;
  for (const character of jsonText) {
    if (isInString) {
      if (isEscaped) {
        isEscaped = false;
      } else if (character === '\\') {
        isEscaped = true;
      } else if (character === '"') {
        isInString = false;
      }
    } else if (character === '"') {
      isInString = true;
    } else if (character === '{' || character === '[') {
      depth += 1;
    } else if (character === '}' || character === ']') {
      depth -= 1;
    }
  }
  return isInString || depth > 0;
}

/**
 * Where the JSON starts and ends: an object, or a list when one comes first
 * (a guide answered as the bare list of places).
 */
function findJsonBounds(text: string): { readonly start: number; readonly end: number } {
  const objectStart = text.indexOf('{');
  const listStart = text.indexOf('[');
  const isList = listStart !== -1 && (objectStart === -1 || listStart < objectStart);
  return isList
    ? { start: listStart, end: text.lastIndexOf(']') }
    : { start: objectStart, end: text.lastIndexOf('}') };
}

function createTruncatedIssue(): ValidationIssue {
  return createIssue({
    code: 'JSON_TRUNCATED',
    message: es.importValidation.messages.jsonTruncated,
  });
}

/**
 * Finds the JSON object in what the AI answered: inside one or several code
 * blocks (an answer resumed with "continúa") or with sentences around it,
 * from the first `{` to the last `}`. An answer that stops halfway is told
 * apart from one that is badly written.
 */
export function extractJsonValue(answerText: string): Result<unknown, ValidationIssue> {
  const text = keepCodeBlocks(answerText);
  const { start, end } = findJsonBounds(text);
  if (start === -1) {
    return fail(
      createIssue({ code: 'JSON_NOT_FOUND', message: es.importValidation.messages.jsonNotFound }),
    );
  }
  if (end < start) {
    return fail(createTruncatedIssue());
  }
  const jsonText = removeTrailingCommas(text.slice(start, end + 1));
  try {
    return succeed(JSON.parse(jsonText) as unknown);
  } catch (parseError) {
    if (isCutShort(text.slice(start))) {
      return fail(createTruncatedIssue());
    }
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

/**
 * The top-level JSON objects of a text, in order, as text: an answer with a
 * correction pasted below it holds two. An answer cut and resumed with
 * "continúa" is still one, since its parts only close together.
 */
export function splitJsonObjects(answerText: string): string[] {
  const text = keepCodeBlocks(answerText);
  const objects: string[] = [];
  let depth = 0;
  let start = -1;
  let isInString = false;
  let isEscaped = false;
  for (let index = 0; index < text.length; index += 1) {
    const character = text.charAt(index);
    if (isInString) {
      if (isEscaped) {
        isEscaped = false;
      } else if (character === '\\') {
        isEscaped = true;
      } else if (character === '"') {
        isInString = false;
      }
    } else if (character === '"') {
      isInString = depth > 0;
    } else if (character === '{' || character === '[') {
      start = depth === 0 ? index : start;
      depth += 1;
    } else if ((character === '}' || character === ']') && depth > 0) {
      depth -= 1;
      // A top-level list (a guide sent as the bare list of places) is not split into its items.
      if (depth === 0 && text.charAt(start) === '{') {
        objects.push(text.slice(start, index + 1));
      }
    }
  }
  return objects;
}
