# Fixtures

- `lisboa-v3-valida.txt`: una salida completa y válida del prompt v3 para Lisboa (11–13 de diciembre de 2026), envuelta en su bloque ```` ```text ````, como la devolvería la IA. Pasa las cinco capas sin errores ni avisos.
- `invalidFixtures.ts`: una salida inválida por cada `ValidationIssueCode`, derivada de la válida con un único cambio (helpers en `mutateFixture.ts`).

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

La fixture se generó con un script puntual que no está en el repositorio. Si se edita a mano, el CSV tiene que seguir siendo estricto: todos los campos entre comillas y una fila por línea.
