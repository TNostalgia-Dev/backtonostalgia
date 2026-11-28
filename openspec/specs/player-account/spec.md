# player-account Specification

## Purpose

Define cómo se identifica al jugador sin obligarle a registrarse, cómo puede conservar su progreso entre dispositivos y cómo puede eliminar sus datos.

## Requirements

### Requirement: Identidad anónima automática
Al abrir el juego por primera vez, el sistema SHALL crear una identidad anónima para el jugador sin pedirle ningún dato, y SHALL recordarla en ese navegador.

#### Scenario: Primera visita
- **WHEN** una persona abre el juego por primera vez
- **THEN** puede empezar a jugar sin registrarse ni introducir datos

#### Scenario: Visita posterior en el mismo navegador
- **WHEN** el jugador vuelve otro día desde el mismo navegador
- **THEN** conserva su racha, estadísticas y partidas anteriores

### Requirement: Vinculación opcional por email
El jugador SHALL poder vincular un email a su identidad mediante un enlace mágico sin contraseña, conservando todo su progreso.

#### Scenario: Vincular email
- **WHEN** el jugador introduce su email en "Tu cuenta" y abre el enlace recibido
- **THEN** su identidad queda vinculada al email y su progreso se mantiene

### Requirement: Acceso desde otro dispositivo
Un jugador con email vinculado SHALL poder acceder a su progreso desde otro dispositivo solicitando un enlace mágico.

#### Scenario: Nuevo dispositivo
- **WHEN** el jugador solicita el enlace en un móvil nuevo y lo abre
- **THEN** ve su racha, estadísticas y el estado del reto de hoy

#### Scenario: Progreso anónimo en el nuevo dispositivo
- **WHEN** el nuevo dispositivo ya tenía una identidad anónima con progreso y el jugador inicia sesión con su email
- **THEN** se usa el progreso de la cuenta vinculada y se avisa al jugador de que el progreso anónimo de ese dispositivo no se conservará

### Requirement: Borrado de datos
El jugador SHALL poder borrar su cuenta y todos sus datos personales y de juego desde "Tu cuenta", con una confirmación previa.

#### Scenario: Borrar cuenta
- **WHEN** el jugador confirma "Borrar mis datos"
- **THEN** su identidad, email, partidas y estadísticas se eliminan y el juego vuelve al estado de primera visita
