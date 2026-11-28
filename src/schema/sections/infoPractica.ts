import type { PracticalInfo } from '../../domain/trip';
import { practicalInfoCategoryEnum } from '../enums';
import { textFormat, urlFormat } from '../formats';
import { defineSection, optionalColumn, requiredColumn } from '../sectionDefinition';

export const infoPracticaSection = defineSection({
  sectionName: 'info_practica',
  columns: {
    categoria: requiredColumn(practicalInfoCategoryEnum.format),
    dato: requiredColumn(textFormat),
    fuente: optionalColumn(urlFormat),
  },
  toDomain: (row): PracticalInfo => ({
    category: row.categoria,
    fact: row.dato,
    sourceUrl: row.fuente,
  }),
  toParsedRow: (info) => ({
    categoria: info.category,
    dato: info.fact,
    fuente: info.sourceUrl,
  }),
});
