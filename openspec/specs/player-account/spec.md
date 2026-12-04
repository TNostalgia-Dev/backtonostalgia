# player-account Specification

## Purpose

Define cómo se identifica al jugador sin obligarle a registrarse, cómo puede conservar su progreso entre dispositivos y cómo puede eliminar sus datos.

## Requirements

### Requirement: Identidad anónima automática
Cuando el jugador pulsa "Jugar" por primera vez, o pide vincular un email sin tener identidad, el sistema SHALL crear una identidad anónima sin pedirle ningún dato, y SHALL recordarla en ese navegador. Abrir el juego o cualquier otra pantalla MUST NOT crear una identidad.

#### Scenario: Primera visita
- **WHEN** una persona abre el juego por primera vez y pulsa "Jugar"
- **THEN** empieza a jugar sin registrarse ni introducir datos

#### Scenario: Visita sin jugar
- **WHEN** una persona sin identidad guardada abre la portada, `/estadisticas`, `/cuenta` o `/privacidad` y no pulsa "Jugar"
- **THEN** no se crea ninguna identidad en el servidor ni se guarda ninguna sesión en el navegador

#### Scenario: Visita posterior en el mismo navegador
- **WHEN** el jugador vuelve otro día desde el mismo navegador
- **THEN** conserva su racha, estadísticas y partidas anteriores

### Requirement: Vinculación opcional por email
El jugador SHALL poder vincular un email a su identidad mediante un enlace mágico sin contraseña, conservando todo su progreso. Si el servicio de email no puede enviar a esa dirección, SHALL ver un mensaje que lo explique, sin que cambie su identidad.

#### Scenario: Vincular email
- **WHEN** el jugador introduce su email en "Tu cuenta" y abre el enlace recibido
- **THEN** su identidad queda vinculada al email y su progreso se mantiene

#### Scenario: Vincular email sin haber jugado
- **WHEN** una persona sin identidad guardada introduce su email en "Vincular email"
- **THEN** se crea su identidad anónima y se le envía el enlace para vincularla

#### Scenario: Envío de emails no disponible
- **WHEN** el jugador pide vincular su email o entrar con él y el servicio de email rechaza la dirección por no estar autorizada
- **THEN** ve el mensaje "Vincular el email aún no está disponible. Puedes seguir jugando sin cuenta." y su identidad no cambia

### Requirement: Acceso desde otro dispositivo
Un jugador con email vinculado SHALL poder acceder a su progreso desde otro dispositivo solicitando un enlace mágico.

#### Scenario: Nuevo dispositivo
- **WHEN** el jugador solicita el enlace en un móvil nuevo y lo abre
- **THEN** ve su racha, estadísticas y el estado del reto de hoy

#### Scenario: Progreso anónimo en el nuevo dispositivo
- **WHEN** el nuevo dispositivo ya tenía una identidad anónima con progreso y el jugador inicia sesión con su email
- **THEN** se usa el progreso de la cuenta vinculada y se avisa al jugador de que el progreso anónimo de ese dispositivo no se conservará

### Requirement: Borrado de datos
El jugador SHALL poder borrar su cuenta y todos sus datos personales y de juego desde "Tu cuenta", con una confirmación previa. Sin identidad en el navegador, "Tu cuenta" MUST NOT ofrecer el borrado.

#### Scenario: Borrar cuenta
- **WHEN** el jugador confirma "Borrar mis datos"
- **THEN** su identidad, email, partidas y estadísticas se eliminan y el juego vuelve al estado de primera visita, sin identidad creada

#### Scenario: Sin identidad
- **WHEN** una persona sin identidad guardada abre "Tu cuenta"
- **THEN** no ve el botón "Borrar mis datos"

### Requirement: Enlaces de email ligados al navegador que los pide
Un enlace mágico SHALL iniciar sesión solo en el navegador desde el que se pidió. Abierto en otro navegador, MUST NOT iniciar ninguna sesión allí.

#### Scenario: Abrir el enlace en el mismo navegador
- **WHEN** un jugador con email vinculado pide "Entrar con tu email" y abre el enlace en el mismo navegador
- **THEN** entra en su cuenta y "Tu cuenta" muestra su email vinculado

#### Scenario: Abrir el enlace en otro navegador
- **WHEN** el enlace se abre en un navegador distinto del que lo pidió
- **THEN** ese navegador no queda con la sesión de la cuenta
