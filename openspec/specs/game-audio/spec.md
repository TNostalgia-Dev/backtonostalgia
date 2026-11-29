# game-audio Specification

## Purpose

Define los efectos de sonido y la música retro del juego, generados en el navegador, y el control que tiene el jugador sobre ellos.

## Requirements

### Requirement: Efectos de sonido del juego
El sistema SHALL reproducir efectos sintetizados en el navegador, sin archivos de audio, para: respuesta aceptada, respuesta rechazada, últimos 10 segundos de la pregunta, cierre de pregunta, revelado de cada nivel de rareza (con un sonido distinto para la Reliquia) y viaje en el tiempo.

#### Scenario: Respuesta aceptada
- **WHEN** el sonido está activado y el jugador envía una respuesta válida
- **THEN** suena el efecto de respuesta aceptada

### Requirement: Música de fondo
El sistema SHALL reproducir una música retro sintetizada en la pantalla de inicio y en la pantalla final, que no suene durante el periodo de respuesta.

#### Scenario: Empieza una pregunta
- **WHEN** el jugador pasa de la pantalla de inicio a una pregunta
- **THEN** la música se detiene

### Requirement: Controles de audio
El jugador SHALL poder activar o desactivar por separado los efectos y la música, y su elección SHALL recordarse en ese navegador.

#### Scenario: Silenciar música
- **WHEN** el jugador desactiva la música y vuelve otro día
- **THEN** la música sigue desactivada y los efectos mantienen su ajuste

### Requirement: Posición de los controles de audio
En todas las pantallas, los controles de audio SHALL mostrarse en la parte superior de la cabecera, alineados con el borde derecho de la ventana y separados de él solo por el margen lateral de la página, sea cual sea el ancho de la ventana.

#### Scenario: Pantalla ancha
- **WHEN** el jugador abre cualquier pantalla en una ventana de 1600 px de ancho
- **THEN** los controles de efectos y música aparecen arriba a la derecha, junto al borde derecho de la ventana, y no dentro de una columna centrada

#### Scenario: Pantalla estrecha
- **WHEN** el jugador abre el juego en una pantalla de 360 px de ancho
- **THEN** los controles aparecen arriba a la derecha, junto al borde, completos y sin desbordar

### Requirement: Sin audio antes de interactuar
El sistema MUST NOT reproducir ningún sonido hasta la primera interacción del jugador con la página.

#### Scenario: Abrir la página
- **WHEN** el jugador abre la página y no ha tocado nada
- **THEN** no suena nada
