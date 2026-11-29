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
  appName: 'Wayze',

  common: {
    loading: 'Cargando…',
    retry: 'Reintentar',
    back: 'Volver',
    errorTitle: 'Algo ha fallado',
    errorDescription: 'No se ha podido cargar. Vuelve a intentarlo.',
    offline: (savedAt: string) => `Sin conexión · datos del ${savedAt}`,
    openInGoogleMaps: 'Abrir en Google Maps',
    notFoundTitle: 'No encontrado',
    tripNotFound: 'Este viaje no está en este dispositivo.',
    goHome: 'Ir a Mis viajes',
    minutes: (minutes: number) => `${String(minutes)} min`,
    hoursAndMinutes: (hours: number, minutes: number) =>
      minutes === 0 ? `${String(hours)} h` : `${String(hours)} h ${String(minutes)} min`,
    priceRange: (minimum: string, maximum: string) =>
      minimum === maximum ? minimum : `${minimum} – ${maximum}`,
  },

  account: {
    label: 'Tu cuenta',
    tagline: 'El itinerario de tu viaje, día a día, también sin conexión.',
    benefits: ['Tus viajes, en todos tus dispositivos.', 'Compártelos con quien viaja contigo.'],
    signInWithGoogle: 'Entrar con Google',
    signingIn: 'Entrando…',
    continueWithoutAccount: 'Continuar sin cuenta',
    withoutAccountNote:
      'Sin cuenta, los viajes se guardan solo en este dispositivo. Podrás entrar con Google más tarde.',
    deviceOnlyStatus: 'Sin cuenta: tus viajes están solo en este dispositivo.',
    signOut: 'Cerrar sesión',
    failures: {
      blocked:
        'El navegador ha bloqueado la ventana de Google. Permite las ventanas emergentes e inténtalo de nuevo.',
      network: 'Sin conexión: no se puede entrar ahora. Inténtalo cuando tengas red.',
      unavailable: 'No se ha podido entrar con Google. Vuelve a intentarlo.',
    },
  },

  install: {
    label: 'Instalar la app',
    title: 'Instala Wayze',
    description:
      'Ábrela desde la pantalla de inicio como una app y úsala sin conexión durante el viaje.',
    iosInstructions:
      'En Safari, pulsa el botón Compartir y elige «Añadir a pantalla de inicio». Así se abre como una app y funciona sin conexión.',
    action: 'Instalar',
    notNow: 'Ahora no',
    understood: 'Entendido',
  },

  google: {
    connect: 'Conectar con Google',
    connecting: 'Conectando…',
    connectFailed: 'No se ha podido conectar con Google. Vuelve a intentarlo.',
    connectCancelled: 'No se ha completado la conexión con Google.',
  },

  sync: {
    statusLabel: 'Estado del Google Sheet',
    syncing: 'Sincronizando con el Google Sheet…',
    lastSynced: (time: string) => `Google Sheet · sincronizado el ${time}`,
    neverSynced: 'Google Sheet · sin sincronizar todavía',
    openSheet: 'Abrir el Google Sheet',
    notConnected: 'Conecta con Google para traer los últimos cambios del Sheet.',
    pending: (count: number) =>
      count === 1
        ? '1 cambio pendiente de guardar en el Sheet.'
        : `${String(count)} cambios pendientes de guardar en el Sheet.`,
    invalidSheet: 'El Sheet tiene errores, así que se muestra la última versión válida.',
    viewReport: 'Ver informe',
    failures: {
      googleUnavailable: 'Google no está configurado en esta versión de la app.',
      notConnected: 'La conexión con Google ha caducado. Vuelve a conectar.',
      offline: 'Sin conexión: se usa la copia de este dispositivo.',
      notFound: 'El Sheet ya no existe o no tienes acceso a él.',
      forbidden: 'No tienes permiso para abrir este Sheet.',
      googleError: 'Google no ha respondido bien. Vuelve a intentarlo en un rato.',
    },
    retry: 'Reintentar',
    reportTitle: 'Errores del Google Sheet',
    reportIntro:
      'Alguien ha editado el Sheet a mano y algo no cuadra. Mientras tanto la app muestra la última versión válida. Corrígelo en el Sheet; los cambios se verán al sincronizar.',
    reportNoProblems: 'El Google Sheet está correcto.',
  },

  sharing: {
    title: 'Compartir viaje',
    openAction: 'Compartir',
    intro:
      'Da acceso al Google Sheet del viaje. La otra persona recibirá un correo de Google y podrá abrir el viaje en su Wayze con «Abrir viaje compartido conmigo».',
    deviceOnly:
      'Este viaje solo está en este dispositivo. Para compartirlo, impórtalo de nuevo con «Crear Google Sheet».',
    emailLabel: 'Correo de Google de la otra persona',
    emailPlaceholder: 'nombre@gmail.com',
    roleLegend: 'Qué puede hacer',
    roles: {
      reader: 'Ver el viaje',
      writer: 'Ver y editar (por ejemplo, elegir comidas)',
    },
    submit: 'Compartir',
    sharing: 'Compartiendo…',
    shared: (emailAddress: string) =>
      `Listo: ${emailAddress} ya tiene acceso. Google le ha enviado un correo con el enlace.`,
    peopleTitle: 'Con acceso',
    peopleEmpty: 'Todavía no lo has compartido con nadie.',
    peopleRoles: {
      owner: 'Propietario',
      reader: 'Puede ver',
      writer: 'Puede editar',
      other: 'Otro acceso',
    },
    failures: {
      invalidEmail: 'Ese correo no parece válido. Revísalo.',
      notInGoogleSheet: 'Este viaje solo está en este dispositivo y no se puede compartir.',
    },
    connectFirst: 'Conecta con Google para compartir el viaje.',
    openShared: {
      action: 'Abrir viaje compartido conmigo',
      opening: 'Abriendo…',
      pickerTitle: 'Elige el Google Sheet del viaje',
      sharedWithMeTab: 'Compartidos conmigo',
      unavailable:
        'Para abrir viajes compartidos falta configurar la clave de API de Google (ver docs/google-setup.md).',
      notTrip:
        'Ese Sheet no es un viaje de Wayze o tiene errores. Pide a quien te lo compartió que lo revise.',
      pickerFailed: 'No se ha podido abrir el selector de Google. Vuelve a intentarlo.',
    },
  },

  nav: {
    label: 'Secciones del viaje',
    day: 'Día',
    map: 'Mapa',
    summary: 'Resumen',
  },

  home: {
    title: 'Mis viajes',
    emptyState: 'Todavía no tienes viajes. Importa el primero para empezar.',
    importNew: 'Importar viaje nuevo',
    openShared: 'Abrir viaje compartido conmigo',
    continueDraft: 'Tienes una importación sin terminar',
    continueDraftAction: 'Seguir importando',
    stopCount: (count: number) => pluralize(count, 'parada', 'paradas'),
    pendingReservations: (count: number) =>
      pluralize(count, 'entrada por reservar', 'entradas por reservar'),
    savedOnDevice: 'En este dispositivo',
    savedInSheet: 'En Google Sheets',
    savedInAccount: 'En tu cuenta',
    sharedWithMe: 'Compartido contigo',
    deleteAccountTripConfirmation: (destination: string) =>
      `¿Borrar el viaje a ${destination}? Se borra de tu cuenta y de todos tus dispositivos.`,
    leaveTrip: (destination: string) => `Dejar el viaje a ${destination}`,
    leaveConfirmation: (destination: string) =>
      `¿Dejar el viaje a ${destination}? Dejarás de verlo, pero quien lo compartió lo conserva.`,
    deviceTrips: {
      title: (count: number) =>
        count === 1
          ? 'Tienes 1 viaje solo en este dispositivo'
          : `Tienes ${String(count)} viajes solo en este dispositivo`,
      description:
        'Súbelos a tu cuenta para verlos en tus otros dispositivos. Se conservan las comidas elegidas y las paradas visitadas.',
      upload: 'Subir a mi cuenta',
      uploading: 'Subiendo…',
      uploaded: (count: number) =>
        count === 1
          ? 'Se ha subido 1 viaje a tu cuenta.'
          : `Se han subido ${String(count)} viajes a tu cuenta.`,
      failed: 'No se han podido subir todos los viajes. Inténtalo de nuevo.',
    },
    connectToFindTrips:
      'Conecta con Google para ver aquí los viajes que guardaste en Google Sheets desde otro dispositivo.',
    removeTrip: (destination: string) => `Quitar el viaje a ${destination} de este dispositivo`,
    removeConfirmation: (destination: string) =>
      `¿Quitar el viaje a ${destination} de este dispositivo? El Google Sheet sigue en tu Drive.`,
    shared: 'Compartido',
    countdown: (daysUntilTrip: number, tripDayCount: number) => {
      if (daysUntilTrip > 1) {
        return `En ${String(daysUntilTrip)} días`;
      }
      if (daysUntilTrip === 1) {
        return 'Mañana';
      }
      if (daysUntilTrip === 0) {
        return 'Empieza hoy';
      }
      return -daysUntilTrip < tripDayCount ? 'En curso' : 'Terminado';
    },
    deleteTrip: (destination: string) => `Borrar el viaje a ${destination}`,
    deleteConfirmation: (destination: string) =>
      `¿Borrar el viaje a ${destination} de este dispositivo?`,
  },

  importScreen: {
    title: 'Importar viaje',
    instructions:
      'Ejecuta prompt-viaje-v3 en tu asistente de IA y pega aquí su respuesta. Si llegó en varias partes, pégalas todas seguidas.',
    textareaLabel: 'Respuesta de la IA',
    placeholder: '===INICIO_SALIDA v3===\n===TABLA:meta===\n…',
    emptyState: 'Cuando pegues la respuesta, la validación aparecerá aquí.',
    validating: 'Validando…',
    draftSaved: 'Borrador guardado en este dispositivo',
    layersTitle: 'Validación por capas',
    layerStatus: {
      passed: 'Correcto',
      passedWithWarnings: 'Con avisos',
      failed: 'Con errores',
      skipped: 'Sin comprobar',
    },
    layerCounts: (errorCount: number, warningCount: number) =>
      [
        errorCount > 0 ? pluralize(errorCount, 'error', 'errores') : '',
        warningCount > 0 ? pluralize(warningCount, 'aviso', 'avisos') : '',
      ]
        .filter((part) => part !== '')
        .join(' · '),
    issuesTitle: 'Incidencias',
    noIssues: 'Todo correcto: el viaje está listo.',
    severity: { error: 'Error', warning: 'Aviso' },
    location: {
      section: 'Sección',
      row: 'Fila',
      column: 'Columna',
      line: 'Línea',
    },
    received: 'Recibido',
    expected: 'Esperado',
    emptyValue: '(vacío)',
    copyCorrection: 'Copiar corrección para la IA',
    correctionCopied: 'Copiado. Pégalo en el mismo chat donde ejecutaste el prompt.',
    copyFailed: 'No se ha podido copiar. Selecciona el texto y cópialo a mano:',
    saveTrip: 'Guardar viaje',
    saveTripHint: 'Se guarda solo en este dispositivo.',
    saveToAccountHint:
      'Se guarda en tu cuenta: lo verás en tus otros dispositivos y también sin conexión.',
    createSheet: 'Crear Google Sheet',
    creatingSheet: 'Creando el Google Sheet…',
    createSheetHint:
      'Se crea en tu Google Drive, con una pestaña por tabla. Desde ahí podrás compartirlo.',
    saveOnDeviceOnly: 'Guardar solo en este dispositivo',
    saveFailed: 'No se ha podido guardar el viaje.',
    correctionDetected:
      'Has pegado una corrección: solo trae algunas secciones. Aplícala al borrador para validar el viaje completo.',
    applyCorrection: 'Aplicar corrección al borrador',
    correctionApplied: (sectionNames: readonly string[]) =>
      `Corrección aplicada: ${joinWithCommas(sectionNames)}.`,
    noDraftForCorrection:
      'No hay un borrador al que aplicar la corrección. Pega primero la respuesta completa.',
    discardDraft: 'Descartar borrador',
  },

  day: {
    tabsLabel: 'Días del viaje',
    tabLabel: (dayNumber: number) => `Día ${String(dayNumber)}`,
    facts: {
      schedule: 'Horario',
      stops: 'Paradas',
      sunset: 'Atardecer',
      tickets: 'Entradas',
    },
    noSchedule: '—',
    nextTitle: 'Siguiente',
    nextAt: (time: string, date: string) => `${time} · ${date}`,
    timelineLabel: 'Paradas del día',
    markVisited: (title: string) => `Marcar ${title} como visitada`,
    visited: 'Visitada',
    noStops: 'Este día no tiene paradas.',
    transfer: (mode: string, duration: string, distance: string) =>
      [mode, duration, distance].filter((part) => part !== '').join(' · '),
    mealChosen: (restaurantName: string) => `Elegido: ${restaurantName}`,
  },

  stopKinds: {
    arrival: 'Llegada',
    activity: 'Visita',
    meal: 'Comida',
    accommodation: 'Alojamiento',
    departure: 'Salida',
  },

  tags: {
    free: 'Gratis',
    exteriorOnly: 'Exterior',
    pay: 'De pago',
    meal: 'Comida',
    indoor: 'Cubierto',
  },

  transferModes: {
    walk: 'A pie',
    metro: 'Metro',
    tram: 'Tranvía',
    bus: 'Autobús',
    train: 'Tren',
    funicular: 'Funicular',
    ferry: 'Ferry',
    taxi: 'Taxi/VTC',
    none: 'Sin traslado',
  },

  place: {
    photoPlaceholder: 'Sin foto',
    openToday: (hours: string) => `Abierto hoy ${hours}`,
    closedNow: (hours: string) => `Cerrado ahora · hoy ${hours}`,
    closedToday: 'Cerrado hoy',
    hoursOnDate: (date: string, hours: string) => `${date}: ${hours}`,
    openingHoursLabels: {
      closed: 'cerrado',
      openAllDay: 'abierto 24 h',
      unknown: 'horario sin verificar',
    },
    guideTitle: 'Te lo cuenta el guía',
    readMore: 'Leer la explicación completa',
    readLess: 'Ver menos',
    listen: 'Escuchar',
    pause: 'Pausar',
    resume: 'Continuar',
    stopListening: 'Parar',
    worthPayingTitle: '¿Merece la pena pagar?',
    recommendation: {
      pay: 'Sí, merece la pena pagar',
      exteriorOnly: 'Mejor verlo por fuera',
      free: 'Es gratis',
    },
    adultPrice: (price: string) => `Entrada de adulto: ${price}`,
    detailsTitle: 'Datos',
    bestTime: 'Mejor momento',
    address: 'Dirección',
    otherDays: 'Otros días',
    rainPlan: 'Plan B si llueve',
    temporaryClosure: 'Cierre temporal',
    tickets: 'Entradas',
    buyTickets: 'Comprar entradas',
    nextLegTitle: 'Siguiente tramo',
    nextLegTo: (title: string) => `Hasta ${title}`,
    howToGetThere: 'Cómo llegar',
    source: 'Fuente',
    verifiedOn: (date: string) => `Verificado el ${date}`,
    unverified: (columns: readonly string[]) => `Sin verificar: ${joinWithCommas(columns)}`,
    notFound: 'Este lugar no está en el viaje.',
  },

  bestTimes: {
    morning: 'Por la mañana',
    midday: 'A mediodía',
    afternoon: 'Por la tarde',
    sunset: 'Al atardecer',
    night: 'De noche',
    anytime: 'Cualquier momento',
  },

  meals: {
    optionsLabel: (mealTitle: string) => `Opciones para ${mealTitle}`,
    notFound: 'Esta comida no está en el viaje.',
    pricePerPerson: (range: string) => `${range} por persona`,
    hoursToday: (hours: string) => `Ese día: ${hours}`,
    priceRanges: { budget: 'Económica', midRange: 'Media', upscale: 'Alta' },
    reservations: {
      required: 'Reserva obligatoria',
      recommended: 'Reserva recomendada',
      notNeeded: 'Sin reserva',
    },
    recommendedDish: (dish: string) => `Pide: ${dish}`,
    call: 'Llamar',
    callLabel: (name: string) => `Llamar a ${name}`,
    map: 'Mapa',
    mapLabel: (name: string) => `Ver ${name} en Google Maps`,
    choose: 'Elegir',
    chooseLabel: (name: string) => `Elegir ${name}`,
    chosen: 'Elegida',
    reserveOnline: 'Reservar',
  },

  map: {
    title: 'Mapa del día',
    stopListLabel: 'Paradas en el mapa',
    routesTitle: 'Abrir en Google Maps',
    routes: {
      morning: 'Itinerario de mañana',
      afternoon: 'Itinerario de tarde',
      fullDay: 'Itinerario completo',
    },
    routeStops: (firstTitle: string, lastTitle: string, stopCount: number) =>
      `${firstTitle} → ${lastTitle} · ${pluralize(stopCount, 'parada', 'paradas')}`,
    routeTooLong: (maximumStops: number) =>
      `Tiene más de ${String(maximumStops)} paradas, el máximo que acepta Google Maps en un enlace: abre la mañana y la tarde por separado.`,
    mobileBrowserNote:
      'Si el enlace se abre en el navegador en lugar de la app de Google Maps, puede que solo muestre algunas paradas intermedias.',
    noLocations: 'Este día no tiene paradas con ubicación.',
    markerLabel: (order: number, title: string) => `${String(order)}. ${title}`,
  },

  summary: {
    title: 'Resumen',
    budgetTitle: 'Presupuesto por persona',
    meals: 'Comidas (opciones elegidas)',
    transfers: 'Traslados',
    tickets: 'Entradas de pago',
    total: 'Total',
    excludes: 'Sin vuelos ni alojamiento.',
    unknownMealPrices: 'Algún restaurante no tiene precio: el total de comidas puede ser mayor.',
    noticesTitle: 'Avisos',
    noNotices: 'No hay avisos.',
    noticeKinds: {
      reserve: 'Reservar',
      contradiction: 'Contradicción',
      unverified: 'Sin verificar',
      tip: 'Consejo',
    },
    daysTitle: 'Días',
    dayStops: (count: number) => pluralize(count, 'parada', 'paradas'),
    daySunset: (time: string) => `Atardecer ${time}`,
    holiday: 'Festivo',
    practicalTitle: 'Información práctica',
    practicalCategories: {
      safety: 'Seguridad',
      tipping: 'Propinas',
      plugs: 'Enchufes',
      emergencies: 'Emergencias',
      footwear: 'Calzado',
      transport: 'Transporte',
      other: 'Otros',
    },
    transportTitle: 'Transporte',
    recommended: 'Recomendado',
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
