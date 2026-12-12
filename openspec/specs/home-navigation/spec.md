# home-navigation Specification

## Purpose

Define cómo vuelve el jugador a la portada desde las demás pantallas: el botón de la cabecera, en qué rutas aparece y la salida cuando el reto falla.

## Requirements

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

### Requirement: Sin botón en la portada ni durante el reto
La cabecera MUST NOT mostrar el botón para volver al inicio en la portada ni en ninguna fase de `/jugar`, incluidas las preguntas, el revelado y el viaje en el tiempo, para no sacar al jugador del reto por accidente.

#### Scenario: Portada

- **WHEN** el jugador abre la portada
- **THEN** la cabecera no muestra el botón "Inicio"

#### Scenario: Durante una pregunta

- **WHEN** el jugador está respondiendo una pregunta del reto
- **THEN** la cabecera no muestra el botón "Inicio"

### Requirement: Salida al inicio cuando el reto falla
Cuando `/jugar` muestra un error (al preparar la identidad del jugador o al cargar la partida), la pantalla SHALL ofrecer, junto a "Reintentar", un botón "Volver al inicio" que lleva a la portada.

#### Scenario: Error al cargar la partida

- **WHEN** la carga de la partida en `/jugar` falla
- **THEN** el jugador ve el mensaje de error, el botón "Reintentar" y el botón "Volver al inicio", y al pulsar este último llega a la portada

#### Scenario: Error de identidad

- **WHEN** falla la preparación de la identidad del jugador en `/jugar`
- **THEN** el jugador ve el mensaje de error, el botón "Reintentar" y el botón "Volver al inicio"
