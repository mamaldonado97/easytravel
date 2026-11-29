# 0003 · Viajes en el dispositivo y pantallas (fase 2)

- **Estado:** aceptada
- **Fecha:** 2026-11-28

## Contexto

La fase 2 pide importar con borradores en IndexedDB y navegar por el viaje entero leyendo del dispositivo, todavía sin Google.

## Decisiones

### Almacenamiento y repositorio

- `TripRepository` (en `domain/trip`) es la interfaz por la que las pantallas leen y guardan viajes. En la fase 2 la implementa `createLocalTripRepository` (Dexie). En la fase 3 tendrá una implementación sobre Google Sheets con la misma interfaz.
- **Se guarda el texto de la salida del prompt, no el viaje ya convertido**, y se vuelve a validar en cada lectura con el mismo validador de la importación. Así IndexedDB sigue el mismo camino que seguirá el Sheet: texto o celdas → validación → viaje.
- Ese validador se **inyecta** en el repositorio (`parseTrip`) desde `app/appDependencies.ts`. Así `infrastructure/` no depende de `features/import`.
- Las elecciones de comida se guardan aparte (`mealSelections`, por `paradaId = "{dia}-{orden}"`), sin reescribir el texto. En la fase 3 se escribirán en el Sheet como pide la especificación.
- Cada registro que se lee de IndexedDB pasa por un esquema Zod (`infrastructure/storage/database.ts`).
- **Hay un único borrador** de importación a la vez (`draftId = "current"`). La salida completa se guarda como borrador en cuanto se pega. Una corrección (solo algunas secciones) no sobrescribe el borrador: se aplica con el botón "Aplicar corrección al borrador".
- TanStack Query usa `networkMode: 'always'` porque los datos son locales. Con el valor por defecto, las consultas se quedarían en pausa sin conexión.

### "Guardar viaje" en lugar de "Crear Google Sheet"

Mientras no haya Google, el botón final de Importar guarda el viaje en el dispositivo. En la fase 3 pasará a crear el Sheet. "Abrir viaje compartido conmigo" aparece desactivado con una explicación.

### Pantallas

- `TripLayout` carga el viaje una vez y lo pasa a las pantallas anidadas (`useCurrentTrip`). También pinta la barra inferior y el aviso "Sin conexión · datos del …".
- `/viaje/:tripId` lleva al día de hoy si se está viajando y, si no, al primer día. Una fecha fuera del viaje en `/dia/:fecha` o `/mapa/:fecha` redirige igual.
- ~~La pestaña Comidas~~ (sustituida, ver la revisión al final).
- **"Siguiente"** usa la hora actual en la zona del destino (`@date-fns/tz`) y entiende las paradas pasada la medianoche.
- ~~Rutas de Google Maps en tramos de 3 puntos intermedios~~ (sustituidas, ver la revisión al final).
- El mapa (Leaflet) se carga en diferido (`lazy`) para que no pese en la carga inicial. Las teselas de OpenStreetMap llevan su atribución y solo se piden al ver el mapa.
- **Entradas por reservar:** los avisos de tipo `reservar` más los lugares **visitados** con `requiere_reserva = si`, sin contar dos veces el mismo lugar. Los lugares de plan B no cuentan.
- **Presupuesto por persona:**
  - comidas: la opción elegida o, si no se ha elegido, la principal;
  - todos los traslados;
  - entradas de los lugares con recomendación `pagar`.
  - Si un restaurante no tiene precio, se avisa de que el total puede ser mayor.

### Dependencias nuevas fuera de la lista

- `@fontsource/inter` y `@fontsource/space-grotesk`. Autoalojan las tipografías para que funcionen sin conexión, con su licencia y versión. Se descartaron Google Fonts (no funciona sin conexión) y copiar los `.woff2` a mano (sin versión ni licencia trazables).

### Estilos

CSS Modules (incluidos en Vite) con las variables del sistema visual en `app/styles.css`. Los iconos son SVG de línea propios (`shared/ui/Icon.tsx`), sin librería de iconos.

## Consecuencias

- Pasar a Google Sheets en la fase 3 consiste en añadir otra implementación de `TripRepository` y cambiar el botón de Importar. Las pantallas no cambian.
- El bloque principal del build ocupa unos 213 kB comprimido. Se revisará el troceado en la fase 5.

## Revisión tras la primera prueba (cambios pedidos por el usuario)

- **Sin pantalla de Comidas.** Se quitan la pestaña "Comidas" de la barra inferior y la ruta `/viaje/:tripId/comida/:paradaId`. La elección se hace en la propia línea de tiempo del Día: cada comida muestra "Elegido: … · ver las 3 opciones" y al pulsarlo despliega las tres opciones con Llamar, Mapa y Elegir. La barra inferior queda en Día · Mapa · Resumen. Esto cambia la sección 9 de `INICIO-PROYECTO.md`.
- **Paradas visitadas.** Las visitas y las comidas se pueden marcar como visitadas desde el Día con un botón (`aria-pressed`). La parada marcada se ve atenuada, tachada y con la etiqueta "Visitada". Se guarda en `visitedStopIds` del viaje; los registros antiguos se leen como "nada visitado". Llegadas, salidas y el alojamiento no se pueden marcar. **Pendiente para la fase 3:** el formato v3 no tiene columna para esto, así que hay que decidir dónde guardarlo en el Sheet.
- **Google Maps por nombre de lugar.** "Cómo llegar", el botón Mapa de cada restaurante y las rutas buscan el lugar por **nombre y dirección** (`buildPlaceQuery`), no por coordenadas, para que Google abra el lugar en sí. Las coordenadas se siguen usando en el mapa de Leaflet y para validar `google_maps_url`.
- **Rutas por franjas en lugar de tramos.** El mapa ofrece "Itinerario de mañana" (del inicio a la comida), "Itinerario de tarde" (de la comida al final) e "Itinerario completo". La comida es la parada cuya opción elegida es de `momento = comida`, y aparece en las dos mitades. Si no hay comida en medio del día, solo se ofrece el completo. Se usa el límite de 9 puntos intermedios (11 paradas) de la app de Google Maps; una franja más larga aparece desactivada con una explicación. En navegadores móviles Google solo admite 3 puntos intermedios, y se avisa de ello.
- El formato de los horarios pasa a `domain/schedule/openingHoursText.ts`, con los textos inyectados, para que `meals` e `itinerary` no dependan entre sí.
- **Segunda revisión de las comidas.** Las opciones ya no se despliegan dentro del Día. Cada comida del itinerario muestra solo el restaurante elegido ("Elegido: …") y se abre como un lugar, en `/viaje/:tripId/comida/:paradaId`, donde están las tres opciones con su información y el botón Elegir. Sigue sin haber pestaña de Comidas en la barra inferior.
