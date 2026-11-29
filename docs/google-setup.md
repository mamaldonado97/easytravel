# Conectar EasyTravel con Google

Esta guía configura un proyecto de Google Cloud para que la app pueda crear y leer los Google Sheets de tus viajes. Se hace **una vez** y lleva unos 15 minutos. No hay servidor: la app habla directamente con Google desde el navegador, con tu cuenta.

Al terminar tendrás tres valores para el archivo `.env.local`:

| Variable                     | Para qué sirve                                               | ¿Hace falta ya?                                       |
| ---------------------------- | ------------------------------------------------------------ | ----------------------------------------------------- |
| `VITE_GOOGLE_CLIENT_ID`      | Iniciar sesión con Google y usar Sheets y Drive              | **Sí** (sin él, la app solo guarda en el dispositivo) |
| `VITE_GOOGLE_API_KEY`        | El selector de archivos de Google (abrir viajes compartidos) | En la fase 4; puedes crearla ya                       |
| `VITE_GOOGLE_PROJECT_NUMBER` | Lo mismo que la anterior                                     | En la fase 4; puedes copiarlo ya                      |

> Google renombra los menús de la consola de vez en cuando. Si un nombre no coincide exactamente, busca el más parecido. Entre paréntesis va el nombre antiguo cuando ha cambiado hace poco.

## 1. Crear el proyecto

1. Entra en <https://console.cloud.google.com/> con tu cuenta de Google.
2. En el selector de proyecto (arriba a la izquierda), pulsa **Nuevo proyecto**.
3. Nombre: `EasyTravel` (o el que quieras). Organización: déjala como esté. Pulsa **Crear**.
4. Cuando termine, asegúrate de que el proyecto seleccionado arriba es el nuevo.

## 2. Activar las APIs

En **APIs y servicios → Biblioteca**, busca cada una de estas y pulsa **Habilitar**:

1. **Google Sheets API**
2. **Google Drive API**
3. **Google Picker API** (para la fase 4)

## 3. Configurar la pantalla de consentimiento

Es lo que verás al conectar la app con tu cuenta. Está en **Google Auth Platform** (antes: **APIs y servicios → Pantalla de consentimiento de OAuth**).

1. Pulsa **Comenzar** (o **Configurar**).
2. **Información de la aplicación:** nombre `EasyTravel` y tu correo como correo de asistencia.
3. **Público / Audiencia:** elige **Externo**.
4. **Información de contacto:** tu correo.
5. Acepta la política y pulsa **Crear**.
6. En **Público / Audiencia**, comprueba que el estado de publicación es **Prueba** (_Testing_). **No la publiques**: en modo prueba no hace falta que Google revise la app.
7. En ese mismo apartado, en **Usuarios de prueba**, pulsa **Añadir usuarios** y añade tu correo y el de tu acompañante. Solo esas cuentas podrán conectarse.
8. En **Acceso a datos** (_Data access_, antes "Permisos" o "Scopes"), pulsa **Añadir o quitar permisos** y marca solo `.../auth/drive.file` ("Ver, editar, crear y eliminar solo los archivos de Google Drive que uses con esta aplicación"). Guarda.

Con `drive.file` la app solo puede ver los archivos que ella misma crea o que tú abres con ella. **No ve el resto de tu Drive.**

## 4. Crear el ID de cliente OAuth

1. Ve a **Google Auth Platform → Clientes** (antes: **APIs y servicios → Credenciales → Crear credenciales → ID de cliente de OAuth**).
2. **Crear cliente** → tipo de aplicación **Aplicación web**.
3. Nombre: `EasyTravel web`.
4. **Orígenes de JavaScript autorizados**, añade:
   - `http://localhost:5173` (para desarrollo con `npm run dev`).
   - `http://localhost:4173` (para `npm run preview`).
   - Más adelante, el dominio donde se publique la app (fase 5), por ejemplo `https://tu-usuario.github.io`.
5. **URIs de redireccionamiento autorizados:** déjalo vacío; la app no los usa.
6. Pulsa **Crear** y copia el **ID de cliente**. Termina en `.apps.googleusercontent.com`.

## 5. Crear la clave de API (para la fase 4)

1. **APIs y servicios → Credenciales → Crear credenciales → Clave de API**.
2. Copia la clave y pulsa **Editar clave** (o **Restringir clave**):
   - **Restricciones de aplicaciones:** **Sitios web**, y añade `http://localhost:5173/*`, `http://localhost:4173/*` y, más adelante, tu dominio de despliegue (`https://tu-usuario.github.io/*`).
   - **Restricciones de API:** **Restringir clave** → marca solo **Google Picker API**.
3. Guarda.

## 6. Copiar el número de proyecto (para la fase 4)

En la página principal del proyecto (**Panel** o **Información del proyecto**), copia el **Número de proyecto**. Es un número largo, distinto del ID de proyecto.

## 7. Rellenar `.env.local`

En la carpeta del proyecto:

```bash
cp .env.example .env.local
```

Abre `.env.local` y pega los valores:

```bash
VITE_GOOGLE_CLIENT_ID=1234567890-abcdefg.apps.googleusercontent.com
VITE_GOOGLE_API_KEY=AIza...
VITE_GOOGLE_PROJECT_NUMBER=1234567890
```

`.env.local` está en `.gitignore`: **no se sube nunca al repositorio.** El ID de cliente y la clave acaban dentro de la app publicada, que es lo normal en una app sin servidor. Por eso la clave va restringida a tus dominios y a la Picker API.

Reinicia `npm run dev` después de cambiar el archivo.

## 8. Probarlo

1. `npm run dev` y abre <http://localhost:5173>.
2. **Importar viaje nuevo** → pega la salida del prompt (o `tests/fixtures/lisboa-v3-valida.txt`) → **Crear Google Sheet**.
3. Se abre la ventana de Google:
   - Elige una de las cuentas de prueba.
   - Verás el aviso **"Google no ha verificado esta aplicación"**. Es normal en modo prueba: pulsa **Continuar**.
   - Acepta el permiso.
4. La app crea en tu Drive un Sheet llamado `Viaje · Lisboa · 2026-12-11`, con 10 pestañas, y abre el viaje. Arriba verás "Google Sheet · sincronizado el …" y el enlace **Abrir el Google Sheet**.
5. **Comprueba la sincronización:** abre el Sheet, cambia por ejemplo un `titulo` en la pestaña `itinerario` y vuelve a la app. El cambio aparece al volver a la pestaña de la app (o en menos de un minuto).
6. **Comprueba el modo sin conexión:** en DevTools → Network → **Offline**, recarga la app. El viaje sigue ahí con el aviso "Sin conexión · datos del …".

## 9. Compartir un viaje con otra cuenta

1. La otra persona tiene que estar en **Usuarios de prueba** (paso 3.7).
2. En tu viaje: **Resumen → Compartir** → escribe su correo de Google → elige "Ver el viaje" o "Ver y editar" → **Compartir**. Google le envía un correo con el enlace al Sheet.
3. En su dispositivo (o en otra ventana de incógnito con su cuenta), en EasyTravel:
   1. **Mis viajes → Abrir viaje compartido conmigo**.
   2. Conecta con su cuenta.
   3. En el selector de Google, pestaña **Compartidos conmigo**, elige `Viaje · Lisboa · 2026-12-11`.
4. El viaje se abre completo. Si tiene permiso de edición, sus elecciones de comida se guardan en el mismo Sheet y las verás al sincronizar.

## 10. Publicar la app (GitHub Pages)

La app se publica sola con cada push a `main`, en `https://<tu-usuario>.github.io/easytravel/`.

1. En GitHub, en el repositorio: **Settings → Pages → Build and deployment → Source: GitHub Actions**.
2. **Settings → Secrets and variables → Actions → pestaña Variables → New repository variable**. Crea las tres variables con los mismos valores que `.env.local`: `VITE_GOOGLE_CLIENT_ID`, `VITE_GOOGLE_API_KEY` y `VITE_GOOGLE_PROJECT_NUMBER`. Van como variables y no como secretos porque acaban dentro de la app publicada igualmente.
3. En Google Cloud, añade el dominio de Pages:
   - En el **ID de cliente OAuth** (paso 4), en _Orígenes de JavaScript autorizados_: `https://<tu-usuario>.github.io`. Solo el dominio, sin `/easytravel`.
   - En la **clave de API** (paso 5), en _Sitios web_: `https://<tu-usuario>.github.io/*`.
4. Haz push a `main` (o lanza **Actions → Deploy to GitHub Pages → Run workflow**). Cuando termine, la URL aparece en el resumen del job `deploy`.

### Instalarla en el móvil

- **Android (Chrome):** abre la URL; en "Mis viajes" aparece **Instala EasyTravel → Instalar**. También funciona desde el menú ⋮ → **Instalar aplicación**.
- **iPhone (Safari):** abre la URL → botón **Compartir** → **Añadir a pantalla de inicio**.
- Abre la app instalada una vez **con conexión** y entra en tu viaje y su mapa. A partir de ahí funciona sin conexión: el viaje, la guía y las teselas del mapa que hayas visto.

## Problemas habituales

| Síntoma                                                                          | Causa probable y solución                                                                                                                                    |
| -------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| No aparece el botón "Crear Google Sheet", solo "Guardar viaje"                   | Falta `VITE_GOOGLE_CLIENT_ID` en `.env.local`, o no has reiniciado `npm run dev`.                                                                            |
| La ventana de Google dice `Error 400: redirect_uri_mismatch` u `origin_mismatch` | El origen exacto (`http://localhost:5173`, sin barra final) no está en **Orígenes de JavaScript autorizados**. Los cambios tardan unos minutos en aplicarse. |
| `Error 403: access_denied` al conectar                                           | Tu cuenta no está en **Usuarios de prueba**.                                                                                                                 |
| La ventana de Google no se abre                                                  | El navegador bloqueó la ventana emergente: permite las ventanas emergentes de `localhost`.                                                                   |
| "No se ha podido conectar con Google" al cabo de un rato                         | El acceso de Google dura una hora; pulsa **Conectar con Google** otra vez. Es una limitación de las apps sin servidor.                                       |
| "Google no ha respondido bien"                                                   | Comprueba que **Google Sheets API** y **Google Drive API** están habilitadas.                                                                                |
| "Abrir viaje compartido conmigo" aparece desactivado                             | Faltan `VITE_GOOGLE_API_KEY` o `VITE_GOOGLE_PROJECT_NUMBER` en `.env.local`.                                                                                 |
| El selector de Google da error o aparece vacío                                   | La clave de API no tiene habilitada la **Google Picker API** o no incluye tu origen (`http://localhost:5173/*`) en las restricciones de sitios web.          |
| Al elegir el Sheet: "No tienes permiso para abrir este Sheet"                    | El número de proyecto no es el de este proyecto: Picker concede el acceso a la app de ese número.                                                            |
| En la versión publicada, "Crear Google Sheet" no aparece                         | Faltan las variables del repositorio (paso 10.2) o se añadieron después del último despliegue: vuelve a lanzar el workflow.                                  |
| En la versión publicada, Google da `origin_mismatch`                             | Falta `https://<tu-usuario>.github.io` en los orígenes autorizados del ID de cliente (paso 10.3).                                                            |
