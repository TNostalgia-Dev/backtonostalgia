## ADDED Requirements

### Requirement: Contenido no jugado sin citar en el repositorio público
`pnpm content:check` y `pnpm content:push` SHALL fallar si el contenido de un día, desde el día de juego en curso en adelante, aparece en un fichero de texto del repositorio público que git no ignora, esté commiteado o no, fuera de `openspec/changes/archive/`.

#### Scenario: Enunciado de un día no jugado en un test
- **WHEN** "Cosas que hay en un hotel" es una pregunta del día siguiente y un test del repositorio público contiene "cosas que hay en un hotel"
- **THEN** `pnpm content:check` falla e indica el día, el texto citado y el fichero

#### Scenario: Carga con una cita
- **WHEN** el desarrollador ejecuta `pnpm content:push` y un día no jugado está citado en el repositorio público
- **THEN** el comando falla con la misma indicación y no se carga ningún día

#### Scenario: Día ya jugado
- **WHEN** un test cita el enunciado y las respuestas de un día anterior al día de juego en curso
- **THEN** la validación no falla por esa cita

#### Scenario: Fichero nuevo sin commitear
- **WHEN** un cambio de OpenSpec recién creado y aún sin commitear cita una pregunta de un día no jugado
- **THEN** la validación falla por esa cita

#### Scenario: Cambio archivado
- **WHEN** un fichero de `openspec/changes/archive/` cita una pregunta de un día no jugado
- **THEN** la validación no falla por esa cita

### Requirement: Qué cuenta como cita de contenido no jugado
Cuenta como cita el enunciado de una pregunta, si tiene dos o más palabras, o una respuesta "Retro", "Vintage" o la Reliquia en un fichero que contiene también el enunciado de su pregunta. La comparación SHALL ignorar mayúsculas y tildes y contar solo palabras completas.

#### Scenario: Respuesta rara junto a su pregunta
- **WHEN** "Marsupiales" es una pregunta de un día no jugado con la respuesta "Numbat" como "Vintage", y un spec contiene "Marsupiales" y "Numbat"
- **THEN** la validación falla por "Numbat" en ese spec

#### Scenario: Enunciado de una sola palabra sin respuestas raras
- **WHEN** "Marsupiales" es una pregunta de un día no jugado y aparece en un fichero que no contiene ninguna de sus respuestas "Retro", "Vintage" ni la Reliquia
- **THEN** la validación no falla por ese fichero

#### Scenario: Palabra dentro de otra
- **WHEN** "Cesta" es una respuesta "Vintage" de un día no jugado y el fichero que cita su pregunta solo contiene "cestas"
- **THEN** no cuenta como cita de "Cesta"
