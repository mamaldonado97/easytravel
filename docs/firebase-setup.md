# Crear el proyecto de Firebase (v2)

Esto lo hace **solo el propietario de la app, una vez**. Quien use la app después solo pulsa "Entrar con Google". Lleva unos 10 minutos.

> La consola de Firebase cambia los nombres de los menús de vez en cuando. Si alguno no coincide, busca el más parecido.

## 1. Crear el proyecto

1. Entra en <https://console.firebase.google.com/> con tu cuenta de Google.
2. **Crear un proyecto** (o **Añadir proyecto**). Nombre: `EasyTravel`.
3. Google Analytics: desactívalo; la app no lo usa.
4. Cuando termine, pulsa **Continuar**.

Usa un proyecto **nuevo**, no el de Google Cloud de la v1: aquel tiene la pantalla de consentimiento en modo prueba y la v1 publicada lo sigue usando.

## 2. Activar el inicio de sesión con Google

1. Menú **Compilación → Authentication → Comenzar**.
2. Pestaña **Método de inicio de sesión** → **Google** → **Habilitar**.
3. **Nombre público del proyecto:** `EasyTravel`. Es lo que verán los usuarios al entrar.
4. **Correo electrónico de asistencia:** tu correo. Pulsa **Guardar**.

Firebase crea y publica solo la pantalla de consentimiento de Google, con permisos básicos (nombre, correo y foto). No hay que añadir usuarios de prueba ni pedir verificación.

## 3. Crear la base de datos

1. Menú **Compilación → Firestore Database → Crear base de datos**.
2. **Edición:** Standard.
3. **Ubicación:** `europe-southwest1 (Madrid)` o `eur3 (Europa)`. **No se puede cambiar después.**
4. **Reglas:** empieza en **modo de producción**, que lo deniega todo. Las reglas de verdad se suben desde el repositorio en el paso 6.

## 4. Registrar la app web y copiar su configuración

1. **Configuración del proyecto** (rueda dentada) → **General** → **Tus apps** → icono web `</>`.
2. **Apodo:** `EasyTravel web`. Marca **"Configurar también Firebase Hosting"**.
3. Firebase muestra un bloque `const firebaseConfig = { … }`. Copia estos valores a `.env.local`:

```bash
VITE_FIREBASE_API_KEY=AIza...            # apiKey
VITE_FIREBASE_AUTH_DOMAIN=tu-proyecto.firebaseapp.com   # authDomain
VITE_FIREBASE_PROJECT_ID=tu-proyecto     # projectId
VITE_FIREBASE_APP_ID=1:123:web:abc       # appId
```

Estos valores **no son secretos**: identifican el proyecto y acaban dentro de la app publicada. La seguridad está en las reglas de Firestore y en los dominios autorizados.

## 5. Dominios autorizados

En **Authentication → Configuración → Dominios autorizados** ya aparecen `localhost`, `tu-proyecto.firebaseapp.com` y `tu-proyecto.web.app`, que es donde se publicará la app. No hace falta tocar nada salvo que uses un dominio propio.

## 6. Pásame el ID del proyecto

Con el **ID del proyecto** (`projectId`) dejo el repositorio apuntando a él (`.firebaserc`) y te preparo la subida de las reglas de seguridad. Para subirlas desde tu ordenador:

```bash
npx firebase login
npx firebase deploy --only firestore --project tu-proyecto
```

## Comprobar las reglas en local

```bash
npm run test:rules
```

Arranca el emulador de Firestore y prueba las reglas con usuarios simulados. Necesita **Java 21 o superior**.
