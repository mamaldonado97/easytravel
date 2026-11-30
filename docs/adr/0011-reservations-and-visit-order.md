# 0011 · Reservas, visitas en orden y edición de personas

- **Estado:** aceptada
- **Fecha:** 2026-11-30

## Contexto

«Mis viajes» contaba las entradas por reservar, pero no había forma de decir que ya estaban reservadas. Marcar paradas como visitadas obligaba a hacerlo una por una, aunque el día se recorre en orden. Y en la lista de personas con acceso solo se podía quitar a alguien.

## Decisiones

- **Qué hay que reservar** lo decide `listReservations` (dominio): los avisos `reservar` y los lugares del itinerario con `requiere_reserva`. Un lugar que aparece en un aviso se lista una sola vez, con el consejo del aviso. Cada reserva se identifica por el id de su lugar o restaurante, o por el texto del aviso si no nombra ninguno.
- **Cada reserva** sabe para cuándo es (la primera parada en ese lugar o restaurante del itinerario) y su precio por persona (entrada de adulto, o el rango del restaurante).
- **Reservas hechas:** `bookings` en `StoredTrip`, un mapa `reservationId → { time?, note? }`. Una reserva sin hora ni nota se guarda como `{}`, y desmarcarla la borra. Son del viaje, no de cada persona (si alguien reserva, está reservado para todos). En Firestore van en el documento del viaje: el propietario y los editores pueden cambiarlas, los lectores no (`canEditTrip`, antes `canChooseMeals`). Se escriben con `FieldPath`, porque una reserva que solo es un aviso se identifica por su texto, que puede tener puntos.
- **Dónde se ven:**
  - Una pestaña «Reservas» en la barra inferior, con el número de pendientes, que desaparece al llegar a cero.
  - La pantalla tiene dos bloques: **Pendientes**, por día, con qué es, cuándo y precio; y **Hechas**, con lo de hoy arriba durante el viaje y el resto por día.
  - **Marcar no mueve nada:** el botón «Reservado» lo guarda al momento y la tarjeta se queda en su sitio, en verde, con hora y nota opcionales y «Listo» / «Deshacer». Pasa a Hechas al pulsar «Listo» o al volver a la pantalla. Se descartaron una casilla (parecía un formulario, y la tarjeta saltaba de lista) y una hoja que sube desde abajo (sigue siendo algo que se abre).
  - En el día, la parada correspondiente muestra «Reservado · 14:00» o «Sin reservar». En una comida, solo cuenta el restaurante elegido.
  - «Mis viajes» sigue mostrando «X entradas por reservar» y deja de contar las hechas.
- **Cambios seguidos:** marcar una reserva y guardar su hora son dos cambios casi a la vez. Por eso la caché se refresca solo cuando termina el último, y así un refresco intermedio no deshace el siguiente en pantalla.
- **Visitas en orden:** `listStopsChangedByVisit` (dominio). Marcar una parada marca también las anteriores del mismo día, y desmarcarla desmarca las posteriores. Solo cuentan las visitas y las comidas, como antes. `setStopVisited` recibe ahora varias paradas a la vez (`stopIds`), así que el cambio se guarda de una sola vez y se puede deshacer de una sola vez.
- **Editar personas:** `TripSharing.updateMember`. Cambiar el permiso modifica el documento del miembro; cambiar el correo borra el antiguo y crea el nuevo en un solo lote, porque el correo es la clave (y otra persona). El nombre que se guardó al unirse con enlace se pierde al cambiar de correo.

## Consecuencias

- Hay que desplegar las reglas nuevas (`bookings` en `isValidTrip` y para los editores): `npx firebase deploy --only firestore`.
- Pendiente: el aeropuerto de llegada y de salida no aparece en el mapa porque el formato v3 no trae sus coordenadas. Se resolverá más adelante.
