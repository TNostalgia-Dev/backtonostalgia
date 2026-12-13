## MODIFIED Requirements

### Requirement: Política de privacidad accesible
El sistema SHALL ofrecer una página de política de privacidad en español, enlazada desde todas las pantallas fuera del periodo de respuesta. SHALL tener, en este orden, los apartados "Quiénes somos", "Qué datos tratamos", "Para qué los usamos", "Base legal", "Cuánto tiempo los guardamos", "Con quién compartimos tus datos", "Transferencias fuera de la Unión Europea", "Cookies y almacenamiento en tu navegador", "Cómo protegemos tus datos", "Tus derechos" y "Cambios en esta política".

#### Scenario: Abrir la política
- **WHEN** el jugador pulsa "Privacidad" en el pie de página
- **THEN** ve la política de privacidad completa, con la fecha de su última actualización y todos sus apartados en ese orden

### Requirement: Plazo de conservación en la política
La política de privacidad SHALL indicar que los datos de quien juega sin código de cuenta se borran automáticamente tras 365 días sin jugar, y que los de una cuenta con código se conservan hasta que el jugador la borre.

#### Scenario: Leer el plazo de conservación
- **WHEN** el jugador abre `/privacidad` y lee la sección "Cuánto tiempo los guardamos"
- **THEN** ve que, si juega sin código de cuenta, sus datos se borran automáticamente tras 365 días sin jugar, y que con código se conservan hasta que borre su cuenta

#### Scenario: Sin emails en la política
- **WHEN** el jugador lee "Qué datos tratamos" y "Con quién compartimos tus datos"
- **THEN** no aparece el email del jugador entre los datos tratados ni el envío de emails entre las tareas de los proveedores

## ADDED Requirements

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
