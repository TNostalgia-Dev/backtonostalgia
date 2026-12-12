# Spec Delta

## ADDED Requirements

### Requirement: Nombre en el ranking
Un jugador con identidad SHALL poder elegir desde "Tu cuenta", en la sección "Tu nombre en el ranking", un nombre para el ranking global. El nombre es opcional: sin él se juega igual, sin aparecer en el ranking global. Sin identidad, "Tu cuenta" MUST NOT ofrecer elegir nombre. Sin código de cuenta, la sección SHALL avisar de que perder el navegador supone perder también el nombre.

#### Scenario: Elegir nombre
- **WHEN** un jugador sin nombre escribe "Lucía" y pulsa "Guardar nombre"
- **THEN** ve "Tu nombre en el ranking es Lucía." y aparece así en el ranking global

#### Scenario: Sin identidad
- **WHEN** una persona sin identidad guardada abre "Tu cuenta"
- **THEN** no ve la sección "Tu nombre en el ranking"

#### Scenario: Aviso sin código
- **WHEN** un jugador sin código de cuenta abre "Tu nombre en el ranking"
- **THEN** ve el aviso de que, si pierde este navegador sin haber creado un código de cuenta, pierde también su nombre

### Requirement: Formato del nombre
El nombre SHALL tener entre 3 y 20 caracteres, tras quitar los espacios del principio y del final y reducir a uno los espacios seguidos. Solo SHALL admitir letras (incluidas ñ, tildes y diéresis), números, espacios, `_`, `.` y `-`, y SHALL contener al menos una letra o un número. Un nombre no válido MUST NOT guardarse.

#### Scenario: Demasiado corto
- **WHEN** el jugador intenta guardar "Al"
- **THEN** ve "El nombre debe tener entre 3 y 20 caracteres." y su nombre no cambia

#### Scenario: Caracteres no admitidos
- **WHEN** el jugador intenta guardar "Lucía<3"
- **THEN** ve "Usa solo letras, números, espacios, guion, punto o guion bajo." y su nombre no cambia

#### Scenario: Espacios sobrantes
- **WHEN** el jugador guarda "  Lucía   Pérez "
- **THEN** su nombre queda como "Lucía Pérez"

### Requirement: Nombre único
Dos jugadores MUST NOT tener el mismo nombre en el ranking global. La comparación SHALL ignorar mayúsculas, tildes y diéresis, igual que las respuestas del juego, y SHALL distinguir la ñ de la n.

#### Scenario: Nombre ocupado
- **WHEN** otro jugador ya se llama "Dávid" y el jugador intenta guardar "david"
- **THEN** ve "Ese nombre ya está cogido. Elige otro." y su nombre no cambia

#### Scenario: Ñ distinta de n
- **WHEN** otro jugador se llama "Pena" y el jugador guarda "Peña"
- **THEN** el nombre se guarda

### Requirement: Nombres reservados
El sistema SHALL rechazar los nombres de una lista de reservados que suplantan al juego o a su equipo, como "admin", "administrador", "moderador", "soporte" o "Back to Nostalgia", sin distinguir mayúsculas, tildes, espacios, `_`, `.` ni `-`.

#### Scenario: Nombre reservado
- **WHEN** el jugador intenta guardar "Back.To.Nostalgia"
- **THEN** ve "Ese nombre no está disponible. Elige otro." y su nombre no cambia

### Requirement: Cambiar y quitar el nombre
Un jugador con nombre SHALL poder cambiarlo por otro válido y libre, o quitárselo con "Quitar mi nombre" y una confirmación previa. Al cambiarlo o quitarlo, el nombre anterior SHALL quedar libre para otros jugadores al momento. El nombre MUST NOT cambiarse ni quitarse más de una vez por minuto.

#### Scenario: Cambio no válido
- **WHEN** el jugador "Lucía" guarda el nombre "Lu"
- **THEN** ve "El nombre debe tener entre 3 y 20 caracteres." y sigue siendo "Lucía"

#### Scenario: Cambio válido
- **WHEN** el jugador "Lucía" guarda el nombre "LuciaGamer"
- **THEN** aparece en el ranking como "LuciaGamer" con los mismos puntos, y otro jugador puede ponerse "Lucía"

#### Scenario: Quitar el nombre
- **WHEN** el jugador confirma "Quitar mi nombre"
- **THEN** deja de aparecer en el ranking global, conserva su racha y sus estadísticas, y "Tu cuenta" vuelve a ofrecer elegir nombre

#### Scenario: Demasiados cambios seguidos
- **WHEN** el jugador cambia su nombre y vuelve a cambiarlo antes de que pase un minuto
- **THEN** ve "Has hecho demasiados intentos. Espera un poco y vuelve a probar." y conserva el nombre del primer cambio

## MODIFIED Requirements

### Requirement: Borrado de datos
El jugador SHALL poder borrar su cuenta y todos sus datos personales y de juego desde "Tu cuenta", con una confirmación previa. Sin identidad en el navegador, "Tu cuenta" MUST NOT ofrecer el borrado.

#### Scenario: Borrar cuenta
- **WHEN** el jugador confirma "Borrar mis datos"
- **THEN** su identidad, su código de cuenta, su nombre en el ranking, sus partidas y sus estadísticas se eliminan, deja de aparecer en el ranking, su nombre queda libre y el juego vuelve al estado de primera visita, sin identidad creada

#### Scenario: Sin identidad
- **WHEN** una persona sin identidad guardada abre "Tu cuenta"
- **THEN** no ve el botón "Borrar mis datos"

#### Scenario: Código de una cuenta borrada
- **WHEN** se escribe en otro dispositivo el código de una cuenta ya borrada
- **THEN** ve el mensaje "Ese código no es válido."
