# 0005 · Compartir viajes (fase 4)

- **Estado:** sustituida por [0010](0010-sharing-account-trips.md) (v2)
- **Fecha:** 2026-11-29

## Contexto

El viaje se comparte compartiendo su Google Sheet. Con el permiso `drive.file`, quien recibe el Sheet no puede leerlo desde la app hasta que lo elige con Google Picker.

## Decisiones

- **Compartir por email** con `permissions.create` de Drive (`type: user`, `role: reader | writer`, `sendNotificationEmail: true`). Google envía el correo con el enlace; la app no manda nada por su cuenta.
  - "Ver y editar" es la opción por defecto, porque quien viaja contigo suele querer elegir comidas.
  - El email se comprueba antes de llamar a Google (`isValidEmailAddress`). Si Google lo rechaza con un 400, también se muestra como "correo no válido".
- **Quién tiene acceso:** la pantalla Compartir (`/viaje/:id/compartir`) lista los permisos de tipo usuario con `permissions.list`. Los enlaces públicos y los grupos se omiten. Desde la app no se puede quitar el acceso: se hace en Drive.
- **"Compartido":** el viaje sabe si su Sheet está compartido (`files.get?fields=shared`). Se actualiza al compartir desde la app y en cada sincronización, así que también refleja lo que se cambie desde Drive.
- **Abrir un viaje compartido conmigo:**
  1. "Mis viajes" abre Google Picker con dos vistas de hojas de cálculo: "Compartidos conmigo" primero y después todas.
  2. Elegir el archivo concede a la app acceso a ese Sheet con `drive.file`.
  3. Después se lee y se valida como cualquier Sheet.
  4. Si no es un viaje válido, se explica y no se guarda nada.
- **Configuración:** Picker necesita la clave de API (`VITE_GOOGLE_API_KEY`) y el número de proyecto (`VITE_GOOGLE_PROJECT_NUMBER`, como `appId`, para que el permiso se conceda a esta app). Si faltan, el botón aparece desactivado con una explicación.
- **Sin dependencias del Picker:** Google Picker y `gapi` se cargan como scripts de Google. Sus métodos se comprueban en tiempo de ejecución, sin paquetes de tipos.
- **Sin dependencia circular entre features:** `TripsScreen` (en `trips`) recibe el botón de `sharing` como propiedad (`openSharedTripAction`), que monta `app/appRoutes.tsx`. Así `sharing` depende de `trips` y no al revés.

## Consecuencias

- Quien recibe el viaje tiene que haberse conectado con una cuenta de prueba del proyecto mientras la pantalla de consentimiento esté en modo "Prueba".
- Las paradas visitadas siguen siendo de cada dispositivo (ADR 0004). Las elecciones de comida sí se comparten, porque se escriben en el Sheet.
