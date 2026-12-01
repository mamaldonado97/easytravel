# Fixtures

- `lisboa-v3-valida.txt`: una salida completa y válida del prompt v3 para Lisboa (11–13 de diciembre de 2026), envuelta en su bloque ```` ```text ````, como la devolvería la IA. Pasa las cinco capas sin errores ni avisos.
- `invalidFixtures.ts`: una salida inválida por cada código que puede dar el formato v3, derivada de la válida con un único cambio (helpers en `mutateFixture.ts`).
- `lisboa-v4-solicitud.json`, `lisboa-v4-plan.json` y `lisboa-v4-guia.json`: el mismo viaje en el formato v4 (ADR 0012): el formulario, la respuesta de la IA al prompt del viaje y la respuesta al prompt de la guía. Las horas que el itinerario v3 encadenaba exactamente se han dejado sin `hora_inicio`, para que las calcule la app. Los aeropuertos llevan las coordenadas de LIS. Tres coordenadas de restaurantes inventadas tienen más decimales que en v3, porque en JSON `38.731000` llega como `38.731`.
- `invalidV4Fixtures.ts`: una respuesta v4 inválida por cada código que puede dar el formato v4, derivada de la válida con un único cambio.

## Qué datos son de prueba

Vienen del itinerario de referencia (sección 11 de `INICIO-PROYECTO.md`):

- fechas, vuelos, equipaje y alojamiento;
- el orden y las horas de las paradas;
- las coordenadas de las paradas principales y de Cervejaria Ramiro;
- los nombres de los restaurantes.

**Inventados o aproximados**, como también dice la columna `notas` de `viaje`:

- horarios de apertura, precios, gamas y teléfonos (`+3512100001NN`, ficticios);
- coordenadas y direcciones de los restaurantes y de los lugares de plan B (L15–L20);
- URLs de fuente;
- duraciones y distancias de los traslados;
- los 70 textos de guía. Están escritos con hechos conocidos, pero no se han contrastado para esta fixture.

Para viajar, genera los datos reales con `docs/prompt-viaje-v3.md`.

Las fixtures se generaron con scripts puntuales que no están en el repositorio (las v4, a partir de la v3). Si se edita a mano, el CSV tiene que seguir siendo estricto: todos los campos entre comillas y una fila por línea.
