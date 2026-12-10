# Spec Delta

## ADDED Requirements

### Requirement: Primera pantalla de la portada
La primera pantalla de la portada SHALL ocupar al menos el alto de la ventana y mostrar solo el letrero, un lema de una frase y la acción principal que corresponda al estado del día (o su skeleton, su error o el aviso de que hoy no hay reto). El resto de la información MUST quedar por debajo, visible al hacer scroll.

#### Scenario: Abrir la portada
- **WHEN** un jugador abre la portada en una ventana de 1280 × 800 px
- **THEN** ve el letrero, el lema y el botón "Jugar" sin hacer scroll, y no ve la escala de rarezas hasta hacer scroll

#### Scenario: Pantalla estrecha
- **WHEN** un jugador abre la portada en una pantalla de 360 × 640 px
- **THEN** el letrero, el lema y la acción principal caben en la primera pantalla, completos y sin desbordar

### Requirement: Información de la portada al hacer scroll
Debajo de la primera pantalla, la portada SHALL mostrar tres secciones: "Cómo se juega", con las reglas del reto; la escala de rarezas, con los cinco niveles y sus puntos; y el viaje en el tiempo, que explica que cada punto es un año atrás hasta el año mínimo del viaje.

#### Scenario: Hacer scroll en la portada
- **WHEN** el jugador hace scroll bajo la primera pantalla
- **THEN** ve "Cómo se juega", los niveles "Lo de siempre" (1), "De ayer" (2), "Retro" (3), "Vintage" (5) y "Reliquia" (10), y que cada punto le lleva un año atrás, como mucho hasta 1850

## MODIFIED Requirements

### Requirement: Avance entre preguntas a ritmo del jugador
Tras el revelado de una pregunta, la siguiente SHALL empezar solo cuando el jugador pulse "Viajar" y termine el salto entre preguntas (o, si la pregunta cerró sin respuestas, cuando pulse "Siguiente pregunta").

#### Scenario: Pausa entre preguntas
- **WHEN** el jugador está en el revelado de la pregunta 1
- **THEN** la pregunta 2 no empieza hasta que pulse "Viajar", y su fase de lectura empieza al terminar el salto

### Requirement: Inicio de la partida desde la portada
La portada SHALL mostrar las reglas del reto: la primera pantalla resume que son 3 preguntas con 1 minuto para responder, y la sección "Cómo se juega" explica también la fase de lectura de 3 segundos. Pulsar "Jugar" en la portada con el reto de hoy sin empezar SHALL iniciar la primera pregunta de inmediato, sin una pantalla intermedia de confirmación.

#### Scenario: Pulsar Jugar en la portada
- **WHEN** un jugador que aún no ha empezado el reto de hoy pulsa "Jugar" en la portada
- **THEN** empieza la fase de lectura de la pregunta 1 sin pasar por otra pantalla

#### Scenario: Reglas visibles antes de jugar
- **WHEN** un jugador abre la portada
- **THEN** ve en la primera pantalla que son 3 preguntas con 1 minuto para responder y, al hacer scroll hasta "Cómo se juega", que tendrá 3 segundos para leer cada pregunta

### Requirement: Cuenta atrás en la portada tras completar el reto
Con el reto de hoy completado, la portada SHALL mostrar en su primera pantalla, debajo del botón "Ver tus resultados", el texto "El próximo reto empieza en" y el tiempo que falta hasta el siguiente reto, actualizado cada segundo según la hora del servidor. Al llegar a 0, la portada SHALL volver a consultar el estado del día y mostrar la acción que corresponda.

#### Scenario: Ver la cuenta atrás tras completar el reto
- **WHEN** un jugador que ya completó el reto de hoy abre la portada
- **THEN** ve el botón "Ver tus resultados" y, debajo, "El próximo reto empieza en" con el tiempo restante hasta el siguiente reto en el mismo formato que en Resultados

#### Scenario: Sin cuenta atrás en otros estados
- **WHEN** un jugador abre la portada con el reto de hoy sin empezar, a medias o en un día sin reto
- **THEN** no ve la cuenta atrás

#### Scenario: Llega la hora del siguiente reto
- **WHEN** un jugador tiene la portada abierta con el reto completado y la cuenta atrás llega a 0
- **THEN** la portada vuelve a consultar el estado del día y, si ya hay reto nuevo, ve el botón "Jugar" en lugar de "Ver tus resultados" y deja de ver la cuenta atrás

#### Scenario: El servidor aún no ha abierto el reto nuevo
- **WHEN** la cuenta atrás llega a 0 y el servidor responde que el reto de hoy sigue completado
- **THEN** la portada sigue mostrando "Ver tus resultados" con la cuenta atrás que indique el servidor, y no repite la consulta de forma continua

## REMOVED Requirements

### Requirement: Terminar una pregunta antes de tiempo
**Reason**: Para conservar la incertidumbre y el ritmo de la partida, cada pregunta se juega su minuto completo; el botón "Terminar" desaparece.
**Migration**: La pregunta se cierra al agotarse el tiempo (requisito "Periodo de respuesta de 60 segundos controlado por el servidor"). El servidor conserva la función de cierre; el cliente la llama solo al llegar el tiempo a 0.
