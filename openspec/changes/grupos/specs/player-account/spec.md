# Spec Delta

## MODIFIED Requirements

### Requirement: Identidad anónima automática
Cuando el jugador pulsa "Jugar" por primera vez, o "Continuar" en una invitación a un grupo, el sistema SHALL crear una identidad anónima sin pedirle ningún dato, y SHALL recordarla en ese navegador. Abrir el juego o cualquier otra pantalla, incluido un enlace de invitación a un grupo, MUST NOT crear una identidad.

#### Scenario: Primera visita
- **WHEN** una persona abre el juego por primera vez y pulsa "Jugar"
- **THEN** empieza a jugar sin registrarse ni introducir datos

#### Scenario: Visita sin jugar
- **WHEN** una persona sin identidad guardada abre la portada, `/estadisticas`, `/ranking`, `/grupos`, un enlace de invitación a un grupo, `/cuenta` o `/privacidad` y no pulsa "Jugar" ni "Continuar"
- **THEN** no se crea ninguna identidad en el servidor ni se guarda ninguna sesión en el navegador

#### Scenario: Invitación a un grupo sin haber jugado
- **WHEN** una persona sin identidad guardada abre un enlace de invitación y pulsa "Continuar"
- **THEN** se crea su identidad anónima sin pedirle ningún dato y puede elegir su nombre en el grupo

#### Scenario: Visita posterior en el mismo navegador
- **WHEN** el jugador vuelve otro día desde el mismo navegador
- **THEN** conserva su racha, estadísticas y partidas anteriores

### Requirement: Borrado de datos
El jugador SHALL poder borrar su cuenta y todos sus datos personales y de juego desde "Tu cuenta", con una confirmación previa. Sin identidad en el navegador, "Tu cuenta" MUST NOT ofrecer el borrado.

#### Scenario: Borrar cuenta
- **WHEN** el jugador confirma "Borrar mis datos"
- **THEN** su identidad, su código de cuenta, su nombre en el ranking, sus nombres en los grupos, su pertenencia a grupos, sus partidas y sus estadísticas se eliminan, deja de aparecer en el ranking global y en el de sus grupos, sus nombres quedan libres y el juego vuelve al estado de primera visita, sin identidad creada

#### Scenario: Borrar la cuenta del administrador de un grupo
- **WHEN** el administrador de un grupo con más miembros borra su cuenta
- **THEN** el grupo sigue existiendo y su administración pasa al miembro que lleva más tiempo en él

#### Scenario: Sin identidad
- **WHEN** una persona sin identidad guardada abre "Tu cuenta"
- **THEN** no ve el botón "Borrar mis datos"

#### Scenario: Código de una cuenta borrada
- **WHEN** se escribe en otro dispositivo el código de una cuenta ya borrada
- **THEN** ve el mensaje "Ese código no es válido."
