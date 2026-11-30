# 0007 · Firebase como cuenta y almacén de la v2

- **Estado:** aceptada (sustituye en la v2 al almacén de Google Sheets de los ADR 0004 y 0005)
- **Fecha:** 2026-11-29

## Contexto

La v2 tiene que poder usarla cualquier persona a la que se le pase el enlace:

- entrar con su cuenta de Google y que la sesión quede abierta;
- no configurar nada;
- que los viajes de cada uno no se mezclen.

La v1 guardaba cada viaje en un Google Sheet con un token de una hora, la pantalla de consentimiento en modo "Prueba" (usuarios añadidos a mano) y Google Picker para abrir lo compartido.

## Opciones valoradas

| Opción                                                      | Por qué no (o sí)                                                                                                                                          |
| ----------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Google Sheets y un backend propio para el token de refresco | Hay que escribir y mantener un backend con secretos, y publicar en Google una app con acceso a Drive. Compartir sigue dependiendo de Drive y del selector. |
| Supabase                                                    | El plan gratuito pausa el proyecto tras una semana con poca actividad: para una app que se usa de viaje en viaje te la encontrarías parada.                |
| Cloudflare Workers con D1 y un login propio                 | Gratis y sin pausas, pero habría que escribir el login, las sesiones y la API, y responder de su seguridad.                                                |
| **Firebase Authentication, Firestore y Hosting**            | **Elegida.** Sesión persistente sin backend propio, caché sin conexión incluida, seguridad declarativa en reglas, plan gratuito amplio y sin pausas.       |

**Hosting:** la app se publica en Firebase Hosting y no en GitHub Pages, Vercel ni Cloudflare Pages. Ahí el login por redirección (el que funciona en un iPhone con la app instalada) comparte dominio con la app sin configurar nada.

- GitHub Pages no permite reenviar peticiones.
- Cloudflare Pages no reenvía a dominios externos sin escribir una función.
- Vercel funcionaría con una regla de reenvío, pero añade otra cuenta y otra pieza que mantener.

## Decisiones

- **Login:**
  - Google mediante Firebase Authentication, con nombre, correo y foto. No pide ningún permiso sensible, así que Google no exige verificar la app ni limita el número de usuarios.
  - La sesión se guarda en el navegador y se renueva sola.
- **Identidad para compartir:** el **correo verificado** de la cuenta, en minúsculas. Las reglas exigen `email_verified`, para que nadie pueda reclamar la invitación de otro con un correo sin verificar.
- **Modelo de datos (Firestore):**
  - `trips/{tripId}` guarda:
    - `ownerId` y `ownerEmail`;
    - `title`, `destination`, `startDate`, `endDate` y `schemaVersion`, para listar sin descargar el viaje entero;
    - `sourceText`: la salida del prompt ya validada, que se vuelve a validar al leerla, como hasta ahora;
    - `mealSelections` y `bookings` (ADR 0011), compartidos entre los miembros;
    - `createdAt` y `updatedAt`.
  - `trips/{tripId}/members/{email}`: con quién está compartido y con qué rol (`reader` o `writer`).
  - `trips/{tripId}/userState/{uid}`: estado privado de cada persona (paradas visitadas).
  - `invites/{código}`: enlaces para compartir. Saber el código da permiso para unirse con el rol del enlace. El código se puede leer, pero nunca listar.
- **Reglas de seguridad** (`firestore.rules`), aplicadas en los servidores de Google:

  | Quién                 | Qué puede hacer                                 |
  | --------------------- | ----------------------------------------------- |
  | Propietario           | Todo, salvo traspasar el viaje                  |
  | Editor                | Solo cambiar `mealSelections` y `bookings`      |
  | Lector                | Solo leer                                       |
  | Cada persona          | Leer y escribir solo su `userState`             |
  | Alguien con el enlace | Unirse con su propio correo y el rol del enlace |
  - Las consultas de "mis viajes" solo pueden pedir los propios (`ownerId == uid`) y los compartidos conmigo (consulta a todos los `members` filtrando por mi correo).

- **Tests de las reglas:** `npm run test:rules`, con el emulador de Firestore y usuarios simulados, cubre que los viajes no se mezclan, los roles, los enlaces y el estado privado. Necesita Java 21 o superior.
- **Configuración en la app:** los valores de la app web de Firebase (`VITE_FIREBASE_*`) son públicos por diseño y van dentro del build. La protección está en las reglas y en los dominios autorizados.
- **Sin cuenta:** se mantiene "Continuar sin cuenta", con los viajes solo en el dispositivo (IndexedDB), como en la v1.
- **Sin conexión:** la caché persistente de Firestore guarda lo leído y pone en cola lo escrito. La copia local se separa por cuenta y se borra al cerrar sesión.
- **Fuera de la v2 inicial:** Google Sheets, Drive, Google Picker y la clave de API. Un "Exportar a Google Sheets" opcional puede volver más adelante.

## Consecuencias

- El propietario del proyecto crea una vez el proyecto de Firebase (`docs/firebase-setup.md`); el resto de usuarios no configuran nada.
- Se pierde poder editar el viaje a mano en el Sheet; se corrige reimportando el texto.
- Dependencias nuevas: `firebase` y, para los tests, `firebase-tools` y `@firebase/rules-unit-testing`. Los scripts de instalación de `@firebase/util`, `protobufjs` y `re2` quedan denegados en `allowScripts` porque no hacen falta: configuración automática, una comprobación de versión y un módulo nativo opcional.
