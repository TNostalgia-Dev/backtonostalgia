# Spec Delta

## MODIFIED Requirements

### Requirement: Efectos de sonido del juego
El sistema SHALL reproducir efectos sintetizados en el navegador, sin archivos de audio, para: respuesta aceptada, respuesta rechazada, últimos 10 segundos de la pregunta, cierre de pregunta, revelado de cada nivel de rareza (con un sonido distinto para la Reliquia), viaje en el tiempo, vuelo del coche al pulsarlo, cada intento fallido de encender la letra fundida del letrero (más largo el segundo que el primero) y su encendido final. Los parpadeos aleatorios del letrero MUST NOT sonar.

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

## ADDED Requirements

### Requirement: Sonido del viaje en el tiempo
Cuando el coche hace el salto, el sistema SHALL reproducir un sonido que siga sus fases y dure lo mismo que él: el motor sube de vueltas en el arranque, rugen los propulsores en el despegue, zumba y chisporrotea en la carga, silba el túnel mientras dura el viaje, suena un estallido a la vez que el destello y todo baja hasta apagarse durante la frenada.

#### Scenario: Salto completo
- **WHEN** el sonido está activado y el jugador pulsa "Viajar" tras una pregunta con respuestas
- **THEN** el sonido empieza con el arranque del coche, el estallido suena con el destello y el sonido se apaga al terminar la frenada

#### Scenario: Viaje más largo
- **WHEN** un salto retrocede más años que otro
- **THEN** el tramo del túnel suena más tiempo y el estallido sigue sonando con el destello

#### Scenario: Salir de /jugar durante el salto
- **WHEN** el jugador sale de /jugar mientras el coche sigue con el salto en el escenario
- **THEN** el sonido sigue hasta que el salto termina

#### Scenario: Sin respuestas
- **WHEN** el jugador pulsa "Viajar" tras una pregunta sin respuestas
- **THEN** no hay salto y no suena nada

#### Scenario: Movimiento reducido
- **WHEN** el jugador tiene activado el movimiento reducido, el sonido está activado y pulsa "Viajar" tras una pregunta con respuestas
- **THEN** solo suena el estallido

#### Scenario: Sonido desactivado durante el salto
- **WHEN** el jugador desactiva "Sonido" en pleno salto
- **THEN** el sonido del salto se calla en ese momento

### Requirement: Sonido del vuelo del coche
Cuando el coche vuela al pulsarlo, el sistema SHALL reproducir un sonido que siga el vuelo: propulsores al subir, una ráfaga de viento en la vuelta, chorros que frenan al bajar y un golpe al aterrizar. Si el salto corta el vuelo, el sonido del vuelo MUST apagarse en ese momento.

#### Scenario: Vuelo completo
- **WHEN** el sonido está activado y el jugador pulsa el coche en crucero
- **THEN** suenan los propulsores mientras sube, el viento en la vuelta, los chorros al bajar y un golpe al tocar el suelo

#### Scenario: El salto corta el vuelo
- **WHEN** el coche está volando y el jugador pulsa "Viajar" tras una pregunta con respuestas
- **THEN** el sonido del vuelo se apaga y empieza el del viaje

#### Scenario: Pulsar sin que vuele
- **WHEN** el jugador pulsa el coche durante un salto, en pleno vuelo o con movimiento reducido
- **THEN** no suena nada

### Requirement: Sonido de la cuenta de lectura
Durante la cuenta de lectura de cada pregunta, el sistema SHALL tocar un pitido grave en el 3, el 2 y el 1, y uno más agudo y largo al aparecer "¡YA!". Al volver a una pregunta ya empezada, sin cuenta en pantalla, MUST NOT sonar.

#### Scenario: Cuenta completa
- **WHEN** el sonido está activado y empieza una pregunta nueva
- **THEN** suena un pitido grave en el 3, otro en el 2 y otro en el 1, y uno agudo y largo con "¡YA!"

#### Scenario: Volver a una pregunta empezada
- **WHEN** el jugador recarga la página con una pregunta ya abierta, después de su cuenta
- **THEN** no suena ni la cuenta ni "¡YA!"

### Requirement: Racha de aciertos
Cada respuesta aceptada de una misma pregunta SHALL sonar un semitono más aguda que la anterior, empezando en el tono base con la primera y sin pasar de una octava por encima.

#### Scenario: Aciertos seguidos
- **WHEN** el sonido está activado y el jugador acierta tres respuestas en la misma pregunta
- **THEN** cada acierto suena un semitono más agudo que el anterior

#### Scenario: Pregunta nueva
- **WHEN** el jugador acierta la primera respuesta de la pregunta siguiente
- **THEN** suena en el tono base

#### Scenario: Muchos aciertos
- **WHEN** el jugador acierta más de trece respuestas en la misma pregunta
- **THEN** a partir del decimotercero suenan todos una octava por encima del primero

### Requirement: Destellos del revelado
En el revelado, cada estrella que se enciende, salvo la mejor, SHALL sonar con un destello corto, cada uno más agudo que el anterior; la mejor suena con el sonido de su rareza. Si el jugador completa el revelado de golpe (Enter o Espacio) o vuelve a él tras recargar, MUST NOT sonar ningún destello.

#### Scenario: Revelado con varias estrellas
- **WHEN** el sonido está activado y se revela una pregunta con tres respuestas
- **THEN** suenan dos destellos, el segundo más agudo, y después el sonido de la mejor rareza

#### Scenario: Completar el revelado de golpe
- **WHEN** el jugador pulsa Enter durante el revelado
- **THEN** las estrellas que faltaban se encienden sin destellos
