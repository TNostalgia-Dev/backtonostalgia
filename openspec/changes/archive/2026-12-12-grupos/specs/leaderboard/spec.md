# Spec Delta

## ADDED Requirements

### Requirement: Ranking de un grupo
La pantalla de cada grupo SHALL mostrar su ranking con las mismas pestañas, periodos, puntuación, empates, filas visibles y estados de carga y error que el ranking global. Solo SHALL incluir a los miembros del grupo, con su nombre en el grupo, y con todo su historial de partidas terminadas, también las anteriores a entrar en el grupo. No hace falta tener nombre en el ranking global.

#### Scenario: Ranking de la semana del grupo
- **WHEN** en "Curro" el miembro "Jefazo" ha sumado 120 puntos esta semana y "Lucía" 95
- **THEN** en la pestaña "Semana" de "Curro" aparece "Jefazo" en la posición 1 y "Lucía" en la 2

#### Scenario: Miembro sin nombre global
- **WHEN** un miembro de "Curro" sin nombre en el ranking global termina el reto de hoy
- **THEN** aparece en "Hoy" de "Curro" con su nombre en el grupo, y no aparece en el ranking global

#### Scenario: Historial anterior al grupo
- **WHEN** un jugador con 30 retos terminados entra hoy en "Curro"
- **THEN** en "Histórico" de "Curro" aparece con la suma de esos 30 retos

#### Scenario: Antiguo miembro
- **WHEN** un jugador sale de "Curro" o es expulsado
- **THEN** deja de aparecer en todos los periodos del ranking de "Curro"
