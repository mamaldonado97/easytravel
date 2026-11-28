import { SCHEMA_VERSION, SECTION_NAMES, type SectionName } from '../../../schema';
import { fail, succeed, type Result } from '../../../shared/lib';
import { parseImportStructure, type SectionBlock } from './parseImportStructure';
import { isError, type ValidationIssue } from './validationIssue';

export interface CorrectionResult {
  /** The draft with the corrected sections swapped in, as a canonical full output. */
  readonly text: string;
  readonly replacedSections: readonly SectionName[];
}

/** Writes blocks back as a full v3 output, in canonical section order. */
export function serializeSectionBlocks(blocks: readonly SectionBlock[]): string {
  const orderedBlocks = SECTION_NAMES.flatMap((sectionName) =>
    blocks.filter((block) => block.sectionName === sectionName),
  );
  const sectionTexts = orderedBlocks.map((block) =>
    [
      `===TABLA:${block.sectionName}===`,
      ...block.lines.map((line) => line.text),
      `===FIN:${block.sectionName}===`,
    ].join('\n'),
  );
  return [`===INICIO_SALIDA v${SCHEMA_VERSION}===`, ...sectionTexts, '===FIN_SALIDA==='].join('\n');
}

/**
 * Replaces, in a draft, only the sections a correction text brings. A
 * correction that is itself a full output replaces the whole draft. The
 * result still has to be validated as a whole.
 */
export function applyCorrectionToDraft(
  draftText: string,
  correctionText: string,
): Result<CorrectionResult, readonly ValidationIssue[]> {
  const correction = parseImportStructure(correctionText);
  const correctionErrors = correction.issues.filter(isError);
  if (correctionErrors.length > 0) {
    return fail(correctionErrors);
  }
  const replacedSections = correction.blocks.map((block) => block.sectionName);
  if (correction.kind === 'fullOutput') {
    return succeed({ text: correctionText, replacedSections });
  }
  const draft = parseImportStructure(draftText);
  const keptDraftBlocks = draft.blocks.filter(
    (block) => !replacedSections.includes(block.sectionName),
  );
  return succeed({
    text: serializeSectionBlocks([...keptDraftBlocks, ...correction.blocks]),
    replacedSections,
  });
}
