import type { z } from 'zod';
import { es } from '../../shared/i18n';
import { luggageEnum, tripPaceEnum } from '../enums';
import { createListFormat, isoDateFormat } from '../formats';
import {
  createJsonEnumFormat,
  createJsonIntegerFormat,
  createJsonListFormat,
  jsonBooleanFormat,
  jsonIsoDateFormat,
  jsonLocalDateTimeFormat,
  jsonTextFormat,
} from './jsonFormats';
import { defineJsonRecord, optionalField, requiredField } from './jsonRecord';

const MAXIMUM_TRAVELERS = 99;

/**
 * What the traveller tells the app in the trip form. The app writes it, so
 * it is never the AI's to get wrong: it goes into the prompt as variables and
 * into the trip as the fields the AI no longer repeats.
 */
export const tripRequestRecord = defineJsonRecord({
  destino: requiredField(jsonTextFormat),
  fecha_inicio: requiredField(jsonIsoDateFormat),
  fecha_fin: requiredField(jsonIsoDateFormat),
  viajeros: requiredField(createJsonIntegerFormat(1, MAXIMUM_TRAVELERS)),
  equipaje: requiredField(createJsonEnumFormat(luggageEnum)),
  llegada_fecha_hora: requiredField(jsonLocalDateTimeFormat),
  llegada_aeropuerto: requiredField(jsonTextFormat),
  llegada_aerolinea: optionalField(jsonTextFormat),
  salida_fecha_hora: requiredField(jsonLocalDateTimeFormat),
  salida_aeropuerto: requiredField(jsonTextFormat),
  salida_aerolinea: optionalField(jsonTextFormat),
  aloj_direccion: requiredField(jsonTextFormat),
  ritmo: requiredField(createJsonEnumFormat(tripPaceEnum)),
  dias_sin_actividades: optionalField(
    createJsonListFormat(createListFormat(isoDateFormat, es.formats.isoDate), {
      expectedDescription: es.formats.isoDate,
    }),
  ),
  imprescindibles: optionalField(jsonTextFormat),
  evitar: optionalField(jsonTextFormat),
  intereses: optionalField(jsonTextFormat),
  excursiones: requiredField(jsonBooleanFormat),
  dieta: optionalField(jsonTextFormat),
  criterio_entradas: optionalField(jsonTextFormat),
  /** The day the prompt was made: the trip's `generado_en` and every `fecha_verificacion`. */
  creada_en: requiredField(jsonIsoDateFormat),
});

export const tripRequestSchema = tripRequestRecord.schema;
export type ParsedTripRequest = z.output<typeof tripRequestSchema>;
