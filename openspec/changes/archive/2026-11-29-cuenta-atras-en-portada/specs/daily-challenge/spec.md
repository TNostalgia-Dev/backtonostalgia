# Spec Delta

## ADDED Requirements

### Requirement: Cuenta atrás en la portada tras completar el reto
Con el reto de hoy completado, la portada SHALL mostrar, debajo de las reglas y del botón "Ver tus resultados", una tarjeta con el texto "El próximo reto empieza en" y el tiempo que falta hasta el siguiente reto, actualizado cada segundo según la hora del servidor. Al llegar a 0, la portada SHALL volver a consultar el estado del día y mostrar la acción que corresponda.

#### Scenario: Ver la cuenta atrás tras completar el reto
- **WHEN** un jugador que ya completó el reto de hoy abre la portada
- **THEN** ve el botón "Ver tus resultados" y, debajo, "El próximo reto empieza en" con el tiempo restante hasta el siguiente reto en el mismo formato que en Resultados

#### Scenario: Sin cuenta atrás en otros estados
- **WHEN** un jugador abre la portada con el reto de hoy sin empezar, a medias o en un día sin reto
- **THEN** no ve la tarjeta de la cuenta atrás

#### Scenario: Llega la hora del siguiente reto
- **WHEN** un jugador tiene la portada abierta con el reto completado y la cuenta atrás llega a 0
- **THEN** la portada vuelve a consultar el estado del día y, si ya hay reto nuevo, ve el botón "Jugar" en lugar de "Ver tus resultados" y deja de ver la cuenta atrás

#### Scenario: El servidor aún no ha abierto el reto nuevo
- **WHEN** la cuenta atrás llega a 0 y el servidor responde que el reto de hoy sigue completado
- **THEN** la portada sigue mostrando "Ver tus resultados" con la cuenta atrás que indique el servidor, y no repite la consulta de forma continua
