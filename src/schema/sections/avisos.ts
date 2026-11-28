import type { TripNotice } from '../../domain/trip';
import { noticeKindEnum } from '../enums';
import { textFormat } from '../formats';
import { noticeReferenceIdFormat } from '../ids';
import { defineSection, optionalColumn, requiredColumn } from '../sectionDefinition';

export const avisosSection = defineSection({
  sectionName: 'avisos',
  columns: {
    tipo: requiredColumn(noticeKindEnum.format),
    mensaje: requiredColumn(textFormat),
    ref_id: optionalColumn(noticeReferenceIdFormat),
  },
  toDomain: (row): TripNotice => ({
    kind: row.tipo,
    message: row.mensaje,
    refId: row.ref_id,
  }),
  toParsedRow: (notice) => ({
    tipo: notice.kind,
    mensaje: notice.message,
    ref_id: notice.refId,
  }),
});
