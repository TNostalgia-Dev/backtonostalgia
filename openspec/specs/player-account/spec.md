# player-account Specification

## Purpose

Define cómo se identifica al jugador sin obligarle a registrarse, cómo puede conservar su progreso entre dispositivos y cómo puede eliminar sus datos.

## Requirements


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

### Requirement: Acceso desde otro dispositivo
Un jugador con código de cuenta SHALL poder entrar en su cuenta desde otro dispositivo escribiendo el código en "Tu cuenta", sin otros datos. Varios dispositivos SHALL poder usar la misma cuenta a la vez. Un código incorrecto MUST NOT iniciar sesión ni cambiar la identidad del dispositivo.

#### Scenario: Nuevo dispositivo
- **WHEN** el jugador escribe su código en "¿Ya tienes código?" en un móvil nuevo
- **THEN** ve su racha, estadísticas y el estado del reto de hoy

#### Scenario: Jugar desde dos dispositivos
- **WHEN** el jugador ha entrado con su código en un segundo dispositivo y completa el reto de hoy en él
- **THEN** el primer dispositivo, al recargar, muestra el reto de hoy completado con el mismo resultado

#### Scenario: Código escrito con otro formato
- **WHEN** el jugador escribe el código en minúsculas, sin guiones o con espacios
- **THEN** entra igual que si lo hubiera escrito como se le mostró

#### Scenario: Código incorrecto
- **WHEN** el jugador escribe un código que no existe o que ya se sustituyó por otro
- **THEN** ve el mensaje "Ese código no es válido." y el dispositivo sigue con la identidad que tenía

#### Scenario: Progreso anónimo en el nuevo dispositivo
- **WHEN** el nuevo dispositivo ya tenía una identidad anónima con progreso y el jugador entra con su código
- **THEN** se usa el progreso de la cuenta del código y se avisa al jugador de que el progreso anónimo de ese dispositivo no se conservará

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

### Requirement: Código de cuenta
Un jugador con identidad SHALL poder crear desde "Tu cuenta" un código de cuenta generado por el sistema, de 16 caracteres en cuatro grupos (`XXXX-XXXX-XXXX-XXXX`) y sin caracteres que se confundan (O/0, I/1/L). Crear el código MUST conservar su identidad y todo su progreso. Sin identidad, "Tu cuenta" MUST NOT ofrecer crear un código.

#### Scenario: Crear el código
- **WHEN** un jugador que ha jugado pulsa "Crear código de cuenta"
- **THEN** ve su código en formato `XXXX-XXXX-XXXX-XXXX`, un botón para copiarlo y el aviso de que no se podrá volver a mostrar ni recuperar

#### Scenario: Progreso conservado
- **WHEN** el jugador crea su código
- **THEN** sigue en la misma sesión, con la misma racha, estadísticas y partidas

#### Scenario: Sin identidad
- **WHEN** una persona sin identidad guardada abre "Tu cuenta"
- **THEN** no ve "Crear código de cuenta" y sí ve "¿Ya tienes código?"

### Requirement: Código visible una sola vez
El sistema SHALL mostrar el código solo justo después de crearlo. MUST NOT guardarlo en claro ni permitir volver a consultarlo. Después, "Tu cuenta" SHALL indicar que la cuenta tiene código y ofrecer "Generar código nuevo".

#### Scenario: Volver a "Tu cuenta"
- **WHEN** el jugador que creó su código recarga "Tu cuenta"
- **THEN** ve que su cuenta tiene código, no ve el código y ve el botón "Generar código nuevo"

#### Scenario: Copiar el código
- **WHEN** el jugador pulsa el botón de copiar junto al código recién creado
- **THEN** el código queda en el portapapeles y ve la confirmación "Copiado"

### Requirement: Generar un código nuevo
Un jugador con código SHALL poder generar uno nuevo, con una confirmación previa. El código anterior MUST dejar de servir para entrar, y los demás dispositivos de la cuenta MUST perder el acceso cuando caduque su sesión actual, como mucho una hora después. El dispositivo que genera el código SHALL seguir dentro.

#### Scenario: Código anterior invalidado
- **WHEN** el jugador genera un código nuevo y después alguien escribe el anterior en otro dispositivo
- **THEN** ve el mensaje "Ese código no es válido."

#### Scenario: Otros dispositivos fuera
- **WHEN** el jugador genera un código nuevo mientras otro dispositivo tiene abierta la cuenta
- **THEN** ese dispositivo no puede renovar su sesión y, cuando caduca, deja de tener acceso a la cuenta

#### Scenario: El dispositivo que lo genera sigue dentro
- **WHEN** el jugador genera un código nuevo
- **THEN** ve el código nuevo y conserva su sesión, su racha y sus estadísticas

#### Scenario: Demasiados códigos seguidos
- **WHEN** el jugador pide un código nuevo antes de que pase un minuto desde el anterior
- **THEN** ve el mensaje "Has hecho demasiados intentos. Espera un poco y vuelve a probar." y su código actual sigue valiendo

### Requirement: Nombre en el ranking
Un jugador con identidad SHALL poder elegir desde "Tu cuenta", en la sección "Tu nombre en el ranking", un nombre para el ranking global. El nombre es opcional: sin él se juega igual, pero no se aparece en el ranking global ni se puede ver. Sin identidad, "Tu cuenta" MUST NOT ofrecer elegir nombre. Sin código de cuenta, la sección SHALL avisar de que perder el navegador supone perder también el nombre.

#### Scenario: Elegir nombre
- **WHEN** un jugador sin nombre escribe "Lucía" y pulsa "Guardar nombre"
- **THEN** ve "Tu nombre en el ranking es Lucía." y aparece así en el ranking global

#### Scenario: Explicación sin nombre
- **WHEN** un jugador con identidad y sin nombre abre "Tu cuenta"
- **THEN** ve en "Tu nombre en el ranking" el texto "Elige un nombre para aparecer en el ranking y poder verlo. Sin nombre juegas igual."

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

### Requirement: Retirada de nombres ofensivos
Un administrador SHALL poder retirar un nombre del ranking global indicando el nombre. El jugador que lo tenga SHALL quedarse sin nombre y conservar su identidad, código, racha, estadísticas, partidas y grupos. El nombre SHALL quedar bloqueado: nadie MUST poder ponérselo después. La retirada MUST NOT estar disponible para los jugadores.

#### Scenario: Retirar un nombre en uso
- **WHEN** un administrador retira el nombre "Insulto99", que tiene un jugador
- **THEN** ese jugador, al abrir "Tu cuenta", ve que no tiene nombre y puede elegir otro, y conserva su racha y sus estadísticas

#### Scenario: Volver a ponerse un nombre bloqueado
- **WHEN** el jugador al que se le retiró "Insulto99" intenta guardar "insulto99"
- **THEN** ve "Ese nombre no está disponible. Elige otro." y sigue sin nombre

#### Scenario: Variantes de un nombre bloqueado
- **WHEN** otro jugador intenta guardar "Ínsulto.99" o "insulto_99"
- **THEN** ve "Ese nombre no está disponible. Elige otro." y su nombre no cambia

#### Scenario: Bloquear un nombre que nadie usa
- **WHEN** un administrador retira un nombre que no tiene ningún jugador
- **THEN** el nombre queda bloqueado igualmente y no cambia el nombre de ningún jugador

#### Scenario: Retirar un nombre en producción
- **WHEN** el administrador lanza la retirada contra producción sin confirmarlo expresamente
- **THEN** la herramienta se niega y no cambia nada
