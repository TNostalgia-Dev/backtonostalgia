# Spec Delta

## ADDED Requirements

### Requirement: Un aviso por pareja de respuestas
Cuando dos respuestas distintas de una pregunta tienen más de una pareja de formas casi iguales (por ejemplo, la forma principal y su plural generado), la validación del contenido SHALL mostrar un solo aviso para esas dos respuestas. El aviso SHALL citar la pareja de formas más parecida e indicar cuántas parejas de formas más hay.

#### Scenario: Pareja con sus plurales
- **WHEN** una pregunta contiene "Temor" con el alias "Temores" y "Terror" con el alias "Terrores"
- **THEN** la validación muestra un solo aviso, para "Temor" y "Terror", que indica 1 pareja de formas más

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
