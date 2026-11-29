# Spec Delta

## ADDED Requirements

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

## MODIFIED Requirements

### Requirement: Posición de los controles de audio
En todas las pantallas, los controles de audio SHALL mostrarse en la parte superior de la cabecera, alineados con el borde derecho de la ventana y separados de él solo por el margen lateral de la página, sea cual sea el ancho de la ventana.

#### Scenario: Pantalla ancha
- **WHEN** el jugador abre cualquier pantalla en una ventana de 1600 px de ancho
- **THEN** el interruptor "Sonido" aparece arriba a la derecha, junto al borde derecho de la ventana, y no dentro de una columna centrada

#### Scenario: Pantalla estrecha
- **WHEN** el jugador abre el juego en una pantalla de 360 px de ancho
- **THEN** el interruptor aparece arriba a la derecha, junto al borde, completo y sin desbordar

## REMOVED Requirements

### Requirement: Música de fondo
**Reason**: El juego deja de tener música; el audio se queda solo con los efectos de sonido.
**Migration**: No hace falta que el jugador haga nada. La portada y la pantalla final dejan de sonar, y el ajuste de música que ya tenga guardado se ignora.

### Requirement: Controles de audio
**Reason**: Sin música no hacen falta dos interruptores separados para efectos y música.
**Migration**: Lo sustituye el requisito "Interruptor de sonido", que tiene un solo interruptor, "Sonido", y conserva el ajuste de efectos que el jugador ya tuviera guardado.
