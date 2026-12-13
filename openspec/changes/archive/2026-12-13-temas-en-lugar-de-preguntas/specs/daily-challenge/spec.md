## ADDED Requirements

### Requirement: La interfaz habla de temas
Todo texto que el jugador ve u oye con un lector de pantalla SHALL llamar "tema" a cada una de las 3 preguntas del reto, en singular y en plural, y MUST NOT usar la palabra "pregunta". Esto incluye la portada, los botones, el campo de respuesta, las etiquetas accesibles, los mensajes de error y la política de privacidad.

#### Scenario: Leer el tema
- **WHEN** empieza la fase de lectura de un tema
- **THEN** el campo de respuesta, deshabilitado, muestra "Lee el tema…"

#### Scenario: Marcas del HUD con lector de pantalla
- **WHEN** un lector de pantalla recorre el HUD con el primer tema cerrado en nivel Retro
- **THEN** anuncia la lista "Temas" y su primera marca como "Tema 1: Retro"

#### Scenario: Ninguna "pregunta" a la vista
- **WHEN** el jugador recorre la portada, una partida completa, los resultados y la política de privacidad
- **THEN** no ve ni oye la palabra "pregunta" en ningún texto ni etiqueta accesible

### Requirement: "Cómo se juega" explica los temas
La sección "Cómo se juega" de la portada SHALL explicar que cada día hay 3 temas y que en cada uno hay 1 minuto para escribir todo lo que se te ocurra que encaje.

#### Scenario: Explicación en la portada
- **WHEN** un jugador hace scroll hasta "Cómo se juega"
- **THEN** lee que cada día hay 3 temas, con 3 segundos para leer cada uno y 1 minuto para escribir todo lo que se le ocurra que encaje

## MODIFIED Requirements

### Requirement: Avance entre preguntas a ritmo del jugador
Tras el revelado de una pregunta, la siguiente SHALL empezar solo cuando el jugador pulse "Viajar" y termine el salto entre preguntas (o, si la pregunta cerró sin respuestas, cuando pulse "Siguiente tema").

#### Scenario: Pausa entre preguntas
- **WHEN** el jugador está en el revelado de la pregunta 1
- **THEN** la pregunta 2 no empieza hasta que pulse "Viajar", y su fase de lectura empieza al terminar el salto

### Requirement: Inicio de la partida desde la portada
La portada SHALL mostrar las reglas del reto: la primera pantalla resume "3 temas · 1 minuto por tema" y "cuanto más rara la respuesta, más atrás viajas", y la sección "Cómo se juega" explica también la fase de lectura de 3 segundos. Pulsar "Jugar" en la portada con el reto de hoy sin empezar SHALL iniciar la primera pregunta de inmediato, sin una pantalla intermedia de confirmación.

#### Scenario: Pulsar Jugar en la portada
- **WHEN** un jugador que aún no ha empezado el reto de hoy pulsa "Jugar" en la portada
- **THEN** empieza la fase de lectura de la pregunta 1 sin pasar por otra pantalla

#### Scenario: Reglas visibles antes de jugar
- **WHEN** un jugador abre la portada
- **THEN** ve en la primera pantalla "3 temas · 1 minuto por tema" y "cuanto más rara la respuesta, más atrás viajas" y, al hacer scroll hasta "Cómo se juega", que tendrá 3 segundos para leer cada tema
