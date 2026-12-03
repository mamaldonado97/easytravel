# 0013 · Viajar en coche además de en avión

- **Estado:** aceptada
- **Fecha:** 2026-12-03
- **Amplía** la [ADR 0012](0012-trip-planning-v4.md): el formulario ya no da siempre vuelos.

## Contexto

Hasta la v3.0.0 todo viaje llegaba y salía en avión: el formulario pedía dos vuelos con su aeropuerto, el prompt imponía la antelación del aeropuerto según el equipaje y el mapa empezaba el primer día y acababa el último en el aeropuerto. Quien va en coche no tiene aeropuerto: llega al alojamiento a una hora y se va de él a otra.

## Decisiones

- **El medio es un dato del formulario:** `medio_transporte` (`avión` o `coche`) en la `solicitud`. Es opcional y, si falta, es `avión`: los viajes y borradores guardados antes siguen igual, sin migración.
- **En coche se piden solo la fecha y la hora de llegada y de salida.** Los aeropuertos solo son obligatorios en avión (`tripRequestSchema` lo comprueba) y el equipaje se oculta, porque solo cambia las reglas del aeropuerto.
- **En el dominio**, `TripRequest.travel` y `TripOverview.travel` son uniones discriminadas por `mode`: en avión llevan aeropuertos, terminales, coordenadas y `airportBufferMinutes`; en coche, solo las fechas y horas. Así nadie puede leer un aeropuerto de un viaje en coche.
- **En coche, las paradas `llegada` y `salida` son en el `ALOJAMIENTO`.** La llegada empieza a la hora de llegada (como con el vuelo) y la salida tiene que empezar, como tarde, a la hora de salida (antelación 0, `getDepartureBufferMinutes`). Si la IA escribe `AEROPUERTO_LLEGADA` o `AEROPUERTO_SALIDA` por costumbre, `deriveTrip` lo lee como el alojamiento: se puede arreglar sin preguntar, así que no es un error.
- **El código de incidencia `AIRPORT_ARRIVAL_TOO_LATE` pasa a ser `DEPARTURE_TOO_LATE`**, con un mensaje distinto en avión y en coche.
- **El prompt en coche** no habla de aeropuertos ni de equipaje, no pide los campos `llegada_*`/`salida_*` de `viaje`, dice que el coche se queda aparcado salvo en las excursiones y pide investigar el aparcamiento y las zonas de tráfico restringido. El prompt en avión no cambia.
- **En el mapa**, la llegada y la salida en coche se pintan como el alojamiento (la casa), así que esos días empiezan y acaban en él.

## Consecuencias

- Un viaje en coche no tiene coordenadas de aeropuerto: si la IA no sitúa el alojamiento, su posición aproximada sale solo de los lugares.
- Añadir otro medio (tren, autobús) supondría otra rama en las uniones y en el prompt; las estaciones no se han modelado.
