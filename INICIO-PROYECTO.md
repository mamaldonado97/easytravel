# App de viajes — Documento de arranque para Claude Code

> **Nota (v3.0.0, diciembre de 2026):** este documento es la especificación inicial. Varias decisiones se han sustituido desde entonces:
>
> - Firebase en lugar de Google Sheets (ADR 0007).
> - Un prompt generado por la app con respuesta en JSON, en lugar de `prompt-viaje-v3.md` y su CSV (ADR 0012).
>
> Las decisiones vigentes están en `docs/adr/` y las normas, en `CLAUDE.md`.

> **Para Claude Code:** este documento es la especificación completa del proyecto. Léelo entero antes de escribir código. Junto a él, en la raíz del repositorio, está `prompt-viaje-v3.md`: es el prompt que genera los datos de cada viaje y **la fuente de verdad del formato de importación**. Sigue el plan por fases de la sección 12 y **para al final de cada fase** para que el usuario la revise.

---

## 1. Qué es

Una aplicación web instalable (PWA), pensada para el móvil, para **llevar el itinerario de un viaje**. Las piezas son:

1. Fuera de la app, un asistente de IA con búsqueda web ejecuta `prompt-viaje-v3.md` para un destino y devuelve un bloque de texto con 10 tablas CSV entre marcadores.
2. El usuario pega ese texto en la app. La app lo **valida a fondo** y, si es correcto, crea un **Google Sheet** en su Drive con una pestaña por tabla.
3. La app lee el Google Sheet y muestra el viaje: día a día, detalle de cada parada con explicación de guía, comidas, mapa y resumen.
4. El viaje se puede **compartir** con otras personas, compartiendo el Sheet desde la propia app.
5. Funciona **sin conexión** durante el viaje, con la última copia descargada.

El primer viaje real es Lisboa, del 11 al 13 de diciembre de 2026. Es el dato de referencia para probar la app.

### Fuera de alcance en la v1

- Clima y previsión meteorológica.
- Generar textos con IA desde la app: todo el contenido viene del prompt.
- Recalcular horas por retraso ("voy con X min de retraso").
- Backend propio: no hay servidor.
- Publicación en las tiendas de apps.

---

## 2. Decisiones tomadas (no las cambies sin preguntar)

| Tema | Decisión |
|---|---|
| Plataforma | PWA mobile-first, instalable en Android, iOS y escritorio |
| Backend | Ninguno. El navegador habla directamente con las APIs de Google |
| Almacén principal | Un Google Sheet por viaje, en el Drive del usuario |
| Entrada de datos | Pegar la salida del prompt en la app, que valida y crea el Sheet |
| Compartir | Sí, compartiendo el Sheet (permisos de Google Drive) |
| Sin conexión | Sí: copia local del viaje en IndexedDB |
| Mapa | Leaflet + OpenStreetMap (gratuito, con atribución) |
| Audio del guía | Web Speech API del navegador (`speechSynthesis`), sin servicios externos |
| Idioma de la interfaz | Español, con los textos centralizados en un archivo |
| Idioma del código | Inglés en identificadores, comentarios y commits. Los nombres de columna del CSV están en español porque vienen del prompt: se traducen a propiedades en inglés en una sola capa (ver sección 6) |

---

## 3. Stack técnico

Usa las **versiones estables actuales** de cada paquete.

- **Base:** Vite + React + TypeScript en modo `strict` (con `noUncheckedIndexedAccess` y `exactOptionalPropertyTypes`).
- **Enrutado:** React Router.
- **Estado de servidor y caché:** TanStack Query.
- **Validación de datos:** Zod, para definir el esquema de cada fila.
- **CSV:** PapaParse para el troceado, más comprobaciones estrictas propias (ver 7.2).
- **Persistencia local:** Dexie (IndexedDB).
- **Fechas y zonas horarias:** date-fns con su soporte de zonas horarias. Todas las horas del viaje están en la zona del destino (`viaje.zona_horaria`).
- **Mapa:** Leaflet + react-leaflet.
- **PWA:** vite-plugin-pwa (Workbox).
- **Google:** Google Identity Services (OAuth, modelo de token en el navegador), Google Sheets API v4, Google Drive API v3 y Google Picker API.
- **Calidad:** ESLint (typescript-eslint en modo estricto, react-hooks, eslint-plugin-boundaries para hacer cumplir la separación por funcionalidades), Prettier, Husky + lint-staged.
- **Tests:** Vitest, Testing Library, fake-indexeddb y MSW para simular las APIs de Google. Playwright para algunos tests end-to-end en la fase 5.
- **CI:** GitHub Actions con lint, typecheck, tests y build en cada push y PR.
- **Despliegue:** GitHub Pages o Vercel. Elige uno en la fase 5 y justifícalo.

**No añadas dependencias fuera de esta lista** sin explicar antes por qué hacen falta y qué alternativas has descartado.

---

## 4. Normas de calidad del código (obligatorias)

### Nombres
- Descriptivos y sin abreviaturas: `calculateArrivalDeadline`, no `calcArr`; `itineraryStop`, no `it` ni `s`.
- Las funciones empiezan por verbo (`parseImportText`, `isOpenAt`, `buildGoogleMapsRouteUrl`).
- Los booleanos empiezan por `is`, `has`, `can` o `should`.
- Los componentes React llevan nombre de sustantivo en PascalCase, uno por archivo, y el archivo se llama igual que el componente.
- Nada de números ni cadenas mágicas: van a constantes con nombre (`AIRPORT_BUFFER_MINUTES_CARRY_ON = 90`).

### Funciones y módulos
- Funciones pequeñas con una sola responsabilidad. Si pasa de unas 40 líneas, divídela.
- Más de 3 parámetros → un objeto de parámetros con tipo propio.
- La lógica de negocio va en **funciones puras**, sin React ni efectos, en `domain/` o en la carpeta `model/` de cada funcionalidad.
- Los componentes solo presentan. La lógica va en hooks (`useTodayItinerary`) o en el dominio.
- Prohibido `any`. `unknown` + Zod en las fronteras: datos del usuario, de Google y de IndexedDB.
- Errores tipados: los resultados que pueden fallar devuelven un `Result` discriminado (`{ ok: true, value } | { ok: false, error }`) en lugar de lanzar excepciones en el flujo normal.

### Estructura
- Separación **por funcionalidades** (sección 5). Una funcionalidad no importa de las tripas de otra, solo de su `index.ts` público. Esto lo hace cumplir eslint-plugin-boundaries.
- `domain/` no depende de nada de React ni de Google.
- Cualquier llamada a Google va detrás de una interfaz (`TripRepository`, `SpreadsheetGateway`), para poder simularla en tests y cambiar de proveedor en el futuro.

### Legibilidad
- Comentarios solo para explicar el **porqué**, no el qué. JSDoc en las funciones públicas de `domain/` y `features/import/`.
- Los textos de la interfaz van en `src/shared/i18n/es.ts`, nunca escritos a mano dentro de los componentes.
- Accesibilidad: `<button>` y `<a>` reales, `aria-label` en los botones de solo icono, contraste AA y objetivos táctiles de al menos 44 px.

### Proceso
- Commits pequeños con Conventional Commits (`feat(import): validate itinerary time chaining`).
- Antes de cada commit tienen que pasar `lint`, `typecheck` y `test`.
- Cobertura mínima del 90 % en `domain/` y `features/import/`.
- Las decisiones de arquitectura relevantes se documentan en `docs/adr/NNNN-titulo.md`, en formato ADR corto.

---

## 5. Estructura de carpetas

```
src/
  app/                      # arranque, router, providers, layout con barra inferior
  domain/                   # modelo y reglas de negocio puras
    trip/                   # tipos: Trip, Place, Restaurant, ItineraryStop, GuideSection…
    schedule/               # horarios de apertura, encadenado de horas, zona horaria
    budget/                 # cálculo de presupuesto por persona
    routing/                # URLs de Google Maps, orden de paradas
  schema/                   # FUENTE ÚNICA del formato v3 (ver sección 6)
    sections/               # una definición por sección: meta.ts, viaje.ts, lugares.ts…
    enums.ts
    formats.ts              # regex y parsers de fecha, hora, horario_dias_viaje…
  features/
    import/                 # pegar texto → parsear → validar → informe → crear Sheet
      model/                # parser de marcadores, CSV estricto, validador, informe
      ui/                   # ImportScreen, ValidationReport, IssueCard…
      index.ts
    trips/                  # "Mis viajes": lista, abrir compartido, borrar
    itinerary/              # vista Día, "Ahora / siguiente", Detalle de parada, Guía y audio
    meals/                  # 3 opciones por comida, elegir la principal
    map/                    # mapa del día con Leaflet, ruta en Google Maps
    summary/                # presupuesto, avisos, días, información práctica
    sharing/                # compartir el Sheet, abrir compartidos con el Picker
  infrastructure/
    google/                 # auth (GIS), sheetsGateway, driveGateway, picker
    storage/                # Dexie: tripCache, importDrafts
  shared/
    ui/                     # Button, Badge, Card, Sheet, EmptyState… (sin lógica de negocio)
    hooks/
    i18n/es.ts
    lib/                    # utilidades genéricas (Result, assertNever…)
tests/
  fixtures/                 # salidas del prompt válidas e inválidas (ver 7.5)
docs/
  adr/
```

---

## 6. Modelo de datos: el esquema v3

El formato completo está en `prompt-viaje-v3.md` (secciones "FORMATO DE SALIDA" y "Esquema de cada sección"). **No lo dupliques a mano por el código.** Créalo una sola vez en `src/schema/`:

- Cada sección (`meta`, `viaje`, `dias`, `lugares`, `guia`, `restaurantes`, `itinerario`, `transporte`, `info_practica`, `avisos`) tiene un archivo con:
  - `sectionName` y la lista **ordenada** de columnas, exactamente como en el prompt;
  - un esquema Zod de la fila **en crudo** (strings tal cual vienen);
  - una función `toDomain(rawRow)` que convierte la fila a la entidad de dominio, con nombres en inglés y tipos reales (números, fechas, enums);
  - una función `fromDomain(entity)` para escribir de vuelta en el Sheet.
- Esa misma definición la usan el parser de importación, el validador, el escritor del Sheet y el lector del Sheet. Si mañana cambia una columna, se cambia en un solo sitio.
- `SCHEMA_VERSION = "3"`. Un texto con otra versión se rechaza con un error claro.

Formatos a implementar en `schema/formats.ts`, cada uno con sus tests:

- `fecha` (`AAAA-MM-DD`), `hora` (`HH:MM`, 24 h) y `fecha_hora`.
- Número con punto decimal; lat/lng en grados decimales.
- Booleano `si` / `no`.
- `horario_dias_viaje`: entradas por fecha separadas por `"; "`. Cada una es `AAAA-MM-DD HH:MM-HH:MM` (con varios tramos separados por `,`), `AAAA-MM-DD cerrado` o `AAAA-MM-DD 24h`. Admite tramos que cruzan la medianoche (`19:00-02:00`).
- Listas de ids separadas por `;` (`opciones_ids`, `campos_sin_verificar`).
- Ids `L\d{2}`, `R\d{2}` y `T\d{2}`, más los especiales `ALOJAMIENTO`, `AEROPUERTO_LLEGADA` y `AEROPUERTO_SALIDA`.

---

## 7. Importación y validación (la pieza crítica)

El objetivo es que **cualquier salida del prompt que pase la validación se pueda leer siempre**, y que cuando algo falle el usuario sepa exactamente qué y dónde, y pueda pedirle a la IA que lo corrija.

### 7.1 Ensamblado del texto
- El usuario puede pegar **una o varias respuestas** de la IA. Si la salida se cortó, la primera empieza con `===INICIO_SALIDA v3===` y las siguientes con `===REANUDA:seccion===`.
- Ignora las vallas ```` ```text ```` / ```` ``` ```` y las líneas `===CONTINUA===`. Une las partes y comprueba que no falten ni se repitan secciones.
- También acepta un **texto de corrección** que solo contiene algunas secciones completas. En ese caso sustituye esas secciones en un borrador ya importado (ver 7.4).

### 7.2 Validación por capas

Cada capa produce una lista de incidencias (`ValidationIssue`). Si una capa estructural falla, las siguientes no se ejecutan para esa sección.

1. **Estructura:** marcadores de inicio y fin, las 10 secciones en el orden exacto, cada `===TABLA:x===` con su `===FIN:x===` y nada de texto fuera de los marcadores.
2. **CSV estricto:** todos los campos entre comillas, comillas internas duplicadas, sin saltos de línea dentro de un campo, cabecera **idéntica** a la definida y el mismo número de campos en todas las filas.
3. **Tipos y enumeraciones:** con los esquemas Zod de cada sección. Los campos vacíos solo se permiten si la columna aparece en `campos_sin_verificar` o es opcional en el esquema.
4. **Referencias:** ids con el formato correcto, sin huecos ni duplicados. Todos los `ref_id`, `opciones_ids`, `plan_b_ref_id` y `lugar_id` deben existir, y un `plan_b_ref_id` debe apuntar a un lugar con `cubierto = si`.
5. **Reglas de negocio:**
   - `hora_fin = hora_inicio + duracion_min`.
   - Cada `hora_inicio` ≥ `hora_fin` anterior + `traslado_min` anterior.
   - Ninguna actividad o comida cae fuera de su horario de ese día (cruzando `horario_dias_viaje`) ni en un día marcado como cerrado.
   - Se llega al aeropuerto con la antelación de la regla: 90 min con solo equipaje de mano, 120 con maleta facturada.
   - Cada comida tiene 3 opciones.
   - Cada lugar con una actividad tiene sus 5 filas en `guia`, en el orden fijo.
   - `google_maps_url` coincide con las coordenadas de la fila.
   - Las fechas del itinerario están dentro del viaje.

**Gravedad:**
- `error`: bloquea crear el Sheet. Incluye toda la estructura, el CSV, los tipos, las referencias, las horas encadenadas, el horario de apertura y el aeropuerto.
- `warning`: permite continuar mostrando el aviso. Incluye la mezcla de gamas en comidas, la longitud de los textos de guía (60-120 palabras), lat/lng sin 6 decimales y la lista `campos_sin_verificar` no vacía.

Cada incidencia lleva:
```ts
interface ValidationIssue {
  severity: 'error' | 'warning';
  code: ValidationIssueCode;      // enum cerrado, p. ej. 'ENUM_VALUE_NOT_ALLOWED'
  section: SectionName;
  rowNumber?: number;             // 1 = primera fila de datos tras la cabecera
  column?: string;                // nombre de columna tal cual en el CSV
  receivedValue?: string;
  message: string;                // en español, legible para el usuario
  expectedDescription?: string;   // p. ej. "uno de: a pie, metro, tranvía…"
}
```

### 7.3 Informe y corrección asistida
- La pantalla muestra un resumen por capa (como en la maqueta de Importar) y una tarjeta por incidencia, ordenadas por gravedad y por sección.
- El botón **"Copiar corrección para la IA"** genera un mensaje listo para pegar en el mismo chat donde se ejecutó el prompt. El mensaje lista cada error con su sección, fila, columna, valor recibido y valor esperado, y pide: *"Corrige solo estos errores y devuelve únicamente las secciones afectadas, completas y con sus marcadores ===TABLA:x=== / ===FIN:x===."*

### 7.4 Borradores
- Cada importación se guarda como **borrador** en IndexedDB, hasta que se crea el Sheet.
- Pegar una corrección sobre un borrador sustituye solo las secciones que trae la corrección y vuelve a validar el conjunto.

### 7.5 Fixtures y tests
- `tests/fixtures/lisboa-v3-valida.txt`: una salida **completa y válida** de Lisboa, construida con los datos de la sección 11. Inventa solo lo imprescindible para que sea coherente (coordenadas y textos de guía razonables) y documenta en el propio fixture qué datos son de prueba.
- Una fixture inválida **por cada código** de `ValidationIssueCode`, con un test que comprueba que se detecta con la sección, fila y columna correctas.
- Tests del ensamblado en varias partes (`CONTINUA` / `REANUDA`) y de la sustitución de secciones con una corrección.

---

## 8. Integración con Google

### 8.1 Configuración que tiene que hacer el usuario (genera una guía paso a paso en `docs/google-setup.md`)
1. Crear un proyecto en Google Cloud Console.
2. Activar Google Sheets API, Google Drive API y Google Picker API.
3. Configurar la pantalla de consentimiento OAuth en modo "Testing" y añadir a los usuarios de prueba (el usuario y su acompañante).
4. Crear un ID de cliente OAuth de tipo "Aplicación web", con orígenes JavaScript autorizados `http://localhost:5173` y el dominio de despliegue.
5. Crear una clave de API restringida a la Picker API y a esos orígenes.
6. Copiar los valores a `.env.local`: `VITE_GOOGLE_CLIENT_ID`, `VITE_GOOGLE_API_KEY` y `VITE_GOOGLE_PROJECT_NUMBER`. Incluye un `.env.example` sin valores reales y añade `.env.local` a `.gitignore`.

### 8.2 Permisos
- Usa el scope **`https://www.googleapis.com/auth/drive.file`**, que solo da acceso a los archivos que crea la app o que el usuario abre con ella. Es el permiso más restrictivo que cubre lo que necesitamos.
- Comprueba y documenta en un ADR si alguna operación de Sheets necesita además el scope de `spreadsheets`.

### 8.3 Operaciones (detrás de `SpreadsheetGateway` / `DriveGateway`)
- **Crear el viaje:** un spreadsheet llamado `Viaje · {destino} · {fecha_inicio}`, con las 10 pestañas en orden y la cabecera en negrita y fija. Se escriben los valores con `valueInputOption: RAW`, para que Google no convierta fechas ni números. El archivo se marca en Drive con `appProperties` (`app=viajes`, `schemaVersion=3`).
- **Listar mis viajes:** buscar en Drive los archivos con ese `appProperties` y, además, la lista local de viajes abiertos.
- **Leer un viaje:** un `values.batchGet` de las 10 pestañas → parsear con `schema/` → **validar igual que en la importación**. Si alguien editó el Sheet a mano y rompió algo, la app sigue mostrando el viaje y enseña los errores en un banner con un enlace al informe.
- **Elegir la opción principal de una comida:** escribe en el Sheet el `ref_id` de esa fila del itinerario. Es la única escritura en el uso normal.
- **Compartir:** dar permiso de lector o editor por email con `permissions.create` de Drive.
- **Abrir un viaje compartido conmigo:** con el scope `drive.file`, el otro usuario debe seleccionar el archivo con **Google Picker**, que concede el acceso a ese archivo concreto.

### 8.4 Sincronización y sin conexión
- Al abrir un viaje se guarda una copia completa en IndexedDB, con la fecha de la última sincronización.
- Sin conexión, la app usa la copia y muestra "Sin conexión · datos del {fecha}".
- Con conexión, refresca en segundo plano. Si hay cambios, actualiza la vista sin perder la pantalla en la que está el usuario.
- La escritura de la opción de comida, sin conexión, se encola y se envía al recuperar la conexión.

---

## 9. Pantallas

Maquetas de referencia (diseñadas en Claude): https://claude.ai/artifact/21Eh5uC8FRpMSYxdriVrLq. Si no puedes abrirlas, esta sección basta.

### Sistema visual
- **Fondo** `#F4F1EA`, tarjetas `#FFFFFF`, texto `#16202B`, texto secundario `#5A6470`, bordes `#D9D3C7`.
- **Color principal** (azul azulejo) `#1D5BA8`; tarjeta "Siguiente" en `#16202B` con un punto de acento `#F2A541`.
- **Etiquetas:**

| Tipo | Fondo | Texto |
|---|---|---|
| Gratis | `#E3ECF8` | `#1D4F91` |
| Exterior | `#ECE8DF` | `#4A4436` |
| De pago | `#FBE7CF` | `#8A4B0B` |
| Comida | `#E6F1EA` | `#245C3B` |
| Error | `#FDECEA` | `#8C1D18` |

- **Tipografías:** Space Grotesk para títulos e Inter para el texto (Google Fonts, autoalojadas para que funcionen sin conexión).
- **Forma:** radios de 12-18 px, objetivos táctiles de al menos 44 px, iconos de línea y nada de emojis.

### Pantallas
1. **Mis viajes** (`/`): tarjetas de cada viaje con destino, fechas, número de paradas, cuenta atrás ("En 13 días"), número de entradas por reservar y si está compartido. Botones "Importar viaje nuevo" y "Abrir viaje compartido conmigo".
2. **Importar** (`/importar`): un textarea para pegar, la validación en directo por capas, las tarjetas de incidencia, "Copiar corrección para la IA" y "Crear Google Sheet", desactivado mientras haya errores.
3. **Día** (`/viaje/:tripId/dia/:fecha`):
   - Pestañas por día y fichas de resumen: horario, número de paradas, atardecer y gasto en entradas.
   - Tarjeta **"Siguiente"**: durante el viaje, calculada con la hora actual en la zona del destino.
   - Línea de tiempo con cada parada: hora, título, duración, descripción corta y etiqueta. Entre paradas, el traslado (modo, minutos, distancia).
   - Barra inferior: Día · Mapa · Comidas · Resumen.
4. **Detalle de parada** (`/viaje/:tripId/lugar/:lugarId`):
   - Foto: un hueco reservado en la v1, porque el esquema no trae imágenes.
   - Título y etiquetas, con "Abierto hoy …" calculado a partir del horario.
   - Tarjeta **"Te lo cuenta el guía"**: el primer apartado visible y "Leer la explicación completa" para desplegar los 5. Botón **Escuchar**, que lee con `speechSynthesis` en `es-ES`, con pausar y continuar, y se oculta si el navegador no lo soporta.
   - **"¿Merece la pena pagar?"** con el precio y el motivo; tabla de datos (mejor momento, dirección, horario del resto de días, plan B si llueve); siguiente tramo; "Cómo llegar" (Google Maps); fuente y fecha de verificación.
5. **Comidas** (`/viaje/:tripId/comida/:paradaId`): las 3 opciones con precio, horario de ese día, gama, reserva, descripción, plato recomendado y los botones Llamar (`tel:`), Mapa y Elegir. La elegida queda marcada y se guarda en el Sheet.
6. **Mapa** (`/viaje/:tripId/mapa/:fecha`): Leaflet con OSM, marcadores numerados por orden y color de tipo, la ruta del día como polilínea, la lista de paradas y "Abrir ruta en Google Maps". Las URLs de ruta de Google Maps limitan el número de puntos intermedios (unos 9; compruébalo en la documentación de Maps URLs): si hay más, divide la ruta en tramos.
7. **Resumen** (`/viaje/:tripId/resumen`):
   - Presupuesto por persona: comidas (rango con las opciones elegidas), traslados y entradas "pagar", con el aviso "sin vuelos ni alojamiento".
   - La tabla `avisos`, una tarjeta por día (paradas, eventos, atardecer) y la información práctica.

Estados en todas las pantallas: cargando, vacío, error, sin conexión.

---

## 10. Reglas de dominio que hay que implementar (con tests)

- `isOpenAt(openingHours, dateTime)`: si un lugar o restaurante está abierto en un momento dado, incluidos los tramos que cruzan la medianoche.
- `getNextStop(itinerary, now, timeZone)`: para la tarjeta "Siguiente". Antes del viaje devuelve la primera parada; después, nada.
- `calculateTripBudget(trip, selectedMealOptions)`: devuelve el rango mínimo y máximo por persona y el desglose.
- `buildGoogleMapsRouteUrl(stops, travelMode)` y `buildGoogleMapsPlaceUrl(lat, lng)`.
- `countPendingReservations(trip)`: los avisos de tipo `reservar` y los lugares con `requiere_reserva = si`.
- `getDaysUntilTrip(trip, today)`.

---

## 11. Datos de referencia para la fixture de Lisboa

- **Viaje:** Lisboa, Portugal, del 2026-12-11 al 2026-12-13. 2 viajeros, solo mano, ritmo activo.
- **Alojamiento:** Rua Martim Vaz 80 (38.716677, -9.138248).
- **Llegada:** 2026-12-11 23:55 a LIS. **Salida:** 2026-12-13 21:45 desde LIS. Antelación: 90 min.
- **Viernes 11:** llegada y alojamiento.
- **Sábado 12:**

| Hora | Parada | Tipo | Coordenadas |
|---|---|---|---|
| 9:00 | Desayuno, Martim Moniz | Comida | Continental / Doce Mila / Pastelaria Lisboa |
| 9:45 | Senhora do Monte | Gratis | 38.719209, -9.132777 |
| 10:12 | Graça | Gratis | 38.716451, -9.131594 |
| 10:40 | Castelo de São Jorge | Exterior, 17 € | 38.713909, -9.133476 |
| 11:12 | Portas do Sol / Santa Luzia | Gratis | 38.711696, -9.130197 |
| 11:32 | Alfama y Sé | Exterior, 7 € | 38.709834, -9.132954 |
| 12:30 | Praça do Comércio | Gratis | 38.707283, -9.136361 |
| 12:55 | Comida, Baixa | Comida | Taberna da Baixa / A Muralha / Solar dos Presuntos |
| 14:45 | Chiado | Gratis | 38.710839, -9.144055 |
| 16:30 | São Pedro de Alcântara | Gratis | 38.715310, -9.144176 |
| 17:55 | Wonderland Lisboa | Gratis, sáb 10:00–23:00 | 38.727726, -9.151747 |
| 21:15 | Cena | Comida | Cervejaria Ramiro (38.720257, -9.135743) / Cova Funda / Delícia de Arroios |

- **Domingo 13:**

| Hora | Parada | Tipo | Notas |
|---|---|---|---|
| 9:00 | Desayuno | Comida | Nata Fina / Arte de Brunch / Mila |
| 9:50 | Tranvía 15E a Calvário | Traslado | — |
| 10:25 | LX Factory | Gratis | 38.703460, -9.178783 |
| 12:15 | Comida, Belém | Comida | Taberna dos Ferreiros / Adega de Belém / O Prado |
| 14:00 | Mosteiro dos Jerónimos | Pagar, 18 € | Claustro; la iglesia es gratis el domingo de 14:00 a 17:00. 38.697891, -9.206704 |
| 15:35 | Pastéis de Belém | — | 38.697511, -9.203228 |
| 16:25 | Padrão dos Descobrimentos | Exterior | 38.693597, -9.205712 |
| 16:55 | Torre de Belém | Exterior | 38.691584, -9.215977 |
| 17:45 | Cena temprana | Comida | Cais de Belém / Jardins de Belém / Guelra |
| 19:25 | Aeropuerto | — | Uber, 25-30 min |

---

## 12. Plan por fases

**Al terminar cada fase, para** y muestra un resumen: qué se ha hecho, cómo probarlo, qué queda pendiente y las decisiones que has tomado.

### Fase 0 — Base del proyecto
- Vite + React + TS strict, ESLint con boundaries, Prettier, Husky, Vitest y CI de GitHub Actions.
- Estructura de carpetas vacía con un `index.ts` por funcionalidad.
- `README.md` (qué es, cómo arrancar, scripts) y `CLAUDE.md` con las normas de la sección 4, para las siguientes sesiones.
- Copia `prompt-viaje-v3.md` a `docs/`.
- **Aceptación:** `npm run lint`, `typecheck`, `test` y `build` pasan, y la CI está en verde.

### Fase 1 — Esquema, parser y validador (sin interfaz)
- `src/schema/` completo, `features/import/model` (ensamblado, CSV estricto, las 5 capas e informe) y el generador de "corrección para la IA".
- Las fixtures de la sección 7.5.
- **Aceptación:** la fixture válida no da ningún error, cada fixture inválida da exactamente su error y la cobertura es ≥ 90 %.

### Fase 2 — Importar y ver el viaje en local
- La pantalla Importar con borradores en IndexedDB.
- Las pantallas Mis viajes, Día, Detalle (con guía y audio), Comidas, Mapa y Resumen, leyendo **del borrador local**, todavía sin Google.
- **Aceptación:** pegando la fixture de Lisboa se navega por todo el viaje en el móvil (modo responsive del navegador).

### Fase 3 — Google Sheets
- Autenticación, crear el Sheet, listar los viajes, leer del Sheet con validación, guardar la elección de comida y la caché sin conexión.
- `docs/google-setup.md`. Tests de los gateways con MSW.
- **Aceptación:** importar la fixture crea el Sheet; editar una celda en el Sheet se ve en la app; sin red, la app sigue funcionando.

### Fase 4 — Compartir
- Compartir por email y abrir un viaje compartido con Picker.
- **Aceptación:** una segunda cuenta de prueba abre el viaje compartido y lo ve completo.

### Fase 5 — PWA y despliegue
- Manifest e iconos (genera unos sencillos), service worker, pantalla de instalación y caché de las teselas del mapa ya vistas (respetando la política de uso de OpenStreetMap: nada de descarga masiva).
- Despliegue y 2-3 tests de Playwright de los flujos principales.
- **Aceptación:** se instala en Android e iOS, abre sin conexión y Lighthouse PWA está en verde.

---

## 13. Cómo trabajar en este repositorio

- Si algo de este documento es ambiguo o contradictorio, **pregunta antes de decidir**. Si la decisión es menor, toma la más simple y anótala en el resumen de la fase.
- No borres ni reescribas tests para que pasen: arregla el código o explica por qué el test estaba mal.
- No metas credenciales en el código ni en los commits.
- Mantén `CLAUDE.md` al día cuando cambie una convención.
