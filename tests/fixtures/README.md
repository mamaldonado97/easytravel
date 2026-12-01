# Fixtures

- `lisboa-v4-solicitud.json`: el formulario del viaje a Lisboa (11–13 de diciembre de 2026), en la forma en que se guarda (`solicitud`).
- `lisboa-v4-plan.json`: la respuesta de la IA al prompt del viaje. Pasa todas las capas sin errores ni avisos.
- `lisboa-v4-guia.json`: la respuesta de la IA al prompt de la guía (70 textos, 5 por lugar visitado).
- `invalidV4Fixtures.ts`: una respuesta inválida por cada código de incidencia, derivada de la válida con un único cambio. Está tipada sobre todos los códigos, así que un código nuevo no compila sin su fixture.
- `lisbonTrip.ts`: el viaje tal como lo guarda la app (`lisbonText`: formulario, plan y guía) y ya leído (`loadLisbonTrip`).

## Qué datos son de prueba

Vienen del itinerario de referencia (sección 11 de `INICIO-PROYECTO.md`):

- fechas, vuelos, equipaje y alojamiento;
- el orden de las paradas y las horas fijas;
- las coordenadas de las paradas principales y de Cervejaria Ramiro.

**Inventados o aproximados**, como también dicen las `notas` de `viaje`:

- horarios de apertura, precios, gamas y teléfonos (`+3512100001NN`, ficticios);
- coordenadas y direcciones de los restaurantes y de los lugares de plan B (L15–L20), y las coordenadas del aeropuerto;
- URLs de fuente;
- duraciones y minutos de los traslados;
- los 70 textos de guía. Están escritos con hechos conocidos, pero no se han contrastado para esta fixture.

Las paradas cuya hora sale de encadenar la anterior más su traslado no llevan `hora_inicio`: la calcula la app. Las fixtures se generaron con un script puntual a partir de la antigua fixture v3, que ya no está en el repositorio.
