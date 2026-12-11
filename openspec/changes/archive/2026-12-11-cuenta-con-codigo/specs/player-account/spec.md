# Spec Delta

## MODIFIED Requirements

### Requirement: Identidad anónima automática
Cuando el jugador pulsa "Jugar" por primera vez, el sistema SHALL crear una identidad anónima sin pedirle ningún dato, y SHALL recordarla en ese navegador. Abrir el juego o cualquier otra pantalla MUST NOT crear una identidad.

#### Scenario: Primera visita
- **WHEN** una persona abre el juego por primera vez y pulsa "Jugar"
- **THEN** empieza a jugar sin registrarse ni introducir datos

#### Scenario: Visita sin jugar
- **WHEN** una persona sin identidad guardada abre la portada, `/estadisticas`, `/cuenta` o `/privacidad` y no pulsa "Jugar"
- **THEN** no se crea ninguna identidad en el servidor ni se guarda ninguna sesión en el navegador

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
- **THEN** su identidad, su código de cuenta, sus partidas y sus estadísticas se eliminan y el juego vuelve al estado de primera visita, sin identidad creada

#### Scenario: Sin identidad
- **WHEN** una persona sin identidad guardada abre "Tu cuenta"
- **THEN** no ve el botón "Borrar mis datos"

#### Scenario: Código de una cuenta borrada
- **WHEN** se escribe en otro dispositivo el código de una cuenta ya borrada
- **THEN** ve el mensaje "Ese código no es válido."

## ADDED Requirements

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

## REMOVED Requirements

### Requirement: Vinculación opcional por email
**Reason**: Sin SMTP propio, que necesita un dominio, Supabase solo envía emails al equipo, así que nadie más podía vincular su email. El código de cuenta lo sustituye sin coste ni envío de emails.
**Migration**: El jugador crea un código de cuenta desde "Tu cuenta". La migración quita los emails que ya hubiera vinculados. Esas cuentas siguen activas en los dispositivos donde tengan sesión, y desde ellos pueden crear un código.

### Requirement: Enlaces de email ligados al navegador que los pide
**Reason**: Ya no se envían enlaces por email.
**Migration**: Ninguna. Para entrar desde otro dispositivo se usa el código de cuenta (requisito "Acceso desde otro dispositivo").
