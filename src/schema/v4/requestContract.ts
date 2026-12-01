import type { z } from 'zod';
import type { TripRequest } from '../../domain/trip';
import { es } from '../../shared/i18n';
import { luggageEnum, tripPaceEnum } from '../enums';
import { createListFormat, isoDateFormat, localDateTimeFormat } from '../formats';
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

/** The form as the domain sees it, from its validated JSON. */
export function toTripRequest(parsed: ParsedTripRequest): TripRequest {
  return {
    destination: parsed.destino,
    startDate: parsed.fecha_inicio,
    endDate: parsed.fecha_fin,
    travelerCount: parsed.viajeros,
    luggage: parsed.equipaje,
    arrival: {
      dateTime: parsed.llegada_fecha_hora,
      airport: parsed.llegada_aeropuerto,
      airline: parsed.llegada_aerolinea,
    },
    departure: {
      dateTime: parsed.salida_fecha_hora,
      airport: parsed.salida_aeropuerto,
      airline: parsed.salida_aerolinea,
    },
    accommodationAddress: parsed.aloj_direccion,
    pace: parsed.ritmo,
    restDates: parsed.dias_sin_actividades ?? [],
    mustSee: parsed.imprescindibles,
    avoid: parsed.evitar,
    interests: parsed.intereses,
    includesDayTrips: parsed.excursiones,
    diet: parsed.dieta,
    ticketPolicy: parsed.criterio_entradas,
    createdOn: parsed.creada_en,
  };
}

/** The `solicitud` saved with a v4 trip: the form, in the contract's Spanish keys. */
export function serializeTripRequest(request: TripRequest): Readonly<Record<string, unknown>> {
  return {
    destino: request.destination,
    fecha_inicio: request.startDate,
    fecha_fin: request.endDate,
    viajeros: request.travelerCount,
    equipaje: luggageEnum.format.serialize(request.luggage),
    llegada_fecha_hora: localDateTimeFormat.serialize(request.arrival.dateTime),
    llegada_aeropuerto: request.arrival.airport,
    llegada_aerolinea: request.arrival.airline ?? null,
    salida_fecha_hora: localDateTimeFormat.serialize(request.departure.dateTime),
    salida_aeropuerto: request.departure.airport,
    salida_aerolinea: request.departure.airline ?? null,
    aloj_direccion: request.accommodationAddress,
    ritmo: tripPaceEnum.format.serialize(request.pace),
    dias_sin_actividades: request.restDates,
    imprescindibles: request.mustSee ?? null,
    evitar: request.avoid ?? null,
    intereses: request.interests ?? null,
    excursiones: request.includesDayTrips,
    dieta: request.diet ?? null,
    criterio_entradas: request.ticketPolicy ?? null,
    creada_en: request.createdOn,
  };
}
