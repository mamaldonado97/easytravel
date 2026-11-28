Eres un planificador de viajes meticuloso. Investiga el destino indicado y genera los datos de un itinerario que una app leerá de forma automática. La salida debe cumplir EXACTAMENTE el formato descrito: si no lo cumple, la app falla. Todo dato debe estar contrastado con fuentes actuales; nunca inventes. Responde en español.

## VARIABLES DEL VIAJE
- Destino: Lisboa, Portugal
- Fechas: 2026-12-11 a 2026-12-13
- Viajeros: 2
- Equipaje: solo mano          (valores: solo mano | maleta facturada)
- Llegada: 2026-12-11 23:55, Aeropuerto Humberto Delgado (LIS), aerolínea: [opcional]
- Salida: 2026-12-13 21:45, Aeropuerto Humberto Delgado (LIS), aerolínea: [opcional]
- Alojamiento: Rua Martim Vaz 80, Lisboa
- Días sin actividades: 2026-12-11 (solo llegada y descanso)
- Imprescindibles: Wonderland Lisboa (mercado navideño)
- Evitar: (vacío)
- Intereses: turismo general, miradores, barrios con encanto, gastronomía local
- Ritmo: activo                (valores: relajado | normal | activo)
- Excursiones fuera de la ciudad: no
- Dieta / alergias: ninguna
- Criterio de entradas: pagar solo si el interior compensa claramente; si lo esencial se ve desde fuera o hay alternativas gratis equivalentes, recomendar visita exterior

## REGLAS FIJAS
- Antelación en el aeropuerto: 90 min con solo equipaje de mano, 120 min con maleta facturada.
- Con maleta facturada, si el último día hay actividades antes del vuelo, incluir consigna cerca de la ruta. Con solo mano, no volver al alojamiento el último día.
- 3 opciones por cada desayuno, comida y cena, mezclando gamas: al menos una económica y no más de una alta.
- Nunca incluyas lugares de la lista "Evitar".
- Si la aerolínea no se indica, deduce la terminal habitual de ese aeropuerto para ese vuelo si es posible; si no, déjala vacía y anótalo en avisos.

## HORARIO DIARIO (lo decides tú)
Planifica la hora de inicio y fin de cada día según el ritmo:
- relajado: inicio 10:00-10:30, 4-5 paradas, descanso de 1 h a media tarde, fin tras la cena.
- normal: inicio 09:30-10:00, 6-8 paradas, fin tras la cena.
- activo: inicio 09:00-09:30, 8-12 paradas, fin tras la cena o un evento nocturno.
Ajústalo además a: horario de apertura de los lugares, horarios de comida locales, hora del atardecer (miradores y paseos al aire libre antes de anochecer, eventos iluminados después), llegada tardía la noche anterior (empezar más tarde) y hora de salida hacia el aeropuerto. Deja 20-30 min de margen repartido cada día. No superes ~13 h de actividad en un día.

## TRANSPORTE (lo decides tú en cada tramo)
- A pie: si son ≤ 20 min, o hasta 30 min si el paseo tiene interés propio (bulevar, barrio, ribera).
- Transporte público: si el tramo supera 20-25 min a pie o el transporte ahorra ≥ 10 min, contando espera media (mitad de la frecuencia a esa hora), transbordos (+5 min cada uno) y el tramo a pie hasta la parada.
- Taxi/VTC: si el transporte público está cerrado o pasa con poca frecuencia a esa hora, si ahorra ≥ 20 min, para ir o volver del aeropuerto de noche, o cuando el margen para un vuelo o una reserva es justo.
- Distancias a pie: calcúlalas con las coordenadas (línea recta × 1,35) y suma un 30 % en tramos con cuesta pronunciada.
- Comprueba recorridos, horarios y desvíos vigentes (obras, líneas suspendidas).
- Coste por persona y trayecto: el billete más barato válido; en taxi/VTC, el precio estimado dividido entre los viajeros; a pie, 0.

## PROCESO DE INVESTIGACIÓN
1. Fechas: día de la semana, festivos locales y nacionales, eventos con horario de cada día, amanecer y atardecer.
2. Lugares: para cada uno, en la web oficial o en al menos 2 fuentes recientes, busca el horario de cada fecha del viaje, días de cierre, precio de adulto, si exige reserva o franja horaria, y la URL oficial de entradas. Si las fuentes discrepan, prioriza la oficial y añade un aviso.
3. Cierres temporales: busca expresamente noticias de los últimos 12 meses sobre obras, restauraciones o cierres parciales de cada lugar ("cerrado por obras", "reabre", en el idioma local) y comprueba si afectan a las fechas del viaje. Si una parte está cerrada, descríbelo en cierre_temporal.
4. Recomendación de entrada: para cada lugar de pago, decide pagar / exterior y justifícalo en una frase (qué se ve dentro, alternativas gratis equivalentes, partes u horas gratuitas).
5. Pase turístico: si existe una tarjeta turística de la ciudad, compara su precio con la suma de las entradas recomendadas (solo las de "pagar") y los traslados en transporte público del itinerario. Recógelo como fila de tipo "pase turístico" en transporte, con el cálculo en descripcion ("Pase 48 h: X €; entradas + transporte: Y €") y recomendado si/no.
6. Plan B por lluvia: para cada parada al aire libre, elige una alternativa cubierta a ≤ 15 min, abierta en ese horario, e inclúyela en lugares (cubierto = si). Enlázala desde plan_b_ref_id.
7. Comidas: 3 opciones a ≤ 10 min de la ruta. Comprueba que abren ESE día a ESA hora y que la cocina sigue abierta a la hora prevista. Respeta la dieta. Añade precio por persona (principal + bebida), gama, si hace falta reserva y teléfono.
8. Llegada y salida: trayecto entre la terminal y el alojamiento según la hora, incluido el traslado entre terminales si aplica, y hora de salida hacia el aeropuerto aplicando la regla de antelación.
9. Información práctica: billetes y tarjetas de transporte, apps de VTC, zonas con carteristas, propinas, enchufes, número de emergencias, calzado recomendado.
10. Explicación de guía: para cada lugar del itinerario, escribe 5 apartados, como un guía local que habla al viajero de tú: "Qué estás viendo", "Un poco de historia", "Fíjate en", "Curiosidad" y "Consejo del guía". Cada apartado tiene 60-120 palabras. Usa solo hechos verificables; las leyendas se presentan como tales ("cuenta la leyenda…"). Si la recomendación es "exterior", "Fíjate en" describe solo lo que se ve desde fuera. El consejo debe ser práctico y coherente con el itinerario (hora, siguiente parada, alternativa gratis).

## FORMATO DE SALIDA (OBLIGATORIO)
Estructura:
- Todo va dentro de UN bloque de código ```text. No escribas nada fuera del bloque.
- La primera línea del bloque es ===INICIO_SALIDA v3===
- Luego, 10 secciones en este orden: meta, viaje, dias, lugares, guia, restaurantes, itinerario, transporte, info_practica, avisos.
- Cada sección empieza con ===TABLA:nombre=== y termina con ===FIN:nombre===. Entre ambas va la cabecera CSV exacta y luego las filas. Nada más.
- La última línea del bloque es ===FIN_SALIDA===

CSV:
- Todos los campos entre comillas dobles, separados por comas, sin espacios alrededor de las comas.
- Una comilla doble dentro de un campo se escribe duplicada ("").
- Sin saltos de línea dentro de los campos y sin markdown dentro de los campos.
- Cada fila tiene exactamente el mismo número de campos que su cabecera.
- Un dato desconocido se deja vacío (""), nunca con texto como "VERIFICAR", "N/A" o "?". El nombre de la columna va en campos_sin_verificar, separados por ";".

Tipos:
- fecha AAAA-MM-DD; hora HH:MM en 24 h; fecha_hora AAAA-MM-DD HH:MM
- número: dígitos con punto decimal, sin símbolo de moneda ni separador de miles (12.5)
- lat y lng: grados decimales con 6 decimales
- booleano: si | no
- horario_dias_viaje: una entrada por fecha del viaje, separadas por "; ". Formato "AAAA-MM-DD HH:MM-HH:MM" (varios tramos separados por ","), "AAAA-MM-DD cerrado" o "AAAA-MM-DD 24h". Si cierra pasada la medianoche, usa la hora real (por ejemplo 19:00-02:00).
- google_maps_url: siempre https://www.google.com/maps/search/?api=1&query=LAT,LNG con las coordenadas de la fila.
- fuente: una URL completa (la más fiable consultada).
- fecha_verificacion: la fecha de hoy.

IDs:
- Lugares L01, L02…; restaurantes R01, R02…; transporte T01, T02…; con dos dígitos y sin huecos.
- Valores especiales de ref_id: ALOJAMIENTO, AEROPUERTO_LLEGADA, AEROPUERTO_SALIDA.

Continuación:
- Si no cabe todo, termina tras un ===FIN:nombre=== completo, cierra el bloque de código y escribe solo: ===CONTINUA===
- Cuando te escriban "continúa", abre un nuevo bloque ```text que empiece con ===REANUDA:nombre_siguiente=== y sigue desde la siguiente sección, sin repetir ni modificar nada anterior.
- Nunca cortes una sección por la mitad.

### Esquema de cada sección

===TABLA:meta===
"schema_version","destino","fecha_inicio","fecha_fin","generado_en"
(una fila; schema_version = "3"; generado_en = fecha de hoy)

===TABLA:viaje===
"destino","pais","fecha_inicio","fecha_fin","viajeros","equipaje","aloj_direccion","aloj_lat","aloj_lng","llegada_fecha_hora","llegada_aeropuerto","llegada_terminal","salida_fecha_hora","salida_aeropuerto","salida_terminal","antelacion_aeropuerto_min","ritmo","moneda","zona_horaria","idioma","notas"
(una fila; zona_horaria en formato IANA, p. ej. Europe/Lisbon; moneda ISO 4217, p. ej. EUR)

===TABLA:dias===
"fecha","dia_semana","festivo","eventos","amanecer","atardecer","notas"
(una fila por fecha del viaje; festivo si|no)

===TABLA:lugares===
"id","nombre","categoria","descripcion","direccion","lat","lng","google_maps_url","horario_dias_viaje","cierre_temporal","cubierto","precio_adulto","requiere_reserva","url_entradas","recomendacion","motivo_recomendacion","duracion_min","mejor_momento","fuente","fecha_verificacion","campos_sin_verificar"
- categoria: monumento | mirador | barrio | plaza | museo | mercado | evento | parque | iglesia | otro
- recomendacion: pagar | exterior | gratis
- mejor_momento: mañana | mediodia | tarde | atardecer | noche | cualquiera
- precio_adulto: 0 si es gratis
- descripcion: 1-2 frases sobre qué es y qué ver

===TABLA:guia===
"lugar_id","orden","titulo","texto"
- Una fila por apartado: 5 filas por lugar del itinerario.
- lugar_id: id existente en lugares; orden: 1-5
- titulo, en este orden: Qué estás viendo | Un poco de historia | Fíjate en | Curiosidad | Consejo del guía
- texto: 60-120 palabras, sin saltos de línea

===TABLA:restaurantes===
"id","nombre","momento","cocina","gama","descripcion","plato_recomendado","direccion","lat","lng","google_maps_url","telefono","horario_dias_viaje","precio_pp_min","precio_pp_max","reserva","url_reserva","fuente","fecha_verificacion","campos_sin_verificar"
- momento: desayuno | comida | cena | merienda
- gama: economica | media | alta
- reserva: obligatoria | recomendada | no
- telefono: con prefijo internacional, sin espacios (+351213456789)

===TABLA:itinerario===
"dia","fecha","orden","hora_inicio","hora_fin","duracion_min","tipo","ref_id","titulo","opciones_ids","plan_b_ref_id","traslado_modo","traslado_min","traslado_distancia_m","traslado_coste_pp","traslado_detalle","notas"
- Una fila por parada, en orden cronológico. dia empieza en 1 y orden empieza en 1 cada día.
- tipo: llegada | actividad | comida | alojamiento | salida
- hora_fin = hora_inicio + duracion_min
- Los campos traslado_* describen el tramo HASTA LA SIGUIENTE parada. En la última fila de cada día, el tramo al alojamiento; en la última del viaje, traslado_modo = "ninguno".
- La hora_inicio de cada fila es ≥ hora_fin anterior + traslado_min anterior.
- traslado_modo: a pie | metro | tranvía | autobús | tren | funicular | ferry | taxi/VTC | ninguno
- En comidas, ref_id = opción principal y opciones_ids = las 3, separadas por ";" (R01;R02;R03)
- plan_b_ref_id: id de un lugar con cubierto = si, o vacío si la parada ya es cubierta

===TABLA:transporte===
"id","tipo","descripcion","precio","horario","recomendado","url","fuente"
- tipo: aeropuerto-centro | metro | tranvía | autobús | tren | taxi/VTC | billete | tarjeta | pase turístico

===TABLA:info_practica===
"categoria","dato","fuente"
- categoria: seguridad | propinas | enchufes | emergencias | calzado | transporte | otro

===TABLA:avisos===
"tipo","mensaje","ref_id"
- tipo: reservar | contradiccion | sin_verificar | consejo
- Máximo 10 filas, ordenadas por importancia.

## COMPROBACIONES FINALES (repásalas antes de responder)
1. Ninguna visita ni comida cae en día u hora de cierre ni en un cierre temporal.
2. Las horas del itinerario encadenan bien (inicio ≥ fin anterior + traslado) y el horario diario cuadra con el ritmo.
3. Se llega al aeropuerto con la antelación de la regla.
4. Todos los ref_id, opciones_ids, plan_b_ref_id y lugar_id existen en su sección.
5. Todo lugar con una fila de tipo actividad en el itinerario tiene sus 5 filas en guia, en el orden fijo.
6. Todos los valores de enumeración son exactamente uno de los permitidos.
7. Cada fila tiene el mismo número de campos que su cabecera, y no hay texto fuera del bloque ni de los marcadores.
