import type { TransportOption } from '../../domain/trip';
import { transportKindEnum } from '../enums';
import { booleanFormat, decimalFormat, textFormat, urlFormat } from '../formats';
import { transportIdFormat } from '../ids';
import { defineSection, optionalColumn, requiredColumn } from '../sectionDefinition';

export const transporteSection = defineSection({
  sectionName: 'transporte',
  columns: {
    id: requiredColumn(transportIdFormat),
    tipo: requiredColumn(transportKindEnum.format),
    descripcion: requiredColumn(textFormat),
    precio: optionalColumn(decimalFormat),
    horario: optionalColumn(textFormat),
    recomendado: requiredColumn(booleanFormat),
    url: optionalColumn(urlFormat),
    fuente: optionalColumn(urlFormat),
  },
  toDomain: (row): TransportOption => ({
    id: row.id,
    kind: row.tipo,
    description: row.descripcion,
    price: row.precio,
    schedule: row.horario,
    isRecommended: row.recomendado,
    url: row.url,
    sourceUrl: row.fuente,
  }),
  toParsedRow: (option) => ({
    id: option.id,
    tipo: option.kind,
    descripcion: option.description,
    precio: option.price,
    horario: option.schedule,
    recomendado: option.isRecommended,
    url: option.url,
    fuente: option.sourceUrl,
  }),
});
