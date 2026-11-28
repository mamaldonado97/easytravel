import { SCHEMA_VERSION, SECTION_NAMES, type SectionName } from '../../../schema';
import { es } from '../../../shared/i18n';
import { createIssue, type ValidationIssue } from './validationIssue';

export interface SourceLine {
  readonly text: string;
  readonly lineNumber: number;
}

/** The lines between `===TABLA:x===` and `===FIN:x===`. */
export interface SectionBlock {
  readonly sectionName: SectionName;
  readonly startLineNumber: number;
  readonly lines: readonly SourceLine[];
}

/** A full prompt output, or a correction carrying only some complete sections. */
export type ImportTextKind = 'fullOutput' | 'correction';

export interface ImportStructure {
  readonly kind: ImportTextKind;
  /** One block per section that opened and closed correctly, in the order they appeared. */
  readonly blocks: readonly SectionBlock[];
  readonly issues: readonly ValidationIssue[];
  /** Sections that are present but whose content cannot be trusted (unclosed, repeated). */
  readonly failedSections: ReadonlySet<SectionName>;
  readonly hasUnsupportedVersion: boolean;
}

const START_MARKER = /^===INICIO_SALIDA v(\S*)===$/;
const END_MARKER = /^===FIN_SALIDA===$/;
const TABLE_START_MARKER = /^===TABLA:([^=]*)===$/;
const TABLE_END_MARKER = /^===FIN:([^=]*)===$/;
const RESUME_MARKER = /^===REANUDA:([^=]*)===$/;
const CONTINUE_MARKER = /^===CONTINUA===$/;
const CODE_FENCE = /^```[\w-]*$/;
const BYTE_ORDER_MARK = String.fromCharCode(0xfeff);

interface OpenBlock {
  readonly sectionName: string;
  readonly startLineNumber: number;
  readonly lines: SourceLine[];
}

interface ScanState {
  readonly issues: ValidationIssue[];
  readonly closedBlocks: SectionBlock[];
  /** Every section that was opened, in order, even if it never closed. */
  readonly openedSections: { sectionName: SectionName; lineNumber: number }[];
  readonly unclosedSections: Set<SectionName>;
  openBlock: OpenBlock | undefined;
  pendingResumeSection: string | undefined;
  startMarkerLineNumber: number | undefined;
  endMarkerLineNumber: number | undefined;
  unsupportedVersion: string | undefined;
  isInsideOutsideTextRun: boolean;
}

function isSectionName(name: string): name is SectionName {
  return (SECTION_NAMES as readonly string[]).includes(name);
}

function isIgnorableLine(text: string): boolean {
  return text === '' || CODE_FENCE.test(text) || CONTINUE_MARKER.test(text);
}

function isMarkerLine(text: string): boolean {
  return [START_MARKER, END_MARKER, TABLE_START_MARKER, RESUME_MARKER].some((marker) =>
    marker.test(text),
  );
}

function toSourceLines(text: string): SourceLine[] {
  const withoutByteOrderMark = text.startsWith(BYTE_ORDER_MARK) ? text.slice(1) : text;
  return withoutByteOrderMark
    .split(/\r?\n/)
    .map((lineText, index) => ({ text: lineText.trim(), lineNumber: index + 1 }));
}

function reportOutsideText(state: ScanState, line: SourceLine): void {
  if (state.isInsideOutsideTextRun) {
    return;
  }
  state.isInsideOutsideTextRun = true;
  state.issues.push(
    createIssue({
      code: 'TEXT_OUTSIDE_MARKERS',
      lineNumber: line.lineNumber,
      receivedValue: line.text,
      message: es.importValidation.messages.textOutsideMarkers,
    }),
  );
}

function reportUnclosedBlock(state: ScanState, block: OpenBlock): void {
  if (!isSectionName(block.sectionName)) {
    return;
  }
  state.unclosedSections.add(block.sectionName);
  state.issues.push(
    createIssue({
      code: 'UNCLOSED_SECTION',
      section: block.sectionName,
      lineNumber: block.startLineNumber,
      message: es.importValidation.messages.unclosedSection(block.sectionName),
    }),
  );
}

function closeOpenBlock(state: ScanState, block: OpenBlock): void {
  state.openBlock = undefined;
  if (isSectionName(block.sectionName)) {
    state.closedBlocks.push({
      sectionName: block.sectionName,
      startLineNumber: block.startLineNumber,
      lines: block.lines,
    });
  }
}

function handleLineInsideBlock(state: ScanState, block: OpenBlock, line: SourceLine): boolean {
  const tableEnd = TABLE_END_MARKER.exec(line.text);
  if (tableEnd !== null) {
    if (tableEnd[1] === block.sectionName) {
      closeOpenBlock(state, block);
    } else {
      reportUnclosedBlock(state, block);
      state.openBlock = undefined;
    }
    return true;
  }
  if (isMarkerLine(line.text)) {
    // A new marker before ===FIN:x=== means the section was cut; let the marker be handled outside.
    reportUnclosedBlock(state, block);
    state.openBlock = undefined;
    return false;
  }
  block.lines.push(line);
  return true;
}

function checkResumeMarker(state: ScanState, sectionName: string, line: SourceLine): void {
  const resumedSection = state.pendingResumeSection;
  state.pendingResumeSection = undefined;
  if (resumedSection === undefined || resumedSection === sectionName) {
    return;
  }
  state.issues.push(
    createIssue({
      code: 'RESUME_MARKER_MISMATCH',
      ...(isSectionName(sectionName) ? { section: sectionName } : {}),
      lineNumber: line.lineNumber,
      receivedValue: sectionName,
      expectedDescription: resumedSection,
      message: es.importValidation.messages.resumeMarkerMismatch(resumedSection, sectionName),
    }),
  );
}

function openSection(state: ScanState, sectionName: string, line: SourceLine): void {
  checkResumeMarker(state, sectionName, line);
  if (state.endMarkerLineNumber !== undefined) {
    reportOutsideText(state, line);
  }
  state.openBlock = { sectionName, startLineNumber: line.lineNumber, lines: [] };
  if (isSectionName(sectionName)) {
    state.openedSections.push({ sectionName, lineNumber: line.lineNumber });
    return;
  }
  state.issues.push(
    createIssue({
      code: 'UNKNOWN_SECTION',
      lineNumber: line.lineNumber,
      receivedValue: sectionName,
      expectedDescription: es.formats.oneOf(SECTION_NAMES),
      message: es.importValidation.messages.unknownSection(sectionName),
    }),
  );
}

function handleLineOutsideBlock(state: ScanState, line: SourceLine): void {
  const startMarker = START_MARKER.exec(line.text);
  const tableStart = TABLE_START_MARKER.exec(line.text);
  const resumeMarker = RESUME_MARKER.exec(line.text);
  if (startMarker !== null) {
    state.startMarkerLineNumber ??= line.lineNumber;
    const version = startMarker[1] ?? '';
    if (version !== SCHEMA_VERSION) {
      state.unsupportedVersion = version;
    }
  } else if (END_MARKER.test(line.text)) {
    state.endMarkerLineNumber = line.lineNumber;
  } else if (resumeMarker !== null) {
    state.pendingResumeSection = resumeMarker[1] ?? '';
  } else if (tableStart !== null) {
    openSection(state, tableStart[1] ?? '', line);
  } else {
    reportOutsideText(state, line);
    return;
  }
  state.isInsideOutsideTextRun = false;
}

function scanLines(lines: readonly SourceLine[]): ScanState {
  const state: ScanState = {
    issues: [],
    closedBlocks: [],
    openedSections: [],
    unclosedSections: new Set(),
    openBlock: undefined,
    pendingResumeSection: undefined,
    startMarkerLineNumber: undefined,
    endMarkerLineNumber: undefined,
    unsupportedVersion: undefined,
    isInsideOutsideTextRun: false,
  };
  for (const line of lines) {
    if (isIgnorableLine(line.text)) {
      continue;
    }
    const block = state.openBlock;
    const wasHandledByBlock = block !== undefined && handleLineInsideBlock(state, block, line);
    if (!wasHandledByBlock) {
      handleLineOutsideBlock(state, line);
    }
  }
  if (state.openBlock !== undefined) {
    reportUnclosedBlock(state, state.openBlock);
  }
  return state;
}

/** Keeps the first block of each section and reports the repeated ones. */
function removeDuplicateBlocks(state: ScanState, failedSections: Set<SectionName>): SectionBlock[] {
  const seenSections = new Set<SectionName>();
  const uniqueBlocks: SectionBlock[] = [];
  for (const opened of state.openedSections) {
    if (seenSections.has(opened.sectionName)) {
      failedSections.add(opened.sectionName);
      state.issues.push(
        createIssue({
          code: 'DUPLICATE_SECTION',
          section: opened.sectionName,
          lineNumber: opened.lineNumber,
          message: es.importValidation.messages.duplicateSection(opened.sectionName),
        }),
      );
    }
    seenSections.add(opened.sectionName);
  }
  for (const block of state.closedBlocks) {
    const isFirstOfItsSection = !uniqueBlocks.some(
      (uniqueBlock) => uniqueBlock.sectionName === block.sectionName,
    );
    if (isFirstOfItsSection && !failedSections.has(block.sectionName)) {
      uniqueBlocks.push(block);
    }
  }
  return uniqueBlocks;
}

function detectKind(state: ScanState): ImportTextKind {
  const openedSectionNames = new Set(state.openedSections.map((opened) => opened.sectionName));
  const hasEverySection = openedSectionNames.size === SECTION_NAMES.length;
  const isCorrection =
    state.startMarkerLineNumber === undefined && openedSectionNames.size > 0 && !hasEverySection;
  return isCorrection ? 'correction' : 'fullOutput';
}

function checkFullOutputFrame(state: ScanState): void {
  const { messages } = es.importValidation;
  if (state.startMarkerLineNumber === undefined) {
    state.issues.push(
      createIssue({ code: 'MISSING_START_MARKER', message: messages.missingStartMarker }),
    );
  }
  if (state.endMarkerLineNumber === undefined) {
    state.issues.push(
      createIssue({ code: 'MISSING_END_MARKER', message: messages.missingEndMarker }),
    );
  }
  const openedSectionNames = new Set(state.openedSections.map((opened) => opened.sectionName));
  for (const sectionName of SECTION_NAMES) {
    if (!openedSectionNames.has(sectionName)) {
      state.issues.push(
        createIssue({
          code: 'MISSING_SECTION',
          section: sectionName,
          message: messages.missingSection(sectionName),
        }),
      );
    }
  }
}

function checkSectionOrder(state: ScanState): void {
  let highestIndexSoFar = -1;
  for (const opened of state.openedSections) {
    const canonicalIndex = SECTION_NAMES.indexOf(opened.sectionName);
    if (canonicalIndex < highestIndexSoFar) {
      state.issues.push(
        createIssue({
          code: 'SECTION_OUT_OF_ORDER',
          section: opened.sectionName,
          lineNumber: opened.lineNumber,
          expectedDescription: SECTION_NAMES.join(', '),
          message: es.importValidation.messages.sectionOutOfOrder(
            opened.sectionName,
            SECTION_NAMES,
          ),
        }),
      );
    }
    highestIndexSoFar = Math.max(highestIndexSoFar, canonicalIndex);
  }
}

function buildUnsupportedVersionStructure(receivedVersion: string): ImportStructure {
  return {
    kind: 'fullOutput',
    blocks: [],
    failedSections: new Set(),
    hasUnsupportedVersion: true,
    issues: [
      createIssue({
        code: 'UNSUPPORTED_SCHEMA_VERSION',
        receivedValue: receivedVersion,
        expectedDescription: SCHEMA_VERSION,
        message: es.importValidation.messages.unsupportedSchemaVersion(
          receivedVersion,
          SCHEMA_VERSION,
        ),
      }),
    ],
  };
}

/**
 * Layer 1. Splits pasted text into section blocks and checks the frame around
 * them. Accepts several AI responses pasted together (code fences,
 * `===CONTINUA===` and `===REANUDA:x===` are understood) and correction texts
 * that carry only some sections.
 */
export function parseImportStructure(text: string): ImportStructure {
  const state = scanLines(toSourceLines(text));
  if (state.unsupportedVersion !== undefined) {
    return buildUnsupportedVersionStructure(state.unsupportedVersion);
  }
  const failedSections = new Set(state.unclosedSections);
  const blocks = removeDuplicateBlocks(state, failedSections);
  const kind = detectKind(state);
  if (kind === 'fullOutput') {
    checkFullOutputFrame(state);
    checkSectionOrder(state);
  }
  return { kind, blocks, issues: state.issues, failedSections, hasUnsupportedVersion: false };
}
