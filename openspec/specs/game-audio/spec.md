# game-audio Specification

## Purpose

Define los efectos de sonido retro del juego, generados en el navegador, y el interruptor "Sonido" con el que el jugador los activa o los silencia.

## Requirements

### Requirement: Efectos de sonido del juego
El sistema SHALL reproducir efectos sintetizados en el navegador, sin archivos de audio, para: respuesta aceptada, respuesta rechazada, últimos 10 segundos de la pregunta, cierre de pregunta, revelado de cada nivel de rareza (con un sonido distinto para la Reliquia), viaje en el tiempo, cada intento fallido de encender la letra fundida del letrero (más largo el segundo que el primero) y su encendido final. Los parpadeos aleatorios del letrero MUST NOT sonar.

#### Scenario: Respuesta aceptada
- **WHEN** el sonido está activado y el jugador envía una respuesta válida
- **THEN** suena el efecto de respuesta aceptada

#### Scenario: Intentos con la letra fundida
- **WHEN** el sonido está activado y el jugador hace clic tres veces en la letra fundida del letrero
- **THEN** suena un zumbido eléctrico corto en el primer clic, uno más largo en el segundo y el sonido de encendido en el tercero

#### Scenario: Sonido desactivado
- **WHEN** el sonido está desactivado y el jugador hace clic en la letra fundida
- **THEN** la letra intenta encenderse sin que suene nada

#### Scenario: Parpadeo aleatorio
- **WHEN** el sonido está activado y una letra del letrero parpadea sola
- **THEN** no suena nada

### Requirement: Posición de los controles de audio
En todas las pantallas, los controles de audio SHALL mostrarse en la parte superior de la cabecera, alineados con el borde derecho de la ventana y separados de él solo por el margen lateral de la página, sea cual sea el ancho de la ventana.

#### Scenario: Pantalla ancha
- **WHEN** el jugador abre cualquier pantalla en una ventana de 1600 px de ancho
- **THEN** el interruptor "Sonido" aparece arriba a la derecha, junto al borde derecho de la ventana, y no dentro de una columna centrada

#### Scenario: Pantalla estrecha
- **WHEN** el jugador abre el juego en una pantalla de 360 px de ancho
- **THEN** el interruptor aparece arriba a la derecha, junto al borde, completo y sin desbordar

### Requirement: Sin audio antes de interactuar
El sistema MUST NOT reproducir ningún sonido hasta la primera interacción del jugador con la página.

#### Scenario: Abrir la página
- **WHEN** el jugador abre la página y no ha tocado nada
- **THEN** no suena nada

### Requirement: Interruptor de sonido
El jugador SHALL poder activar o silenciar todos los sonidos del juego con un único interruptor, "Sonido", y su elección SHALL recordarse en ese navegador.

#### Scenario: Silenciar el sonido
- **WHEN** el jugador desactiva el interruptor "Sonido" y vuelve otro día
- **THEN** el interruptor sigue desactivado y no suena ningún efecto

#### Scenario: Un solo interruptor
- **WHEN** el jugador abre cualquier pantalla
- **THEN** los controles de audio muestran un único botón con el nombre accesible "Sonido", que indica si está activado, y no hay ningún control de música

#### Scenario: Ajuste guardado antes de quitar la música
- **WHEN** el navegador del jugador guarda los efectos activados y la música silenciada
- **THEN** el interruptor "Sonido" aparece activado y los efectos suenan
