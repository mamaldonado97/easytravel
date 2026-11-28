import type { ItineraryStop } from '../../domain/trip';
import { stopKindEnum, transferModeEnum } from '../enums';
import {
  createIntegerFormat,
  decimalFormat,
  isoDateFormat,
  nonNegativeIntegerFormat,
  textFormat,
  timeOfDayFormat,
} from '../formats';
import { placeIdFormat, restaurantIdListFormat, stopReferenceIdFormat } from '../ids';
import { defineSection, optionalColumn, requiredColumn } from '../sectionDefinition';

const MAXIMUM_TRIP_DAYS = 60;
const MAXIMUM_STOPS_PER_DAY = 99;

export const itinerarioSection = defineSection({
  sectionName: 'itinerario',
  minimumRowCount: 1,
  columns: {
    dia: requiredColumn(createIntegerFormat(1, MAXIMUM_TRIP_DAYS)),
    fecha: requiredColumn(isoDateFormat),
    orden: requiredColumn(createIntegerFormat(1, MAXIMUM_STOPS_PER_DAY)),
    hora_inicio: requiredColumn(timeOfDayFormat),
    hora_fin: requiredColumn(timeOfDayFormat),
    duracion_min: requiredColumn(nonNegativeIntegerFormat),
    tipo: requiredColumn(stopKindEnum.format),
    ref_id: requiredColumn(stopReferenceIdFormat),
    titulo: requiredColumn(textFormat),
    opciones_ids: optionalColumn(restaurantIdListFormat),
    plan_b_ref_id: optionalColumn(placeIdFormat),
    traslado_modo: requiredColumn(transferModeEnum.format),
    traslado_min: requiredColumn(nonNegativeIntegerFormat),
    traslado_distancia_m: requiredColumn(nonNegativeIntegerFormat),
    traslado_coste_pp: requiredColumn(decimalFormat),
    traslado_detalle: optionalColumn(textFormat),
    notas: optionalColumn(textFormat),
  },
  toDomain: (row): ItineraryStop => ({
    dayNumber: row.dia,
    date: row.fecha,
    order: row.orden,
    startTime: row.hora_inicio,
    endTime: row.hora_fin,
    durationMinutes: row.duracion_min,
    kind: row.tipo,
    refId: row.ref_id,
    title: row.titulo,
    mealOptionIds: row.opciones_ids ?? [],
    rainPlanPlaceId: row.plan_b_ref_id,
    transferToNext: {
      mode: row.traslado_modo,
      minutes: row.traslado_min,
      distanceMeters: row.traslado_distancia_m,
      costPerPerson: row.traslado_coste_pp,
      detail: row.traslado_detalle,
    },
    notes: row.notas,
  }),
  toParsedRow: (stop) => ({
    dia: stop.dayNumber,
    fecha: stop.date,
    orden: stop.order,
    hora_inicio: stop.startTime,
    hora_fin: stop.endTime,
    duracion_min: stop.durationMinutes,
    tipo: stop.kind,
    ref_id: stop.refId,
    titulo: stop.title,
    opciones_ids: stop.mealOptionIds.length > 0 ? stop.mealOptionIds : undefined,
    plan_b_ref_id: stop.rainPlanPlaceId,
    traslado_modo: stop.transferToNext.mode,
    traslado_min: stop.transferToNext.minutes,
    traslado_distancia_m: stop.transferToNext.distanceMeters,
    traslado_coste_pp: stop.transferToNext.costPerPerson,
    traslado_detalle: stop.transferToNext.detail,
    notas: stop.notes,
  }),
});
