# 0002 · Esquema v3 y validación de la importación

- **Estado:** sustituida por el [ADR 0012](0012-trip-planning-v4.md) (el formato v3 se retiró el 2026-12-01; las capas 4 y 5 y la idea de una fixture inválida por código siguen vigentes)
- **Fecha:** 2026-11-28

## Contexto

La fase 1 implementa el formato v3 (`docs/prompt-viaje-v3.md`) y la validación por capas de la sección 7 de `INICIO-PROYECTO.md`. Hubo que concretar varios puntos que la especificación deja abiertos.

## Decisiones

### Esquema como fuente única

- Cada sección se declara una vez con `defineSection` (`src/schema/sections/*.ts`). **El orden de las claves de `columns` es el orden de la cabecera CSV.** De ahí salen la lista de columnas, el esquema Zod de la fila, `toDomain` y `fromDomain`.
- El esquema Zod recibe la fila en crudo (strings) y la transforma a valores tipados. Cada fallo lleva en `params` su código de incidencia y la descripción de lo esperado.
- Las enumeraciones se traducen a valores en inglés en el dominio (`'a pie'` → `'walk'`). El mapeo se declara por valor de dominio, así que el compilador obliga a cubrirlos todos.
- Las horas se guardan como minutos desde medianoche y las fechas como `IsoDate` (string con marca de tipo). Las zonas horarias no hacen falta todavía: todas las horas del viaje son locales del destino.

### Campos vacíos

Cada columna es `required`, `optional` o `unverifiable`. Una columna `unverifiable` puede ir vacía **solo** si la fila la incluye en `campos_sin_verificar`. Solo `lugares` y `restaurantes` tienen columnas `unverifiable`. Las coordenadas y `google_maps_url` son siempre obligatorias, porque sin ellas no hay mapa.

### Capas y cuándo se saltan

1. **Estructura** y 2. **CSV** se evalúan por sección: una sección con un error estructural no pasa a las capas siguientes.
2. **Tipos** se ejecuta en cada sección que pasó las dos primeras.
3. **Referencias** y 5. **Reglas** necesitan las 10 secciones a la vez, así que solo se ejecutan si las capas 1 a 3 no han dado ningún error. Las reglas tampoco se ejecutan si hay errores de referencias. Así se evitan errores en cascada (por ejemplo, "lugar no encontrado" porque la fila del lugar tenía una coordenada mal escrita). El precio es que el usuario puede necesitar más de una ronda de corrección.
4. El informe marca cada capa como `passed`, `passedWithWarnings`, `failed` o `skipped`.
5. El CSV estricto se divide en dos pasos. `parseStrictCsvSection` solo se aplica al texto pegado. `checkTableShape` (cabecera, número de campos y de filas) también se aplica a las pestañas leídas de Google Sheets (`validateSectionTables`), para que el Sheet se valide igual que la importación.

### Reglas añadidas o concretadas

- **Paradas pasada la medianoche:** dentro de un mismo `dia`, una hora anterior a las 06:00 que va después de una parada más tardía pertenece al día siguiente (llegada a las 23:55 y alojamiento a las 00:35). Con esto, el encadenado de horas y el horario de apertura funcionan con la llegada nocturna del día 1.
- **Horario de apertura:** se comprueba que la visita **entera** cabe en un tramo, no solo la hora de inicio. En las comidas se comprueban las **3 opciones**, porque el viajero puede elegir cualquiera.
- **Aeropuerto:** la parada `salida` empieza a la hora de llegada al aeropuerto. Debe ser como tarde `salida_fecha_hora − antelación`, y la antelación se toma de la regla de equipaje (90/120), no del valor declarado.
- Reglas extra que no lista la sección 7.2, pero sí el prompt:
  - `dia_semana` coincide con la fecha;
  - `dias` tiene una fila por fecha del viaje;
  - `dia` ↔ `fecha` y `orden` son consecutivos;
  - la última parada tiene `traslado_modo = ninguno`;
  - `tipo` y `ref_id` son coherentes;
  - la opción principal de una comida está entre sus opciones;
  - textos de relleno como "VERIFICAR" o "N/A" en lugar de vacíos;
  - aviso si una parada al aire libre no tiene plan B.
- `ValidationIssue.section` es opcional (la especificación lo tenía obligatorio) para los errores que afectan al texto entero, como que falte el marcador de inicio. Se añade `lineNumber` para los errores de estructura, que no tienen fila.

### Textos

Todos los mensajes y descripciones de lo esperado están en `src/shared/i18n/es.ts`, incluidos los de formato que usa `schema/`.

### Fixtures inválidas

En lugar de 59 copias completas de la salida de Lisboa, cada fixture inválida es **una modificación de la fixture válida** (`tests/fixtures/invalidFixtures.ts`). La lista está tipada como `Record<ValidationIssueCode, InvalidFixture>`, así que añadir un código sin su fixture no compila. El test comprueba que cada una da **exactamente** su incidencia, en la sección, fila y columna esperadas. La única excepción declarada es `UNKNOWN_UNVERIFIED_COLUMN`, que trae además el aviso `UNVERIFIED_FIELDS_PRESENT`.

## Consecuencias

- Cambiar una columna del formato es tocar un solo archivo de `src/schema/sections/`. El test de ida y vuelta (`tests/schemaRoundTrip.test.ts`) y la fixture válida detectan cualquier descuadre.
- Las capas 4 y 5 no se ejecutan si hay errores de tipo: un texto muy roto puede necesitar dos rondas de "Copiar corrección para la IA".
