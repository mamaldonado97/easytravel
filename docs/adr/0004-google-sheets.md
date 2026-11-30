# 0004 · Google Sheets como almacén del viaje (fase 3)

- **Estado:** sustituida por [0009](0009-account-trips.md) y [0010](0010-sharing-account-trips.md) (v2)
- **Fecha:** 2026-11-29

## Contexto

La fase 3 conecta la app con Google: crear el Sheet de cada viaje, leerlo con la misma validación que la importación, guardar la elección de comida y seguir funcionando sin conexión. No hay backend.

## Decisiones

### Permisos: solo `drive.file`

- Se pide únicamente `https://www.googleapis.com/auth/drive.file`. Google Sheets API acepta este permiso en `spreadsheets.create`, `values.batchGet`, `values.batchUpdate`, `values.update` y `spreadsheets.batchUpdate` para los archivos que la app ha creado o que el usuario ha abierto con ella, así que **no hace falta el permiso `spreadsheets`**, que daría acceso a todos los Sheets del usuario.
- Consecuencia: en la fase 4, un viaje compartido solo se puede abrir eligiéndolo con Google Picker, que concede acceso a ese archivo concreto.

### Autenticación

- Google Identity Services con el **modelo de token** (`initTokenClient`), cargado como script externo. No se añade ninguna dependencia: los tipos se comprueban en tiempo de ejecución.
- El token dura una hora. Se guarda en memoria y en `sessionStorage`, así que sobrevive a una recarga pero no a cerrar la pestaña. No hay token de refresco, porque eso exigiría un servidor. Cuando caduca, la app sigue mostrando la copia local y ofrece "Conectar con Google".
- La ventana de consentimiento se abre directamente desde el clic. El script se precarga al arrancar para que el navegador no la bloquee.

### Llamadas a Google

- `fetch` directo a las API REST detrás de `SpreadsheetGateway` y `DriveGateway` (`infrastructure/google`). Cada respuesta se valida con Zod y cada fallo vuelve como `Result` (`unauthorized`, `forbidden`, `notFound`, `offline`…).
- **Al crear el Sheet:**
  1. Se crea con las 10 pestañas y la fila 1 fija.
  2. Se da formato **de texto plano** a todas las celdas y negrita a la cabecera. Con formato de texto, si alguien edita el Sheet a mano, Google no convierte "10:30" en una hora ni "3.1" en un número.
  3. Se escriben los valores con `valueInputOption: RAW`.
  4. Se marca en Drive con `appProperties` (`app=viajes`, `schemaVersion=3`).
- **Al leer:** un único `values.batchGet` con `FORMATTED_VALUE`. Google omite las celdas vacías al final de cada fila, así que se rellenan hasta el ancho de la cabecera.

### Sincronización y caché

- El repositorio (`infrastructure/storage/tripRepository.ts`) siempre responde desde IndexedDB al momento. La sincronización con Google va aparte (`syncTrip`): primero envía los cambios pendientes y después lee el Sheet.
- **Formato de la caché:** el Sheet leído se guarda como texto en formato v3 y se valida con `validateImportText`, igual que una importación.
  - Si **valida**, sustituye a la copia local y la vista se actualiza sin cambiar de pantalla.
  - Si **no valida** (alguien lo ha roto a mano), se sigue mostrando la última versión válida. El texto inválido se guarda para el aviso "El Sheet tiene errores" y la pantalla **Ver informe** (`/viaje/:id/informe`).
- **Cuándo se sincroniza** (TanStack Query, `networkMode: 'online'`): al abrir el viaje, al volver a la pestaña o recuperar la conexión (como mucho cada minuto) y justo después de elegir una comida.
- **Elección de comida:**
  - Se guarda primero en el dispositivo como cambio pendiente.
  - En la siguiente sincronización se escribe en la celda `ref_id` de su fila del `itinerario`. La fila se busca por `dia` y `orden` en el Sheet actual, por si alguien ha movido filas.
  - Sin conexión, el cambio espera y se envía al recuperarla.
- **Descubrir viajes:** con la cuenta conectada, "Mis viajes" busca en Drive los Sheets con esas `appProperties` y guarda en el dispositivo los que todavía no estén. Los que no validan se ignoran.
- **Borrar** un viaje guardado en un Sheet solo lo quita del dispositivo ("Quitar de este dispositivo"); el Sheet sigue en Drive.

### Paradas visitadas: solo en el dispositivo

El formato v3 no tiene columna para esto y añadir una pestaña cambiaría el contrato del prompt. Las paradas visitadas son una lista personal que se guarda solo en el dispositivo. Si más adelante se quiere compartir, se puede añadir una pestaña `estado_app` que el validador ignore.

### Sin Google configurado

Si falta `VITE_GOOGLE_CLIENT_ID`, la app funciona como en la fase 2: el botón de Importar es "Guardar viaje" y el viaje solo se guarda en el dispositivo. Con Google configurado, el botón principal es "Crear Google Sheet" y queda la opción "Guardar solo en este dispositivo".

## Consecuencias

- El viaje se puede editar a mano en el Sheet. Los errores se ven en la app sin que el viaje deje de mostrarse.
- Hay que pulsar "Conectar con Google" una vez por sesión (o cada hora). Es el precio de no tener servidor.
- Los tests usan MSW para las llamadas HTTP (`tests/google/gateways.test.ts`) y un Google falso en memoria para el repositorio y la app (`tests/fakes/fakeGoogle.ts`).
