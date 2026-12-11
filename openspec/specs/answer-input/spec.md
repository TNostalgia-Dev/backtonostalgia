# answer-input Specification

## Purpose

Define cómo introduce el jugador sus respuestas durante el minuto de cada pregunta: qué se acepta, cómo se compara el texto, qué ayuda de autocompletado recibe y cómo se protege la lista de respuestas válidas.

## Requirements

### Requirement: Respuestas múltiples por pregunta
Durante el periodo de respuesta, el jugador SHALL poder enviar tantas respuestas como quiera; cada respuesta aceptada se añade a su lista para esa pregunta. La lista MUST NOT mostrarse mientras la pregunta está abierta: el jugador solo ve que cada respuesta ha entrado y cuántas lleva.

#### Scenario: Varias respuestas
- **WHEN** el jugador envía "llaves", "móvil" y "cartera" en la pregunta "Cosas que puedes llevar en el bolsillo"
- **THEN** las tres quedan aceptadas, el contador de respuestas muestra 3 y no se ve ninguna lista de respuestas ni su rareza

#### Scenario: Ver las respuestas al cerrar
- **WHEN** se cierra la pregunta con esas tres respuestas aceptadas
- **THEN** el jugador ve "llaves", "móvil" y "cartera" en el revelado

### Requirement: Solo respuestas de la lista cerrada
El sistema SHALL aceptar únicamente respuestas que coincidan con una entrada de la lista de respuestas válidas de la pregunta, por su forma principal o por uno de sus alias. Una respuesta aceptada por un alias SHALL registrarse y mostrarse con su forma principal y puntuar una sola vez, igual que si se hubiera enviado la forma principal. Una respuesta que no coincide MUST NOT registrarse ni penalizar.

#### Scenario: Respuesta no válida
- **WHEN** el jugador envía "nevera" en "Cosas que puedes llevar en el bolsillo" y no hay ninguna respuesta parecida en la lista
- **THEN** el sistema la rechaza con un aviso visual breve, no la añade a su lista, no resta puntos y mantiene el texto editable

#### Scenario: Alias aceptado a la primera
- **WHEN** la lista contiene "Pasajero" con el alias "Viajeros" y el jugador envía "viajeros"
- **THEN** la respuesta se acepta al primer envío, el sistema muestra "¡Dentro! Pasajero", "Pasajero" aparece en su lista y no se muestra ninguna sugerencia

#### Scenario: Alias y forma principal puntúan una vez
- **WHEN** el jugador envía "viajeros", que se acepta como "Pasajero", y después envía "pasajero"
- **THEN** el sistema indica "Ya la tienes" y "Pasajero" puntúa una sola vez al cerrar la pregunta

### Requirement: Normalización de mayúsculas y tildes
La comparación con la lista SHALL ignorar mayúsculas, minúsculas, tildes y diéresis, y los espacios al inicio, al final y repetidos. No SHALL aplicarse otra normalización (plurales, sinónimos): esas variantes solo se reconocen cuando el contenido las declara como alias.

#### Scenario: Variantes de escritura
- **WHEN** la lista contiene "Móvil" y el jugador escribe "  MOVIL "
- **THEN** la respuesta se acepta como "Móvil"

#### Scenario: Plural no listado
- **WHEN** la lista contiene "Llave" pero no "Llaves", ni como respuesta ni como alias, y el jugador envía "llaves"
- **THEN** la respuesta no coincide exactamente, no se registra, y el campo pasa a contener "Llave" con la sugerencia de autocompletado

#### Scenario: Plural declarado como alias
- **WHEN** la lista contiene "Llave" con el alias "Llaves" y el jugador envía "llaves"
- **THEN** la respuesta se acepta al primer envío como "Llave"

### Requirement: Rechazo de respuestas repetidas
Una respuesta que el jugador ya ha dado en la misma pregunta SHALL rechazarse sin penalización, indicando que ya está en su lista. Enviar un alias de una respuesta que el jugador ya ha dado SHALL tratarse igual.

#### Scenario: Repetir respuesta
- **WHEN** el jugador ya envió "Móvil" y escribe "movil"
- **THEN** el sistema indica "Ya la tienes" y no la añade de nuevo

#### Scenario: Alias de una respuesta ya dada
- **WHEN** la lista contiene "Nevera" con el alias "Frigo", el jugador ya tiene "Nevera" y envía "frigo"
- **THEN** el sistema indica "Ya la tienes", no la añade de nuevo y no muestra ninguna sugerencia

### Requirement: Sugerencia de autocompletado
Al enviar una respuesta que no coincide con ninguna forma principal ni con ningún alias de la lista, si el texto (a partir de 3 caracteres) se parece mucho a una forma de una respuesta que el jugador aún no ha dado, el sistema SHALL sustituir el texto del campo por la forma principal de esa respuesta y mostrarla como sugerencia, sin aviso de error. El jugador SHALL poder enviarla con el botón de enviar o tocándola. El sistema MUST NOT pedir sugerencias mientras el jugador escribe.

#### Scenario: Errata
- **WHEN** el jugador envía "carteta" y la lista contiene "Cartera"
- **THEN** el campo pasa a contener "Cartera", aparece la sugerencia "¿Querías decir Cartera?" y no se muestra "No está en la lista"; al pulsar enviar se acepta "Cartera"

#### Scenario: Tocar la sugerencia
- **WHEN** aparece la sugerencia "Cartera" y el jugador la toca
- **THEN** se envía "Cartera" y queda aceptada

#### Scenario: Mientras escribe
- **WHEN** el jugador escribe "carteta" y no la envía
- **THEN** no se consulta ninguna sugerencia ni aparece ninguna

#### Scenario: Texto muy diferente
- **WHEN** el jugador envía "xyz"
- **THEN** no aparece ninguna sugerencia, se muestra "No está en la lista" y el campo conserva "xyz"

#### Scenario: Sugerencia ya dada
- **WHEN** el texto enviado se parece a una respuesta que el jugador ya tiene en su lista
- **THEN** no se sugiere esa respuesta

#### Scenario: Ya escribe otra respuesta
- **WHEN** el jugador envía "carteta" y, antes de recibir la sugerencia, empieza a escribir "lla"
- **THEN** el campo conserva "lla" y no se muestra la sugerencia

#### Scenario: Respuesta aceptada o repetida
- **WHEN** el jugador envía una respuesta que se acepta o que ya tenía, por su forma principal o por un alias
- **THEN** no se consulta ninguna sugerencia

#### Scenario: Tab con sugerencia visible
- **WHEN** se muestra la sugerencia y el jugador pulsa Tab
- **THEN** el foco pasa al siguiente elemento y no se envía nada

#### Scenario: Errata en un alias
- **WHEN** la lista contiene "Nevera" con el alias "Frigorífico" y el jugador envía "frigorifco"
- **THEN** el campo pasa a contener "Nevera" y aparece "¿Querías decir Nevera?"

### Requirement: Foco tras enviar
Tras enviar una respuesta, el campo de respuesta SHALL tener el foco para que el jugador pueda escribir la siguiente sin volver a tocarlo, tanto si la respuesta se acepta, se repite o no es válida. El sistema MUST NOT impedir que el jugador mueva el foco a otro elemento mientras no envía.

#### Scenario: Enviar con el botón
- **WHEN** el jugador escribe "cartera" y pulsa el botón Enviar
- **THEN** el campo queda vacío y con el foco

#### Scenario: Enviar con Enter
- **WHEN** el jugador escribe "cartera" y pulsa Enter
- **THEN** el campo queda vacío y con el foco

#### Scenario: Tocar la sugerencia
- **WHEN** aparece la sugerencia "Cartera" y el jugador la toca
- **THEN** se envía "Cartera" y el campo queda con el foco

#### Scenario: Respuesta no válida
- **WHEN** el jugador envía "xyz" con el botón Enviar
- **THEN** el campo conserva "xyz" y tiene el foco para corregirlo

#### Scenario: Mover el foco sin enviar
- **WHEN** el campo tiene el foco y el jugador pulsa Tab
- **THEN** el foco pasa al siguiente elemento y no vuelve al campo

### Requirement: Secreto de la lista de respuestas
El cliente MUST NOT recibir la lista completa de respuestas válidas, ni sus alias, ni la rareza de ninguna respuesta antes del cierre de la pregunta. Las sugerencias SHALL devolver como máximo una respuesta por consulta, siempre por su forma principal y nunca con su rareza ni sus alias. Una respuesta aceptada por un alias SHALL devolverse por su forma principal.

#### Scenario: Inspección del tráfico
- **WHEN** un jugador inspecciona las respuestas de red durante una pregunta abierta
- **THEN** solo encuentra el enunciado, sus propias respuestas aceptadas y, como mucho, una sugerencia por consulta, sin rarezas ni alias

#### Scenario: Sugerencia a partir de un alias
- **WHEN** el jugador envía "frgo", una errata del alias "frigo" de la respuesta "Nevera"
- **THEN** la sugerencia que recibe es "Nevera" y ninguna respuesta de red contiene alias de "Nevera"

#### Scenario: Alias aceptado sin revelar otros alias
- **WHEN** el jugador envía el alias "frigo" de la respuesta "Nevera"
- **THEN** la respuesta de red indica que se ha aceptado "Nevera" y ninguna respuesta de red contiene otros alias de "Nevera"

### Requirement: Tamaño mínimo de la lista de respuestas
Cada pregunta de un día desde el 5 de diciembre de 2026 SHALL declarar su tipo: `categoria`, `cerrada` o `propiedad`. Una pregunta `propiedad` SHALL tener al menos 300 respuestas; `categoria` y `cerrada` no tienen mínimo. Los días entre la fecha de ampliación y el 4 de diciembre SHALL tener al menos 50, y los anteriores, al menos 25. Si falta el tipo o no se llega al mínimo, la carga MUST fallar y no se publica nada.

#### Scenario: Pregunta de propiedad con pocas respuestas
- **WHEN** se carga una pregunta `propiedad` del 5 de diciembre de 2026 o posterior con 299 respuestas
- **THEN** la carga del contenido falla e indica que la pregunta necesita al menos 300 respuestas

#### Scenario: Pregunta cerrada pequeña
- **WHEN** se carga una pregunta `cerrada` del 5 de diciembre de 2026 o posterior con 19 respuestas
- **THEN** la pregunta es válida

#### Scenario: Pregunta sin tipo
- **WHEN** se carga una pregunta del 5 de diciembre de 2026 o posterior sin tipo
- **THEN** la carga del contenido falla e indica que falta el tipo

#### Scenario: Día ampliado con pocas respuestas
- **WHEN** se carga una pregunta de un día entre la fecha de ampliación y el 4 de diciembre de 2026 con 49 respuestas
- **THEN** la carga del contenido falla e indica que la pregunta necesita al menos 50 respuestas

#### Scenario: Día anterior a la ampliación
- **WHEN** se carga una pregunta de un día anterior a la fecha de ampliación con 26 respuestas
- **THEN** la pregunta es válida

### Requirement: Una sola forma singular o plural por respuesta
Dentro de una pregunta, una misma respuesta MUST NOT aparecer en singular y en plural como dos respuestas distintas: la segunda forma SHALL declararse como alias de la primera. Dos formas forman pareja cuando, tras normalizarlas, tienen las mismas palabras salvo alguna que en una está en singular y en la otra en plural (añadiendo -s o -es, o cambiando la -z final por -ces). Si dos respuestas distintas tienen formas que forman pareja, la carga del contenido MUST fallar.

#### Scenario: Pareja de una palabra
- **WHEN** una pregunta contiene "Moneda" y "Monedas" como respuestas distintas
- **THEN** la carga del contenido falla, indica las dos entradas y sugiere declarar una como alias de la otra

#### Scenario: Pareja de varias palabras
- **WHEN** una pregunta contiene "Gafa de sol" y "Gafas de sol" como respuestas distintas
- **THEN** la carga del contenido falla e indica las dos entradas

#### Scenario: Plural en -ces
- **WHEN** una pregunta contiene "Lápiz" y "Lápices" como respuestas distintas
- **THEN** la carga del contenido falla e indica las dos entradas

#### Scenario: Palabras distintas parecidas
- **WHEN** una pregunta contiene "Gato" y "Pato"
- **THEN** no forman pareja y la carga no falla por este motivo

#### Scenario: Plural como alias
- **WHEN** una pregunta contiene la respuesta "Gafas de sol" con el alias "Gafa de sol"
- **THEN** la carga no falla por este motivo

#### Scenario: Pareja a través de un alias
- **WHEN** una pregunta contiene la respuesta "Nevera" con el alias "Frigorífico" y otra respuesta "Frigoríficos"
- **THEN** la carga del contenido falla e indica las dos respuestas

### Requirement: Avisos de revisión del contenido
La validación del contenido SHALL avisar, sin fallar, de dos casos dentro de una pregunta: formas casi iguales de respuestas distintas y respuestas en plural terminadas en -ces sin su singular como alias. Dos formas son casi iguales si, tras normalizar, cumplen el umbral de parecido de la sugerencia, con la longitud de la más corta. Cada aviso SHALL indicar el día, la pregunta y las respuestas.

#### Scenario: Respuestas cortas casi iguales
- **WHEN** una pregunta contiene "Pato" y "Plato"
- **THEN** la validación pasa, las dos respuestas siguen siendo válidas y se muestra un aviso con ambas

#### Scenario: Respuestas cortas con otra primera letra
- **WHEN** una pregunta contiene "Gato" y "Pato"
- **THEN** la validación pasa sin aviso para ese par

#### Scenario: Respuestas cortas con distancia 2
- **WHEN** una pregunta contiene "Vaca" y "Oca"
- **THEN** la validación pasa sin aviso para ese par

#### Scenario: Respuestas largas con distancia 2
- **WHEN** una pregunta contiene "Lavadora" y "Lavadero"
- **THEN** la validación pasa y muestra un aviso con las dos respuestas

#### Scenario: Respuestas de 7 caracteres con distancia 2
- **WHEN** una pregunta contiene "Carnero" y "Cordero"
- **THEN** la validación pasa sin aviso para ese par

#### Scenario: Plural en -ces
- **WHEN** una pregunta contiene "Peces" sin el alias "Pez"
- **THEN** la validación pasa y muestra un aviso para revisar si el jugador escribiría antes "pez"

#### Scenario: Plural en -ces con su singular como alias
- **WHEN** una pregunta contiene "Peces" con el alias "Pez"
- **THEN** la validación pasa sin aviso para esa respuesta

#### Scenario: Alias casi igual a otra respuesta
- **WHEN** una pregunta contiene "Motocicleta" con el alias "Moto" y otra respuesta "Mono"
- **THEN** la validación pasa y muestra un aviso con las dos respuestas

#### Scenario: Formas casi iguales de la misma respuesta
- **WHEN** una respuesta tiene la forma principal "Whisky" y el alias "Wiski"
- **THEN** la validación no avisa de ese par

### Requirement: Longitud máxima de las respuestas
El campo de respuesta MUST NOT admitir más de 100 caracteres. Una respuesta del contenido, o uno de sus alias, de más de 100 caracteres MUST hacer fallar la carga del contenido, sin publicar nada.

#### Scenario: Escribir más de 100 caracteres
- **WHEN** el jugador intenta escribir o pegar un texto de más de 100 caracteres en el campo de respuesta
- **THEN** el campo conserva solo los primeros 100 caracteres

#### Scenario: Respuesta del contenido demasiado larga
- **WHEN** un día del contenido tiene una respuesta de 101 caracteres
- **THEN** `pnpm content:check` y `pnpm content:push` fallan indicando el día, la pregunta y la respuesta

#### Scenario: Alias demasiado largo
- **WHEN** un día del contenido tiene un alias de 101 caracteres
- **THEN** `pnpm content:check` y `pnpm content:push` fallan indicando el día, la pregunta y la respuesta

### Requirement: Alias de una respuesta
Cada respuesta de la lista SHALL poder tener alias: otras formas de escribir la misma respuesta (sinónimos, plurales, nombres en otras lenguas, abreviaturas). Un alias SHALL aceptarse al primer envío como su respuesta, sea cual sea su longitud. La respuesta aceptada SHALL mostrarse siempre con su forma principal y SHALL puntuar una sola vez, se llegue a ella por la forma principal o por un alias.

#### Scenario: Enviar un alias
- **WHEN** la lista contiene "Nevera" con el alias "Frigorífico" y el jugador envía "frigorifico"
- **THEN** se acepta "Nevera" al primer envío, su lista muestra "Nevera", no "Frigorífico", y no aparece ninguna sugerencia

#### Scenario: Confirmar la forma principal
- **WHEN** tras enviar la errata "frigorifco" el campo contiene la sugerencia "Nevera" y el jugador pulsa enviar
- **THEN** se acepta "Nevera" y su lista muestra "Nevera", no "Frigorífico"

#### Scenario: Alias corto
- **WHEN** la lista contiene "Televisión" con el alias "TV" y el jugador envía "tv"
- **THEN** se acepta "Televisión", aunque el texto tenga menos de 3 caracteres

#### Scenario: El alias exacto gana a una respuesta parecida
- **WHEN** la lista contiene "Mina" y también "Minino" con el alias "Mino", y el jugador envía "mino"
- **THEN** se acepta "Minino", no se sugiere "Mina"

#### Scenario: Puntúa una sola vez
- **WHEN** la lista contiene "Coche" con los alias "Auto" y "Automóvil", y el jugador ya tiene "Coche"
- **THEN** "auto" y "automovil" se indican como "Ya la tienes" y no añaden otra respuesta ni suman puntos

### Requirement: Formas únicas dentro de una pregunta
Dentro de una pregunta, cada forma (la principal y cada alias de cada respuesta), una vez normalizada, MUST ser única. Si una forma se repite en la misma respuesta o en dos respuestas distintas, la carga del contenido MUST fallar e indicar el día, la pregunta y las respuestas afectadas, sin publicar nada.

#### Scenario: Alias que repite otra respuesta
- **WHEN** una pregunta contiene la respuesta "Nevera" con el alias "Frigorífico" y también la respuesta "Frigorífico"
- **THEN** la carga del contenido falla e indica las dos respuestas

#### Scenario: Alias repetido en dos respuestas
- **WHEN** dos respuestas distintas de una pregunta tienen el alias "Bici"
- **THEN** la carga del contenido falla e indica las dos respuestas

#### Scenario: Alias igual a su forma principal
- **WHEN** la respuesta "Móvil" tiene el alias "movil"
- **THEN** la carga del contenido falla porque el alias repite la forma principal tras normalizar

### Requirement: Umbral de parecido de la sugerencia
Tras normalizar, un texto SHALL considerarse muy parecido a una forma de la lista solo si se cumple una de estas condiciones: (a) su distancia de edición es como mucho 1 si el texto tiene hasta 7 caracteres, o 2 si tiene 8 o más, y empieza por la misma letra que la forma salvo que tenga 7 caracteres o más; (b) tiene al menos 4 caracteres y es el principio de la forma, a la que le faltan de 1 a 3.

#### Scenario: Palabra distinta con otra primera letra
- **WHEN** la lista contiene "Agenda" pero no "Tienda", y el jugador envía "tienda"
- **THEN** no aparece ninguna sugerencia y se muestra "No está en la lista"

#### Scenario: Palabra de 6 letras con dos cambios
- **WHEN** la lista contiene "Teatro" pero no "Tesoro", y el jugador envía "tesoro"
- **THEN** no aparece ninguna sugerencia

#### Scenario: Errata de dos letras en una palabra larga
- **WHEN** la lista contiene "Cortacésped" y el jugador envía "cortacepsd"
- **THEN** el campo pasa a contener "Cortacésped" y aparece "¿Querías decir Cortacésped?"

#### Scenario: Errata en la primera letra de una palabra larga
- **WHEN** la lista contiene "Escalera" y el jugador envía "rscalera"
- **THEN** el campo pasa a contener "Escalera" y aparece "¿Querías decir Escalera?"

#### Scenario: Palabra incompleta
- **WHEN** la lista contiene "Billetera" y el jugador envía "billet"
- **THEN** el campo pasa a contener "Billetera" y aparece "¿Querías decir Billetera?"

### Requirement: Un aviso por pareja de respuestas
Cuando dos respuestas distintas de una pregunta tienen más de una pareja de formas casi iguales (por ejemplo, la forma principal y su plural generado), la validación del contenido SHALL mostrar un solo aviso para esas dos respuestas. El aviso SHALL citar la pareja de formas más parecida e indicar cuántas parejas de formas más hay.

#### Scenario: Pareja con sus plurales
- **WHEN** una pregunta contiene "Pato" con el alias "Patos" y "Plato" con el alias "Platos"
- **THEN** la validación muestra un solo aviso, para "Pato" y "Plato", que indica 1 pareja de formas más

#### Scenario: Pareja con una sola forma parecida
- **WHEN** una pregunta contiene "Pato" y "Plato", sin alias
- **THEN** la validación muestra un aviso para las dos respuestas, sin mención de otras parejas

#### Scenario: Tres respuestas parecidas
- **WHEN** una pregunta contiene "Pato", "Plato" y "Palto"
- **THEN** la validación muestra un aviso por cada pareja de respuestas casi iguales, sin repetir ninguna

### Requirement: Avisos de los días que aún se pueden cambiar
Por defecto, la validación del contenido SHALL mostrar solo los avisos de los días posteriores al día de juego en curso (el que empieza a las 09:00, hora de Madrid), precedidos de un resumen con el número de avisos de cada día. Con una opción explícita SHALL mostrar los avisos de todos los días. Los errores SHALL comprobarse siempre en todos los días.

#### Scenario: Día ya jugado
- **WHEN** a las 10:00 del 9 de diciembre se valida el contenido y el día 8 tiene un aviso
- **THEN** ese aviso no se muestra ni cuenta en el resumen

#### Scenario: Día en curso
- **WHEN** a las 10:00 del 9 de diciembre el día 9 tiene un aviso
- **THEN** ese aviso no se muestra, porque el día ya se está jugando

#### Scenario: Antes de las 09:00
- **WHEN** a las 08:00 del 9 de diciembre el día 9 tiene un aviso
- **THEN** el aviso se muestra, porque el día de juego en curso todavía es el 8

#### Scenario: Todos los días
- **WHEN** se valida con la opción de todos los días
- **THEN** se muestran los avisos de todos los días, también los ya jugados

#### Scenario: Error en un día ya jugado
- **WHEN** un día ya jugado tiene un error de validación
- **THEN** la validación falla e indica el error, con o sin la opción
