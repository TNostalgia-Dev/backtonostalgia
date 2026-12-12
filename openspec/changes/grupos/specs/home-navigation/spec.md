# Spec Delta

## MODIFIED Requirements

### Requirement: Botón para volver al inicio en la cabecera
Fuera de la portada y de `/jugar`, la cabecera SHALL mostrar en su fila superior, alineado a la izquierda y en la misma fila que los controles de audio, un enlace a la portada con el texto visible "Inicio" y el nombre accesible "Volver al inicio". Siempre MUST llevar a la portada, nunca a la pantalla visitada antes.

#### Scenario: Volver desde otra pantalla

- **WHEN** el jugador está en `/cuenta` y pulsa "Inicio"
- **THEN** llega a la portada y ve el encabezado "El reto de hoy"

#### Scenario: Entrada directa

- **WHEN** el jugador abre `/privacidad` directamente en una pestaña nueva y pulsa "Inicio"
- **THEN** llega a la portada del juego, no sale de la web

#### Scenario: Pantallas con el botón

- **WHEN** el jugador abre `/resultados` con el reto completado, `/estadisticas`, `/ranking`, `/grupos`, la pantalla de un grupo, un enlace de invitación, `/cuenta`, `/privacidad` o una ruta que no existe
- **THEN** ve el botón "Inicio" arriba a la izquierda de la cabecera

#### Scenario: Pantalla estrecha

- **WHEN** el jugador abre `/cuenta` en una pantalla de 360 px de ancho
- **THEN** el botón "Inicio" y los controles de audio caben en la misma fila, completos y sin solaparse
