import type { TripMeta } from '../../domain/trip';
import { isoDateFormat, schemaVersionFormat, textFormat } from '../formats';
import { defineSection, requiredColumn } from '../sectionDefinition';

export const metaSection = defineSection({
  sectionName: 'meta',
  minimumRowCount: 1,
  maximumRowCount: 1,
  columns: {
    schema_version: requiredColumn(schemaVersionFormat),
    destino: requiredColumn(textFormat),
    fecha_inicio: requiredColumn(isoDateFormat),
    fecha_fin: requiredColumn(isoDateFormat),
    generado_en: requiredColumn(isoDateFormat),
  },
  toDomain: (row): TripMeta => ({
    schemaVersion: row.schema_version,
    destination: row.destino,
    startDate: row.fecha_inicio,
    endDate: row.fecha_fin,
    generatedOn: row.generado_en,
  }),
  toParsedRow: (meta) => ({
    schema_version: meta.schemaVersion,
    destino: meta.destination,
    fecha_inicio: meta.startDate,
    fecha_fin: meta.endDate,
    generado_en: meta.generatedOn,
  }),
});
