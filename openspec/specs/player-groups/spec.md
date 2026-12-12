# player-groups Specification

## Purpose

Define los grupos de jugadores de Back to Nostalgia: cómo se crean, cómo se entra en ellos, qué nombre tiene cada jugador dentro de cada grupo, quién los gestiona y qué pueden ver sus miembros, incluidas las respuestas del día.

## Requirements

### Requirement: Pantalla de grupos
El sistema SHALL ofrecer la pantalla `/grupos`, con el título "Grupos", enlazada desde el pie de página con el texto "Grupos". Con identidad, SHALL listar los grupos del jugador con su nombre, su número de miembros y el nombre del jugador en cada uno, y los botones "Crear grupo" y "Unirse a un grupo". Sin identidad, MUST NOT crear una identidad ni consultar el servidor, y SHALL ofrecer solo "Unirse a un grupo".

#### Scenario: Jugador con grupos
- **WHEN** un jugador que está en los grupos "Curro" y "Familia" abre `/grupos`
- **THEN** ve los dos grupos con su número de miembros y su nombre en cada uno, y los botones "Crear grupo" y "Unirse a un grupo"

#### Scenario: Jugador sin grupos
- **WHEN** un jugador con identidad que no está en ningún grupo abre `/grupos`
- **THEN** ve el texto "Aún no estás en ningún grupo." y los botones "Crear grupo" y "Unirse a un grupo"

#### Scenario: Sin identidad
- **WHEN** una persona sin identidad guardada abre `/grupos`
- **THEN** ve el botón "Unirse a un grupo", no ve "Crear grupo" y no se crea ninguna identidad

### Requirement: Crear un grupo
Un jugador con identidad SHALL poder crear un grupo con un nombre de grupo y su nombre dentro de él. El nombre del grupo SHALL tener entre 3 y 30 caracteres, con el mismo juego de caracteres que el nombre del ranking, y no necesita ser único. El creador SHALL quedar como administrador y único miembro, y SHALL ver el código y el botón "Invitar".

#### Scenario: Crear un grupo
- **WHEN** el jugador escribe "Curro" como nombre del grupo y "El Jefe" como su nombre, y pulsa "Crear grupo"
- **THEN** llega a la pantalla del grupo "Curro", ve su código con el formato `ABC-DEF` y el botón "Invitar", y aparece como "El Jefe"

#### Scenario: Nombre de grupo no válido
- **WHEN** el jugador intenta crear un grupo llamado "C"
- **THEN** ve "El nombre del grupo debe tener entre 3 y 30 caracteres." y no se crea ningún grupo

### Requirement: Código e invitación
Cada grupo SHALL tener un código único de 6 letras, generado por el servidor sin letras que se confundan (I, L, O), que se muestra como `ABC-DEF`. Al escribirlo, SHALL ignorar mayúsculas, espacios y guiones. El botón "Invitar" SHALL compartir el enlace `/grupos/unirse/<código>` con la función nativa del dispositivo o, si no existe, copiarlo y confirmar con "Enlace copiado".

#### Scenario: Invitar
- **WHEN** un miembro pulsa "Invitar" en un dispositivo sin función nativa de compartir
- **THEN** el enlace de invitación del grupo queda en el portapapeles y ve "Enlace copiado"

#### Scenario: Código escrito con otro formato
- **WHEN** el jugador escribe "abc def" en "Unirse a un grupo"
- **THEN** se busca el grupo con el código `ABC-DEF`

### Requirement: Unirse a un grupo
Al escribir un código o abrir un enlace de invitación y pulsar "Continuar", el jugador SHALL ver el nombre del grupo y elegir su nombre en él. Al pulsar "Entrar en el grupo" SHALL quedar como miembro y llegar a la pantalla del grupo. Si ya es miembro, SHALL llegar directamente a la pantalla del grupo.

#### Scenario: Unirse con el código
- **WHEN** el jugador escribe el código de "Curro" en "Unirse a un grupo" y pulsa "Continuar"
- **THEN** ve el nombre "Curro", el campo "Tu nombre en el grupo" y el botón "Entrar en el grupo"

#### Scenario: Nombre no válido al unirse
- **WHEN** en ese paso escribe "Lu" y pulsa "Entrar en el grupo"
- **THEN** ve "El nombre debe tener entre 3 y 20 caracteres." y no entra

#### Scenario: Unirse con el enlace
- **WHEN** un jugador abre el enlace de invitación de "Curro", pulsa "Continuar", escribe "Lucía" y pulsa "Entrar en el grupo"
- **THEN** llega a la pantalla del grupo "Curro" y aparece en sus miembros como "Lucía"

#### Scenario: Ya es miembro
- **WHEN** un miembro de "Curro" abre su enlace de invitación
- **THEN** llega a la pantalla del grupo sin que se le pida un nombre

#### Scenario: Código que no existe
- **WHEN** el jugador escribe un código que no corresponde a ningún grupo y pulsa "Continuar"
- **THEN** ve "No hay ningún grupo con ese código."

### Requirement: Invitación sin identidad
Abrir un enlace de invitación sin identidad guardada MUST NOT crear una identidad ni consultar el servidor. La pantalla SHALL explicar que te han invitado a un grupo y ofrecer "Continuar". Al pulsarlo, el sistema SHALL crear la identidad anónima y seguir con el paso de elegir nombre.

#### Scenario: Abrir la invitación sin haber jugado
- **WHEN** una persona sin identidad abre un enlace de invitación
- **THEN** ve "Te han invitado a un grupo de Back to Nostalgia." y el botón "Continuar", y no se crea ninguna identidad

#### Scenario: Continuar sin haber jugado
- **WHEN** esa persona pulsa "Continuar"
- **THEN** se crea su identidad anónima y ve el nombre del grupo y el campo para elegir su nombre en él

### Requirement: Nombre en el grupo
Cada miembro SHALL tener un nombre en cada grupo, con el mismo formato y reservados que el nombre del ranking. MUST ser único dentro del grupo, ignorando mayúsculas, tildes y diéresis, y SHALL ser independiente del nombre del ranking global y de los de otros grupos. Un miembro SHALL poder cambiarlo desde la pantalla del grupo, en "Tu nombre en el grupo".

#### Scenario: Nombre ocupado en el grupo
- **WHEN** en "Curro" ya hay un "Lucía" y otro jugador intenta entrar como "lucia"
- **THEN** ve "Ese nombre ya está cogido en este grupo. Elige otro." y no entra

#### Scenario: Mismo nombre en otro ámbito
- **WHEN** un jugador se llama "DavidR" en el ranking global y otro jugador quiere llamarse "DavidR" en un grupo
- **THEN** puede hacerlo

#### Scenario: Nombres distintos por grupo
- **WHEN** un jugador es "DavidR" en el ranking global, "El Jefe" en "Curro" y "David" en "Familia"
- **THEN** cada ranking muestra el nombre que corresponde a ese ámbito

#### Scenario: Cambiar el nombre en el grupo
- **WHEN** el miembro "El Jefe" cambia su nombre en "Curro" a "Jefazo"
- **THEN** el ranking de "Curro" lo muestra como "Jefazo" con los mismos puntos y su nombre en otros grupos no cambia

### Requirement: Límites de grupos y miembros
Un jugador MUST NOT estar en más de 5 grupos a la vez, contando los que administra. Un grupo MUST NOT tener más de 50 miembros.

#### Scenario: Sexto grupo
- **WHEN** un jugador que ya está en 5 grupos intenta crear o unirse a otro
- **THEN** ve "Ya estás en 5 grupos. Sal de uno para entrar en otro." y no entra

#### Scenario: Grupo completo
- **WHEN** un jugador intenta unirse a un grupo con 50 miembros
- **THEN** ve "Este grupo está completo." y no entra

### Requirement: Solo los miembros ven el grupo
El nombre del grupo, sus miembros, su código y su ranking SHALL ser visibles solo para sus miembros. Antes de unirse, el jugador SHALL ver solo el nombre del grupo. La pantalla de un grupo del que no se es miembro MUST NOT mostrar ningún dato del grupo y SHALL llevar a `/grupos`.

#### Scenario: Abrir un grupo ajeno
- **WHEN** un jugador abre la pantalla de un grupo del que no es miembro
- **THEN** llega a `/grupos` sin ver ningún dato de ese grupo

### Requirement: Salir de un grupo
Cualquier miembro SHALL poder salir de un grupo con "Salir del grupo" y una confirmación previa. Al salir, SHALL dejar de aparecer en su ranking y su nombre en ese grupo SHALL quedar libre. Si sale el administrador, la administración SHALL pasar al miembro que lleva más tiempo en el grupo. Un grupo que se queda sin miembros SHALL borrarse.

#### Scenario: Salir de un grupo
- **WHEN** el miembro "Lucía" confirma "Salir del grupo" en "Curro"
- **THEN** llega a `/grupos`, "Curro" ya no está en su lista y no aparece en el ranking de "Curro"

#### Scenario: Sale el administrador
- **WHEN** el administrador de "Curro" sale y quedan "Lucía", que entró primero, y "Marta"
- **THEN** "Lucía" pasa a ser la administradora de "Curro"

#### Scenario: Sale el último miembro
- **WHEN** el único miembro de "Curro" sale del grupo
- **THEN** el grupo se borra y su código deja de servir

### Requirement: Expulsar a un miembro
El administrador SHALL poder expulsar a cualquier otro miembro desde la lista de miembros, con "Expulsar" y una confirmación previa. El expulsado SHALL dejar de ver el grupo y de aparecer en su ranking, y MUST NOT poder volver a entrar en ese grupo. Los demás miembros MUST NOT poder expulsar.

#### Scenario: Expulsar
- **WHEN** el administrador de "Curro" pulsa "Expulsar" junto a "Marta" y lo confirma
- **THEN** "Marta" desaparece de los miembros y del ranking de "Curro"

#### Scenario: El expulsado intenta volver
- **WHEN** "Marta" abre de nuevo el enlace de invitación de "Curro" y pulsa "Continuar"
- **THEN** ve "No puedes entrar en este grupo." y no entra

#### Scenario: Un miembro que no administra
- **WHEN** un miembro que no es administrador abre la pantalla del grupo
- **THEN** no ve ningún botón "Expulsar"

### Requirement: Cambiar el nombre del grupo
El administrador SHALL poder cambiar el nombre del grupo, con las mismas reglas que al crearlo. Los demás miembros MUST NOT poder cambiarlo.

#### Scenario: Renombrar
- **WHEN** el administrador cambia el nombre de "Curro" a "Oficina"
- **THEN** todos los miembros ven el grupo como "Oficina"

### Requirement: Respuestas de los miembros
En la pestaña "Hoy" del ranking de un grupo, un miembro que ha terminado el reto de hoy SHALL poder tocar a otro miembro para ver sus respuestas de hoy, con su rareza y sus puntos por pregunta. Solo SHALL ver respuestas del día de juego actual. MUST NOT verlas si aún no ha terminado sus tres preguntas de hoy, ni en otros periodos ni en el ranking global.

#### Scenario: Ver las respuestas tras jugar
- **WHEN** un miembro que ha terminado el reto de hoy toca a "Lucía" en la pestaña "Hoy" de su grupo
- **THEN** ve, por cada pregunta de hoy, las respuestas de Lucía con su rareza y sus puntos, y los puntos de cada pregunta

#### Scenario: Sin haber terminado
- **WHEN** un miembro que aún no ha terminado el reto de hoy toca a "Lucía" en "Hoy"
- **THEN** ve "Termina el reto de hoy para ver sus respuestas." y ninguna respuesta

#### Scenario: Petición directa sin haber terminado
- **WHEN** un miembro que no ha terminado el reto de hoy pide las respuestas de otro miembro directamente a la API
- **THEN** el servidor no devuelve ninguna respuesta

#### Scenario: Otros periodos
- **WHEN** el miembro está en la pestaña "Semana" del grupo
- **THEN** las filas no permiten ver respuestas

#### Scenario: Cambio de día
- **WHEN** empieza un nuevo día de juego a las 09:00
- **THEN** ya no se pueden ver las respuestas del día anterior de nadie
