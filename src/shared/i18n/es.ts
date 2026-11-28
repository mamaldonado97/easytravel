/** Every user-facing string lives here so the UI never hardcodes copy. */

function quote(text: string): string {
  return `«${text}»`;
}

function joinWithCommas(values: readonly string[]): string {
  return values.join(', ');
}

function pluralize(count: number, singular: string, plural: string): string {
  return `${String(count)} ${count === 1 ? singular : plural}`;
}

export const es = {
  appName: 'EasyTravel',
  home: {
    title: 'Mis viajes',
    emptyState: 'Todavía no tienes viajes. Importa el primero para empezar.',
  },

  /** Descriptions of what a CSV cell must contain, shown as "expected" in validation issues. */
  formats: {
    text: 'un texto (si no se conoce, vacío y anotado en campos_sin_verificar)',
    isoDate: 'una fecha AAAA-MM-DD, por ejemplo 2026-12-11',
    timeOfDay: 'una hora HH:MM en 24 h, por ejemplo 09:30',
    localDateTime: 'una fecha y hora AAAA-MM-DD HH:MM, por ejemplo 2026-12-11 23:55',
    decimal: 'un número con punto decimal, sin moneda ni separador de miles (12.5)',
    integerInRange: (minimum: number, maximum: number) =>
      maximum >= Number.MAX_SAFE_INTEGER
        ? `un número entero mayor o igual que ${String(minimum)}`
        : `un número entero entre ${String(minimum)} y ${String(maximum)}`,
    latitude: 'una latitud en grados decimales con 6 decimales (38.716677)',
    longitude: 'una longitud en grados decimales con 6 decimales (-9.138248)',
    boolean: 'si o no',
    url: 'una URL completa que empiece por https://',
    phone: 'un teléfono con prefijo internacional y sin espacios (+351213456789)',
    timeZone: 'una zona horaria IANA, por ejemplo Europe/Lisbon',
    currency: 'un código de moneda ISO 4217 de tres letras, por ejemplo EUR',
    schemaVersion: (version: string) => `la versión de esquema ${quote(version)}`,
    oneOf: (values: readonly string[]) => `uno de: ${joinWithCommas(values)}`,
    placeId: 'un id de lugar L01, L02…',
    restaurantId: 'un id de restaurante R01, R02…',
    transportId: 'un id de transporte T01, T02…',
    stopReferenceId: (anchorIds: readonly string[]) =>
      `un id de lugar (L01), de restaurante (R01) o uno de: ${joinWithCommas(anchorIds)}`,
    noticeReferenceId: (anchorIds: readonly string[]) =>
      `un id de lugar (L01), restaurante (R01), transporte (T01) o uno de: ${joinWithCommas(anchorIds)}`,
    restaurantIdList: 'ids de restaurante separados por ";" (R01;R02;R03)',
    columnName: 'un nombre de columna de la tabla',
    columnNameList: 'nombres de columna de la tabla separados por ";"',
    openingHours:
      'una entrada por fecha separadas por "; ": "AAAA-MM-DD HH:MM-HH:MM" (tramos separados por ","), "AAAA-MM-DD cerrado" o "AAAA-MM-DD 24h"',
  },

  importValidation: {
    layerNames: {
      structure: 'Estructura',
      csv: 'CSV',
      types: 'Tipos y valores',
      references: 'Referencias',
      businessRules: 'Reglas del viaje',
    },
    messages: {
      missingStartMarker:
        'Falta la primera línea ===INICIO_SALIDA v3===. Pega la salida completa del prompt.',
      missingEndMarker: 'Falta la última línea ===FIN_SALIDA===. Puede que la salida esté cortada.',
      textOutsideMarkers: 'Hay texto fuera de los marcadores ===TABLA:x=== / ===FIN:x===.',
      unknownSection: (sectionName: string) =>
        `La sección ${quote(sectionName)} no existe en el formato v3.`,
      missingSection: (sectionName: string) => `Falta la sección ${quote(sectionName)}.`,
      duplicateSection: (sectionName: string) =>
        `La sección ${quote(sectionName)} aparece más de una vez.`,
      sectionOutOfOrder: (sectionName: string, expectedOrder: readonly string[]) =>
        `La sección ${quote(sectionName)} está fuera de orden. El orden es: ${joinWithCommas(expectedOrder)}.`,
      unclosedSection: (sectionName: string) =>
        `La sección ${quote(sectionName)} no se cierra con ===FIN:${sectionName}===.`,
      resumeMarkerMismatch: (resumedSection: string, foundSection: string) =>
        `===REANUDA:${resumedSection}=== debería ir seguido de la sección ${quote(resumedSection)}, pero sigue ${quote(foundSection)}.`,
      unsupportedSchemaVersion: (receivedVersion: string, supportedVersion: string) =>
        `La salida usa la versión de esquema ${quote(receivedVersion)}, pero la app solo admite la ${quote(supportedVersion)}. Vuelve a generarla con prompt-viaje-v3.`,
      csvMalformedLine:
        'La línea no es CSV estricto: cada campo va entre comillas dobles, separados por comas sin espacios y con las comillas internas duplicadas ("").',
      csvHeaderMismatch: (sectionName: string) =>
        `La cabecera de ${quote(sectionName)} no coincide con la del formato v3.`,
      csvFieldCountMismatch: (receivedCount: number, expectedCount: number) =>
        `La fila tiene ${pluralize(receivedCount, 'campo', 'campos')} y la cabecera ${String(expectedCount)}.`,
      sectionRowCountInvalid: (sectionName: string, rowCount: number) =>
        `La sección ${quote(sectionName)} tiene ${pluralize(rowCount, 'fila', 'filas')}, un número no válido.`,
      invalidField: (column: string) =>
        `El valor de ${quote(column)} no tiene el formato correcto.`,
      placeholderValue: (column: string) =>
        `${quote(column)} contiene un texto de relleno. Un dato desconocido se deja vacío y su columna se anota en campos_sin_verificar.`,
      requiredFieldEmpty: (column: string) => `${quote(column)} no puede estar vacío.`,
      unverifiableFieldEmpty: (column: string) =>
        `${quote(column)} está vacío pero no aparece en campos_sin_verificar.`,
      unknownUnverifiedColumn: (column: string) =>
        `campos_sin_verificar incluye ${quote(column)}, que no es una columna de esta tabla.`,
      coordinatePrecisionLow: (column: string) =>
        `${quote(column)} no tiene 6 decimales; la posición en el mapa puede ser imprecisa.`,
      unverifiedFieldsPresent: (columns: readonly string[]) =>
        `Datos sin verificar: ${joinWithCommas(columns)}. Compruébalos antes del viaje.`,
      duplicateId: (id: string) => `El id ${quote(id)} está repetido.`,
      idSequenceGap: (missingId: string) =>
        `Falta el id ${quote(missingId)}: los ids deben ser consecutivos y sin huecos.`,
      referenceNotFound: (id: string, targetSection: string) =>
        `${quote(id)} no existe en la sección ${quote(targetSection)}.`,
      stopReferenceKindMismatch: (stopKind: string, expectedReference: string) =>
        `Una parada de tipo ${quote(stopKind)} debe tener como ref_id ${expectedReference}.`,
      mainOptionNotInOptions: (id: string) =>
        `La opción principal ${quote(id)} no está entre las opciones_ids de la comida.`,
      optionsOnNonMealStop: 'opciones_ids solo se rellena en las paradas de tipo «comida».',
      planBNotCovered: (id: string) =>
        `El plan B ${quote(id)} no es un lugar cubierto (cubierto = si).`,
      tripDatesInverted: 'La fecha de fin es anterior a la de inicio.',
      tripDatesDiffer: 'Las fechas o el destino de «meta» y «viaje» no coinciden.',
      dayMissing: (date: string) => `Falta la fila del día ${date} en «dias».`,
      dayUnexpected: (date: string) =>
        `El día ${date} está repetido o fuera de las fechas del viaje.`,
      weekdayMismatch: (date: string, expectedWeekday: string) =>
        `El ${date} es ${expectedWeekday}.`,
      itineraryDateOutsideTrip: (date: string) =>
        `La fecha ${date} está fuera de las fechas del viaje.`,
      dayNumberDateMismatch: (dayNumber: number, expectedDate: string) =>
        `El día ${String(dayNumber)} del viaje es el ${expectedDate}.`,
      stopOrderSequenceInvalid: (expectedOrder: number) =>
        `Las paradas deben ir en orden cronológico y «orden» empieza en 1 cada día; aquí tocaba ${String(expectedOrder)}.`,
      endTimeMismatch: (expectedEndTime: string) =>
        `hora_fin debe ser hora_inicio + duracion_min = ${expectedEndTime}.`,
      timeChainingViolation: (earliestStartTime: string) =>
        `La parada empieza antes de terminar la anterior más su traslado; como pronto a las ${earliestStartTime}.`,
      openingHoursDatesMismatch: (missingDates: readonly string[], extraDates: readonly string[]) =>
        [
          missingDates.length > 0 ? `Faltan las fechas ${joinWithCommas(missingDates)}.` : '',
          extraDates.length > 0
            ? `Sobran o se repiten las fechas ${joinWithCommas(extraDates)}.`
            : '',
        ]
          .filter((part) => part !== '')
          .join(' '),
      closedOnDate: (name: string, date: string) =>
        `${quote(name)} está cerrado el ${date} según su horario.`,
      outsideOpeningHours: (name: string, date: string, visitTimes: string) =>
        `La visita a ${quote(name)} el ${date} (${visitTimes}) cae fuera de su horario.`,
      airportBufferRuleMismatch: (expectedMinutes: number, luggage: string) =>
        `Con equipaje ${quote(luggage)} la antelación en el aeropuerto es de ${String(expectedMinutes)} min.`,
      departureStopMissing: 'Falta la parada de tipo «salida» hacia el aeropuerto.',
      airportArrivalTooLate: (latestArrivalTime: string, bufferMinutes: number) =>
        `Se llega tarde al aeropuerto: con ${String(bufferMinutes)} min de antelación hay que estar como tarde a las ${latestArrivalTime}.`,
      lastStopTransferNotNone: 'En la última parada del viaje, traslado_modo debe ser «ninguno».',
      mealOptionsCountInvalid: (optionCount: number) =>
        `Cada comida necesita 3 opciones distintas y esta tiene ${String(optionCount)}.`,
      mealPriceRangeMix:
        'Las opciones deberían mezclar gamas: al menos una económica y no más de una alta.',
      guideSectionsIncomplete: (placeId: string, foundOrders: readonly number[]) =>
        `El lugar ${quote(placeId)} necesita 5 apartados de guía (orden 1 a 5) y tiene: ${foundOrders.length > 0 ? foundOrders.join(', ') : 'ninguno'}.`,
      guideTitleMismatch: (order: number, expectedTitle: string) =>
        `El apartado ${String(order)} debe titularse ${quote(expectedTitle)}.`,
      guideTextLength: (wordCount: number, minimumWords: number, maximumWords: number) =>
        `El texto tiene ${String(wordCount)} palabras; lo recomendado es entre ${String(minimumWords)} y ${String(maximumWords)}.`,
      googleMapsUrlMismatch: 'google_maps_url no coincide con las coordenadas lat/lng de la fila.',
      planBMissing: 'La parada es al aire libre y no tiene plan B cubierto para la lluvia.',
    },
    expected: {
      chronologicalOrder: (expectedOrder: number) => `orden ${String(expectedOrder)}`,
      earliestTime: (time: string) => `${time} o más tarde`,
      latestTime: (time: string) => `${time} o antes`,
      exactValue: (value: string) => value,
      exactHeader: (columns: readonly string[]) => columns.map((column) => `"${column}"`).join(','),
      fieldCount: (count: number) => pluralize(count, 'campo', 'campos'),
      rowCount: (minimum: number, maximum: number) =>
        minimum === maximum
          ? pluralize(minimum, 'fila', 'filas')
          : maximum === Number.POSITIVE_INFINITY
            ? `al menos ${pluralize(minimum, 'fila', 'filas')}`
            : `entre ${String(minimum)} y ${String(maximum)} filas`,
      tripDates: (startDate: string, endDate: string) => `del ${startDate} al ${endDate}`,
      allDatesOnce: (dates: readonly string[]) => `una entrada por fecha: ${joinWithCommas(dates)}`,
      guideOrders: '5 filas con orden 1, 2, 3, 4 y 5',
      threeOptions: '3 ids de restaurante distintos',
      indoorPlace: 'un lugar con cubierto = si',
      mapsUrl: (url: string) => url,
    },
    correctionRequest: {
      intro: (errorCount: number) =>
        `Al importar tu salida, la app ha encontrado ${pluralize(errorCount, 'error', 'errores')}:`,
      sectionLabel: 'sección',
      rowLabel: 'fila',
      columnLabel: 'columna',
      lineLabel: 'línea',
      receivedLabel: 'recibido',
      expectedLabel: 'esperado',
      affectedSections: (sectionNames: readonly string[]) =>
        `Secciones afectadas: ${joinWithCommas(sectionNames)}.`,
      closing:
        'Corrige solo estos errores y devuelve únicamente las secciones afectadas, completas y con sus marcadores ===TABLA:x=== / ===FIN:x===.',
    },
    luggage: {
      carryOnOnly: 'solo mano',
      checkedBag: 'maleta facturada',
    },
    weekdays: {
      monday: 'lunes',
      tuesday: 'martes',
      wednesday: 'miércoles',
      thursday: 'jueves',
      friday: 'viernes',
      saturday: 'sábado',
      sunday: 'domingo',
    },
  },
} as const;
