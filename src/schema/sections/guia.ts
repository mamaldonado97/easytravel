import type { GuideSection } from '../../domain/trip';
import { guideSectionTopicEnum } from '../enums';
import { createIntegerFormat, textFormat } from '../formats';
import { placeIdFormat } from '../ids';
import { defineSection, requiredColumn } from '../sectionDefinition';

export const GUIDE_SECTIONS_PER_PLACE = 5;

export const guiaSection = defineSection({
  sectionName: 'guia',
  columns: {
    lugar_id: requiredColumn(placeIdFormat),
    orden: requiredColumn(createIntegerFormat(1, GUIDE_SECTIONS_PER_PLACE)),
    titulo: requiredColumn(guideSectionTopicEnum.format),
    texto: requiredColumn(textFormat),
  },
  toDomain: (row): GuideSection => ({
    placeId: row.lugar_id,
    order: row.orden,
    topic: row.titulo,
    text: row.texto,
  }),
  toParsedRow: (section) => ({
    lugar_id: section.placeId,
    orden: section.order,
    titulo: section.topic,
    texto: section.text,
  }),
});
