## MODIFIED Requirements

### Requirement: Inicio de la partida desde la portada
La portada SHALL mostrar las reglas del reto. Mientras el reto de hoy no esté completado, la primera pantalla SHALL resumir "3 temas · 1 minuto por tema" y "cuanto más rara la respuesta, más atrás viajas". La sección "Cómo se juega" SHALL explicar también la fase de lectura de 3 segundos. Pulsar "Jugar" en la portada con el reto de hoy sin empezar SHALL iniciar la primera pregunta de inmediato, sin una pantalla intermedia de confirmación.

#### Scenario: Pulsar Jugar en la portada
- **WHEN** un jugador que aún no ha empezado el reto de hoy pulsa "Jugar" en la portada
- **THEN** empieza la fase de lectura de la pregunta 1 sin pasar por otra pantalla

#### Scenario: Reglas visibles antes de jugar
- **WHEN** un jugador que no ha completado el reto de hoy abre la portada
- **THEN** ve en la primera pantalla "3 temas · 1 minuto por tema" y "cuanto más rara la respuesta, más atrás viajas" y, al hacer scroll hasta "Cómo se juega", que tendrá 3 segundos para leer cada tema

#### Scenario: Sin lema con el reto completado
- **WHEN** un jugador que ya completó el reto de hoy abre la portada
- **THEN** no ve "3 temas · 1 minuto por tema" ni "cuanto más rara la respuesta, más atrás viajas" en la primera pantalla, y sigue viendo "Cómo se juega" al hacer scroll

### Requirement: Cuenta atrás en la portada tras completar el reto
Con el reto de hoy completado, la portada SHALL mostrar en su primera pantalla, en el sitio del lema y encima del coche, el texto "El próximo reto empieza en" y el tiempo que falta hasta el siguiente reto, actualizado cada segundo según la hora del servidor. El botón "Ver tus resultados" SHALL ir debajo del coche. Al llegar a 0, la portada SHALL volver a consultar el estado del día y mostrar la acción que corresponda.

#### Scenario: Ver la cuenta atrás tras completar el reto
- **WHEN** un jugador que ya completó el reto de hoy abre la portada
- **THEN** ve "El próximo reto empieza en" con el tiempo restante hasta el siguiente reto, en el mismo formato que en Resultados, encima del coche, y el botón "Ver tus resultados" debajo del coche

#### Scenario: Sin cuenta atrás en otros estados
- **WHEN** un jugador abre la portada con el reto de hoy sin empezar, a medias o en un día sin reto
- **THEN** no ve la cuenta atrás

#### Scenario: Llega la hora del siguiente reto
- **WHEN** un jugador tiene la portada abierta con el reto completado y la cuenta atrás llega a 0
- **THEN** la portada vuelve a consultar el estado del día y, si ya hay reto nuevo, ve el lema en lugar de la cuenta atrás y el botón "Jugar" en lugar de "Ver tus resultados"

#### Scenario: El servidor aún no ha abierto el reto nuevo
- **WHEN** la cuenta atrás llega a 0 y el servidor responde que el reto de hoy sigue completado
- **THEN** la portada sigue mostrando "Ver tus resultados" con la cuenta atrás que indique el servidor, y no repite la consulta de forma continua

### Requirement: Primera pantalla de la portada
La primera pantalla de la portada SHALL ocupar al menos el alto de la ventana y mostrar solo el letrero, un texto según el estado del día (el lema de una frase o, con el reto completado, la cuenta atrás hasta el siguiente reto) y la acción principal que corresponda (o su skeleton, su error o el aviso de que hoy no hay reto). El resto de la información MUST quedar por debajo, visible al hacer scroll.

#### Scenario: Abrir la portada
- **WHEN** un jugador abre la portada en una ventana de 1280 × 800 px
- **THEN** ve el letrero, el lema y el botón "Jugar" sin hacer scroll, y no ve la escala de rarezas hasta hacer scroll

#### Scenario: Pantalla estrecha
- **WHEN** un jugador abre la portada en una pantalla de 360 × 640 px
- **THEN** el letrero, el lema y la acción principal caben en la primera pantalla, completos y sin desbordar

## ADDED Requirements

### Requirement: Distribución de la primera pantalla de la portada
La primera pantalla de la portada SHALL mostrar encima del coche del escenario, entre el letrero y el coche y más cerca del letrero, el texto que corresponda al estado del día (el lema, la cuenta atrás, el aviso de día sin reto o el mensaje de error), y debajo del coche la acción principal o, mientras carga, su skeleton. Debajo del coche MUST NOT ir ningún texto salvo los botones y el enlace "Cómo se juega".

#### Scenario: Botón debajo del coche
- **WHEN** un jugador abre la portada en una ventana de 390 × 844 px o de 1440 × 900 px
- **THEN** el botón de la acción principal empieza por debajo del borde inferior del coche, sin solaparse con él, y el lema queda por encima del coche

#### Scenario: Sin reto hoy
- **WHEN** un jugador abre la portada un día sin reto
- **THEN** ve el aviso de que hoy no hay reto encima del coche y no hay ningún botón debajo del coche

#### Scenario: Error al cargar
- **WHEN** la consulta del estado del día falla al abrir la portada
- **THEN** el mensaje de error se ve encima del coche y "Reintentar" debajo del coche

### Requirement: Acción de la portada siempre en el mismo sitio
La acción principal de la portada SHALL empezar a la misma altura en todos los estados del día, justo debajo del coche y sin taparlo. Cuando el alto de la ventana no deja sitio a "Cómo se juega" debajo del botón, el enlace SHALL pasar por debajo del pliegue y el botón MUST NOT moverse.

#### Scenario: Mismo sitio en todos los estados
- **WHEN** un jugador ve la portada con el reto sin empezar y otro, con la misma ventana, la ve con el reto completado
- **THEN** "Jugar" y "Ver tus resultados" empiezan a la misma altura

#### Scenario: Pantalla baja
- **WHEN** un jugador abre la portada en una ventana de 375 × 667 px
- **THEN** el botón de la acción principal sigue empezando debajo del coche, sin solaparse con él, y "Cómo se juega" se ve debajo del botón o al hacer scroll, sin taparlo
