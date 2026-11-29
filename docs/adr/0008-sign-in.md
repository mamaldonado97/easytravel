# 0008 · Entrar con Google en la v2

- **Estado:** aceptada
- **Fecha:** 2026-11-29

## Contexto

Quien abra la app tiene que poder entrar con su cuenta de Google y no volver a hacerlo en cada visita. En el móvil, lo ideal es elegir una de las cuentas que ya tiene en el dispositivo, sin pasar por una página de login en el navegador.

## Decisiones

- **Sesión:** Firebase Authentication con persistencia en IndexedDB (y `localStorage` de respaldo). Firebase renueva la sesión solo, así que se queda abierta hasta que el usuario la cierra.
- **Cuentas del dispositivo:**
  - Se usan el botón oficial de Google y One Tap (Google Identity Services) con **FedCM** (`use_fedcm_for_button` y `use_fedcm_for_prompt`).
  - En Chrome de Android, FedCM muestra una hoja nativa con las cuentas de Google del dispositivo.
  - El token de Google que devuelve se canjea en Firebase (`signInWithCredential`).
  - `auto_select` va desactivado: entrar siempre es una decisión del usuario.
- **Respaldo:** si Google Identity Services no está disponible o no se ha configurado el ID de cliente, el botón "Entrar con Google" abre la página de Google:
  - en una pestaña del navegador, como ventana emergente;
  - en una app instalada en iPhone, por redirección, porque allí las ventanas emergentes fallan. Necesita que la app y Firebase compartan dominio (Firebase Hosting, paso 5).
- **Sin cuenta:** "Continuar sin cuenta" se recuerda en el dispositivo y la app funciona como en la v1. Desde "Mis viajes" se puede entrar más tarde.
- **Pantalla de bienvenida:** solo aparece si Firebase está configurado. Sin las variables `VITE_FIREBASE_*`, la app entra directamente, como en la v1 (útil para tests y desarrollo).
- **Interfaz:** `AccountSession` (`infrastructure/firebase`) y `GoogleAccountPicker` aíslan a Firebase y a Google; los tests usan dobles en memoria (`tests/fakes/fakeAccount.ts`).

## Consecuencias

- En iPhone no hay cuentas "del dispositivo" para la web: se entra con la cuenta de Google que haya en Safari o escribiéndola una vez. Después la sesión queda abierta.
- El SDK de Firebase Auth añade unos 45 kB comprimidos al bundle principal. Se puede cargar en diferido más adelante si hace falta.
- La separación de los viajes por cuenta en el dispositivo llega en el paso 3, con el repositorio de Firestore (ADR 0009).
