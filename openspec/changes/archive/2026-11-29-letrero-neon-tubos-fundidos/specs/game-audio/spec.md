# Spec Delta

## MODIFIED Requirements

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
