# privacy-compliance Specification

## Purpose

Define lo que el jugador debe ver y lo que el sistema debe garantizar para cumplir el RGPD: información sobre el tratamiento de datos, almacenamiento mínimo y ausencia de rastreo de terceros.

## Requirements



### Requirement: Política de privacidad accesible
El sistema SHALL ofrecer una página de política de privacidad en español, enlazada desde todas las pantallas fuera del periodo de respuesta. SHALL tener, en este orden, los apartados "Quiénes somos", "Qué datos tratamos", "Para qué los usamos", "Base legal", "Cuánto tiempo los guardamos", "Con quién compartimos tus datos", "Transferencias fuera de la Unión Europea", "Cookies y almacenamiento en tu navegador", "Cómo protegemos tus datos", "Tus derechos" y "Cambios en esta política".

#### Scenario: Abrir la política
- **WHEN** el jugador pulsa "Privacidad" en el pie de página
- **THEN** ve la política de privacidad completa, con la fecha de su última actualización y todos sus apartados en ese orden

### Requirement: Datos mínimos
El sistema SHALL tratar solo los datos necesarios para el juego: identificador del jugador, sus respuestas y partidas, ajustes, si lo elige, su nombre en el ranking, los grupos en los que está con su nombre en cada uno y, si lo crea, su código de cuenta, guardado solo como resumen criptográfico (hash). El sistema MUST NOT pedir ni guardar el email del jugador.

#### Scenario: Revisión de datos guardados
- **WHEN** se revisan los datos guardados de un jugador sin código de cuenta, sin nombre en el ranking y sin grupos
- **THEN** solo contienen su identificador anónimo, partidas, respuestas y ajustes

#### Scenario: Cuenta con código
- **WHEN** se revisan los datos guardados de un jugador con código de cuenta
- **THEN** no contienen ningún email real ni el código en claro

#### Scenario: Jugador con nombre en el ranking
- **WHEN** se revisan los datos guardados de un jugador que ha elegido nombre en el ranking
- **THEN** contienen además ese nombre, y ningún nombre anterior que haya cambiado o quitado

#### Scenario: Jugador en grupos
- **WHEN** se revisan los datos guardados de un jugador que está en grupos
- **THEN** contienen además a qué grupos pertenece y su nombre actual en cada uno, y nada de los grupos de los que salió, salvo que fue expulsado de ellos

### Requirement: Sin rastreo de terceros
El sistema MUST NOT cargar publicidad, analítica de terceros ni recursos externos que revelen la IP del jugador a terceros, aparte de los proveedores de alojamiento y base de datos. El almacenamiento local SHALL limitarse a lo estrictamente necesario, por lo que no se mostrará banner de cookies.

#### Scenario: Carga de la página
- **WHEN** se abre el juego y se inspeccionan las peticiones de red
- **THEN** solo hay peticiones al dominio del juego y a la base de datos del juego

### Requirement: Datos alojados en la UE
Los datos de los jugadores SHALL almacenarse en una región de la Unión Europea.

#### Scenario: Comprobación de región
- **WHEN** se revisa la configuración de los proyectos de base de datos de dev y prod
- **THEN** ambos están en una región de la UE

### Requirement: Borrado de identidades sin código inactivas
El sistema SHALL borrar automáticamente, con todos sus datos de juego, las identidades anónimas (sin código de cuenta) que no tengan ninguna partida empezada en los últimos 365 días y que se crearon hace más de 365 días. Las identidades con código de cuenta MUST NOT borrarse por inactividad.

#### Scenario: Identidad anónima inactiva
- **WHEN** una identidad anónima creada hace más de 365 días no ha empezado ninguna partida en los últimos 365 días
- **THEN** a más tardar al día siguiente se borran la identidad, sus partidas y sus respuestas

#### Scenario: Identidad anónima activa
- **WHEN** una identidad anónima creada hace más de 365 días empezó una partida hace menos de 365 días
- **THEN** no se borra

#### Scenario: Identidad con código de cuenta
- **WHEN** una identidad con código de cuenta lleva más de 365 días sin jugar
- **THEN** no se borra

### Requirement: Plazo de conservación en la política
La política de privacidad SHALL indicar que los datos de quien juega sin código de cuenta se borran automáticamente tras 365 días sin jugar, y que los de una cuenta con código se conservan hasta que el jugador la borre.

#### Scenario: Leer el plazo de conservación
- **WHEN** el jugador abre `/privacidad` y lee la sección "Cuánto tiempo los guardamos"
- **THEN** ve que, si juega sin código de cuenta, sus datos se borran automáticamente tras 365 días sin jugar, y que con código se conservan hasta que borre su cuenta

#### Scenario: Sin emails en la política
- **WHEN** el jugador lee "Qué datos tratamos" y "Con quién compartimos tus datos"
- **THEN** no aparece el email del jugador entre los datos tratados ni el envío de emails entre las tareas de los proveedores

### Requirement: Nombre del ranking en la política
La política de privacidad SHALL explicar que el nombre del ranking es opcional, que lo ven los jugadores que también tienen nombre, junto a sus puntos y su posición, que se puede cambiar o quitar en cualquier momento desde "Tu cuenta" y que se borra con la cuenta o con el borrado automático por inactividad. También SHALL explicar que, si se retira un nombre por ofensivo, se guarda ese nombre, sin relación con ninguna cuenta, para que nadie lo vuelva a usar.

#### Scenario: Leer sobre el nombre del ranking
- **WHEN** el jugador abre `/privacidad` y lee "Qué datos tratamos"
- **THEN** ve que el nombre del ranking es opcional y que lo ven, junto a sus puntos, los jugadores que también tienen nombre, y que puede cambiarlo o quitarlo desde "Tu cuenta"

#### Scenario: Leer sobre los nombres retirados
- **WHEN** el jugador abre `/privacidad` y lee "Qué datos tratamos"
- **THEN** ve que un nombre retirado por ofensivo se guarda sin relación con ninguna cuenta, solo para que nadie lo vuelva a usar

### Requirement: Grupos en la política
La política de privacidad SHALL explicar que los grupos son opcionales; que el nombre del grupo, los nombres de sus miembros, sus puntos y su posición solo los ven los miembros de ese grupo; que las respuestas del día de cada miembro las ven los demás miembros que ya han terminado el reto de ese día; y que, al expulsar a alguien, se guarda que no puede volver a ese grupo.

#### Scenario: Leer sobre los grupos
- **WHEN** el jugador abre `/privacidad` y lee "Qué datos tratamos"
- **THEN** ve que en un grupo sus miembros ven su nombre en el grupo, sus puntos y, una vez han terminado el reto del día, sus respuestas de ese día

### Requirement: Nombres bloqueados sin datos del jugador
La lista de nombres bloqueados SHALL guardar solo el nombre y cuándo se bloqueó. MUST NOT guardar a qué jugador perteneció, y borrar la cuenta de ese jugador no SHALL desbloquear el nombre.

#### Scenario: Revisión de un nombre bloqueado
- **WHEN** se revisan los datos de un nombre bloqueado
- **THEN** solo contienen el nombre y la fecha del bloqueo, sin el identificador de ningún jugador

### Requirement: Responsable y contacto reales
El apartado "Quiénes somos" SHALL identificar como responsable a "Back to Nostalgia" y dar el email de contacto tnosltalgia.dev@gmail.com como enlace para escribir. La política MUST NOT mostrar datos de ejemplo ni marcadores sin rellenar.

#### Scenario: Contactar desde la política
- **WHEN** el jugador abre `/privacidad` y lee "Quiénes somos"
- **THEN** ve que el responsable es "Back to Nostalgia" y un enlace "tnosltalgia.dev@gmail.com" que abre su programa de correo

#### Scenario: Sin datos de ejemplo
- **WHEN** se revisa el texto de `/privacidad`
- **THEN** no contiene "ejemplo", `example.com` ni marcadores entre corchetes

#### Scenario: Ejercer un derecho
- **WHEN** el jugador lee "Tus derechos"
- **THEN** ve que puede ejercerlos escribiendo a tnosltalgia.dev@gmail.com, que puede borrar sus datos él mismo con "Borrar mis datos" y que puede reclamar ante la Agencia Española de Protección de Datos

### Requirement: Transferencias internacionales en la política
La política SHALL explicar que los proveedores son empresas de fuera de la Unión Europea que pueden acceder a los datos desde otros países, sobre todo Estados Unidos, que los datos de juego se guardan en la Unión Europea y con qué garantías del RGPD se cubre cualquier acceso desde fuera de ella.

#### Scenario: Leer sobre transferencias
- **WHEN** el jugador lee "Transferencias fuera de la Unión Europea"
- **THEN** ve que sus datos de juego se guardan en la Unión Europea y qué garantías cubren el acceso de los proveedores desde fuera de ella

### Requirement: Almacenamiento en el navegador en la política
La política SHALL enumerar lo que el juego guarda en el navegador (la sesión, los ajustes de sonido y los ficheros del juego para que cargue rápido y se pueda instalar), explicar que no usa cookies de publicidad ni de analítica y que por eso no hay banner de cookies.

#### Scenario: Leer sobre cookies
- **WHEN** el jugador lee "Cookies y almacenamiento en tu navegador"
- **THEN** ve que se guardan la sesión, los ajustes de sonido y los ficheros del juego, que no hay cookies de publicidad ni de analítica, y por qué no hay banner de cookies

### Requirement: Seguridad en la política
La política SHALL explicar las medidas que protegen los datos del jugador: conexiones cifradas, acceso a los datos solo a través de las funciones del juego, el código de cuenta guardado solo como resumen y los datos de cada grupo visibles solo para sus miembros.

#### Scenario: Leer sobre seguridad
- **WHEN** el jugador lee "Cómo protegemos tus datos"
- **THEN** ve que las conexiones van cifradas, que el código de cuenta no se guarda en claro y que sus partidas no las puede leer nadie más, salvo las respuestas del día que ven los miembros de sus grupos

### Requirement: Cambios en la política
La política SHALL indicar la fecha de su última actualización y explicar que, si cambia, la versión nueva se publicará en la misma página con su fecha.

#### Scenario: Leer sobre cambios
- **WHEN** el jugador lee "Cambios en esta política"
- **THEN** ve que los cambios se publican en `/privacidad` con la fecha de la última actualización
