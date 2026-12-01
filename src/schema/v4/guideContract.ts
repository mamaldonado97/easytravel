import { z } from 'zod';
import { placeIdFormat } from '../ids';
import { createJsonIdFormat, jsonTextFormat } from './jsonFormats';
import { defineJsonRecord, requiredField } from './jsonRecord';

/** Sections per place, in the order of `GUIDE_SECTION_TOPICS_IN_ORDER`. */
export const GUIDE_SECTIONS_PER_PLACE = 5;

/** Value of `formato` in the AI's answer to the optional guide prompt. */
export const GUIDE_FORMAT = 'wayze-guia-v4';

const guideTextField = defineJsonRecord({ texto: requiredField(jsonTextFormat) }).shape.texto;

/**
 * The guide of one place: its sections in the fixed order of
 * `GUIDE_SECTION_TOPICS_IN_ORDER`, so the AI never writes titles or numbers.
 */
export const guidePlaceSchema = z.object({
  lugar_id: defineJsonRecord({ lugar_id: requiredField(createJsonIdFormat(placeIdFormat)) }).shape
    .lugar_id,
  apartados: z.array(guideTextField),
});

export const guideEntriesSchema = z.array(guidePlaceSchema);

export type ParsedGuidePlace = z.output<typeof guidePlaceSchema>;
