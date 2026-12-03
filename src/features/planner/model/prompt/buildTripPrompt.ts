// The prompt is the contract with the AI, not interface copy: it lives here in Spanish, next to
// the code that generates it, instead of in es.ts (ADR 0012).
import { countDaysBetween, formatTimeOfDay, type LocalDateTime } from '../../../../domain/schedule';
import {
  getRequiredAirportBufferMinutes,
  type PlannedFlight,
  type TravelMode,
  type TripPace,
  type TripRequest,
} from '../../../../domain/trip';
import { luggageEnum, PLAN_FORMAT, tripPaceEnum } from '../../../../schema';
import { describePlanStructure } from './planFieldGuide';

const NOT_GIVEN = 'sin indicar';

const DAILY_SCHEDULE_BY_PACE: Readonly<Record<TripPace, string>> = {
  relaxed:
    'empieza entre las 10:00 y las 10:30, con 4-5 paradas y un descanso de 1 h a media tarde, y termina tras la cena',
  normal: 'empieza entre las 09:30 y las 10:00, con 6-8 paradas, y termina tras la cena',
  active:
    'empieza entre las 09:00 y las 09:30, con 8-12 paradas, y termina tras la cena o un evento nocturno',
};

function formatDateTime(dateTime: LocalDateTime): string {
  return `${dateTime.date} ${formatTimeOfDay(dateTime.minutesOfDay)}`;
}

function describeFlight(flight: PlannedFlight): string {
  return `${formatDateTime(flight.dateTime)}, ${flight.airport}`;
}

/** Luggage, arrival and departure: by car there is no airport and luggage stays in the car. */
function describeTravelData(request: TripRequest): string[] {
  const { travel } = request;
  if (travel.mode === 'car') {
    return [
      '- Medio de transporte: coche',
      `- Llegada al alojamiento: ${formatDateTime(travel.arrival.dateTime)}`,
      `- Salida del alojamiento: ${formatDateTime(travel.departure.dateTime)}`,
    ];
  }
  return [
    `- Equipaje: ${luggageEnum.format.serialize(request.luggage)}`,
    `- Llegada: ${describeFlight(travel.arrival)}`,
    `- Salida: ${describeFlight(travel.departure)}`,
  ];
}

function orNotGiven(text: string | undefined): string {
  return text === undefined || text.trim() === '' ? NOT_GIVEN : text;
}

function describeTripData(request: TripRequest): string {
  const dayCount = countDaysBetween(request.startDate, request.endDate) + 1;
  return [
    '## DATOS DEL VIAJE',
    `- Destino: ${request.destination}`,
    `- Fechas: ${request.startDate} a ${request.endDate} (${String(dayCount)} días)`,
    `- Viajeros: ${String(request.travelerCount)}`,
    ...describeTravelData(request),
    `- Alojamiento: ${request.accommodationAddress}`,
    `- Ritmo: ${tripPaceEnum.format.serialize(request.pace)}`,
    `- Días sin actividades (solo llegada, salida o descanso): ${request.restDates.length > 0 ? request.restDates.join(', ') : 'ninguno'}`,
    `- Imprescindibles: ${orNotGiven(request.mustSee)}`,
    `- Evitar: ${orNotGiven(request.avoid)}`,
    `- Intereses: ${orNotGiven(request.interests)}`,
    `- Excursiones fuera de la ciudad: ${request.includesDayTrips ? 'sí' : 'no'}`,
    `- Dieta o alergias: ${orNotGiven(request.diet)}`,
    `- Criterio de entradas: ${orNotGiven(request.ticketPolicy)}`,
  ].join('\n');
}

function describeTravelRules(request: TripRequest): string[] {
  if (request.travel.mode === 'car') {
    return [
      '- Se llega y se sale en coche, desde el alojamiento: las paradas "llegada" y "salida" tienen como ref_id ALOJAMIENTO. La "llegada" empieza a la hora de llegada y la "salida", como tarde, a la hora de salida.',
      '- El coche se queda aparcado salvo en las excursiones fuera de la ciudad: entre paradas se va a pie o en transporte público.',
    ];
  }
  const bufferMinutes = getRequiredAirportBufferMinutes(request.luggage);
  const luggageRule =
    request.luggage === 'checkedBag'
      ? 'Con maleta facturada, si el último día hay actividades antes del vuelo, incluye una consigna cerca de la ruta.'
      : 'Con solo equipaje de mano, el último día no se vuelve al alojamiento.';
  return [
    `- Hay que estar en el aeropuerto ${String(bufferMinutes)} min antes de la salida del vuelo: la parada "salida" empieza a esa hora como tarde.`,
    `- ${luggageRule}`,
  ];
}

const DEPARTURE_FOR_SCHEDULE: Readonly<Record<TravelMode, string>> = {
  flight: 'a la salida hacia el aeropuerto',
  car: 'a la hora de salida',
};

const TAXI_AIRPORT_CASE: Readonly<Record<TravelMode, string>> = {
  flight: 'para el aeropuerto de noche o ',
  car: 'o ',
};

function describeRules(request: TripRequest): string {
  return [
    '## REGLAS FIJAS',
    ...describeTravelRules(request),
    '- 3 opciones por cada desayuno, comida y cena, mezclando gamas: al menos una económica y no más de una alta. A una merienda le basta una.',
    '- Nunca incluyas lugares de la lista "Evitar".',
    '',
    '## HORARIO DE CADA DÍA',
    `Con ritmo ${tripPaceEnum.format.serialize(request.pace)}, el día ${DAILY_SCHEDULE_BY_PACE[request.pace]}.`,
    `Ajústalo a los horarios de apertura, a los horarios de comida locales, a la hora del atardecer (miradores y paseos antes de anochecer, lo iluminado después), a una llegada tardía la noche anterior y ${DEPARTURE_FOR_SCHEDULE[request.travel.mode]}. Deja 20-30 min de margen repartido. No pases de unas 13 h de actividad al día.`,
    '',
    '## TRANSPORTE EN CADA TRAMO',
    '- A pie si son 20 min o menos, o hasta 30 si el paseo tiene interés propio.',
    '- Transporte público si a pie son más de 20-25 min o ahorra 10 min o más, contando la espera media, los transbordos (+5 min cada uno) y el tramo a pie hasta la parada.',
    `- Taxi/VTC si el transporte público está cerrado o pasa poco a esa hora, si ahorra 20 min o más, ${TAXI_AIRPORT_CASE[request.travel.mode]}cuando el margen es justo.`,
    '- Comprueba recorridos, horarios y desvíos vigentes (obras, líneas suspendidas).',
  ].join('\n');
}

const TRAVEL_RESEARCH: Readonly<Record<TravelMode, string>> = {
  flight: '8. Llegada y salida: el trayecto entre aeropuerto y alojamiento según la hora.',
  car: '8. Llegada y salida: dónde aparcar cerca del alojamiento, su precio por día y si hay zonas de tráfico restringido o de bajas emisiones.',
};

function describeResearch(travelMode: TravelMode): string {
  return [
    '## INVESTIGACIÓN (con búsquedas web actuales)',
    '1. Fechas: festivos locales y nacionales, y eventos con su horario de cada día.',
    '2. Lugares: en la web oficial o en al menos 2 fuentes recientes, el horario de cada fecha del viaje, días de cierre, precio de adulto, si exige reserva y la URL oficial de entradas. Si las fuentes discrepan, manda la oficial y añade un aviso.',
    '3. Cierres temporales: busca noticias de los últimos 12 meses sobre obras o cierres parciales de cada lugar ("cerrado por obras", "reabre", en el idioma local).',
    '4. Entradas: para cada lugar de pago, decide pagar o exterior según el criterio de entradas y justifícalo en una frase.',
    '5. Pase turístico: si existe, compara su precio con las entradas recomendadas más los traslados en transporte público, y recógelo en transporte como "pase turístico".',
    '6. Plan B por lluvia: para cada parada al aire libre, un lugar cubierto a 15 min o menos, abierto a esa hora.',
    '7. Comidas: 3 opciones a 10 min o menos de la ruta que abran ESE día con la cocina abierta a ESA hora, respetando la dieta.',
    TRAVEL_RESEARCH[travelMode],
    '9. Información práctica: transporte, apps de VTC, zonas con carteristas, propinas, enchufes, emergencias y calzado.',
  ].join('\n');
}

function describeFormat(travelMode: TravelMode): string {
  return [
    '## FORMATO DE LA RESPUESTA (obligatorio)',
    '- Responde SOLO con un bloque ```json que contenga un único objeto JSON válido. Nada de texto fuera del bloque.',
    `- La primera clave es "formato": "${PLAN_FORMAT}". Después: viaje, dias, lugares, restaurantes, transporte, info_practica y avisos.`,
    '- No escribas lo que calcula la app: horas de fin, día de la semana, amanecer y atardecer, enlaces de mapas, distancias, número de día ni orden de las paradas.',
    '- Nunca escribas textos de relleno como "VERIFICAR", "N/A" o "?".',
    '- Horas en formato 24 h; si un sitio cierra a medianoche, escribe 24:00.',
    '- Si la respuesta se corta, cuando te escriban "continúa" sigue exactamente desde el último carácter, sin repetir nada.',
    '',
    describePlanStructure(travelMode),
  ].join('\n');
}

const DEPARTURE_CHECK: Readonly<Record<TravelMode, string>> = {
  flight: '3. Se llega al aeropuerto con la antelación de la regla.',
  car: '3. La parada "salida" empieza como tarde a la hora de salida.',
};

function describeFinalChecks(travelMode: TravelMode): string {
  return [
    '## COMPROBACIONES FINALES (repásalas antes de responder)',
    '1. Ninguna visita ni comida cae en día u hora de cierre ni en un cierre temporal, contando su duración entera.',
    '2. Cada hora_inicio que escribas es posterior al final de la parada anterior más su traslado.',
    DEPARTURE_CHECK[travelMode],
    '4. Todos los ref_id, opciones_ids y plan_b_ref_id existen en lugares o restaurantes.',
    '5. Cada valor de una lista cerrada es exactamente uno de los permitidos.',
  ].join('\n');
}

/**
 * The prompt for the AI, from the trip form: who it is, the trip's data, the
 * planning rules and the exact JSON to answer with. The structure is written
 * from the v4 contracts themselves, so the prompt and the validator agree.
 */
export function buildTripPrompt(request: TripRequest): string {
  const travelMode = request.travel.mode;
  return [
    'Eres un planificador de viajes meticuloso. Investiga el destino y devuelve el plan del viaje como un objeto JSON que una app leerá de forma automática. Todo dato debe estar contrastado con fuentes actuales: nunca inventes. Responde en español.',
    describeTripData(request),
    describeRules(request),
    describeResearch(travelMode),
    describeFormat(travelMode),
    describeFinalChecks(travelMode),
  ].join('\n\n');
}
