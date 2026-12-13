## MODIFIED Requirements

### Requirement: Contenido de los días fuera del repositorio público
El contenido del juego (preguntas, respuestas, rarezas y Reliquias) MUST NOT guardarse en el repositorio público del código. SHALL vivir en un repositorio privado, y las herramientas de validación y carga SHALL leerlo desde allí. Una pregunta que ya se publicó en el historial del repositorio público MUST NOT volver a usarse en ningún día.

#### Scenario: Repositorio público sin contenido
- **WHEN** se revisan los ficheros del repositorio público en `main`
- **THEN** no hay ningún fichero con las respuestas o la rareza de un día de juego, aparte del reto de prueba de los tests E2E

#### Scenario: Validar el contenido desde el repositorio privado
- **WHEN** el desarrollador ejecuta `pnpm content:check` con el repositorio privado clonado en la ubicación configurada
- **THEN** se validan todos sus días con la numeración de siempre (el primer día es el #1)

#### Scenario: Repositorio privado no disponible
- **WHEN** el desarrollador ejecuta `pnpm content:check` o `pnpm content:push` y no encuentra la carpeta del contenido
- **THEN** el comando falla con un mensaje que indica dónde esperaba la carpeta y cómo configurarla

#### Scenario: Pregunta publicada en el historial
- **WHEN** un día posterior al día de juego en curso usa una pregunta que estuvo en el historial del repositorio público, aunque cambien las mayúsculas, las tildes o los espacios
- **THEN** `pnpm content:check` y `pnpm content:push` fallan, indican el día y la pregunta, y `content:push` no carga nada

#### Scenario: Huellas sin el texto de las preguntas
- **WHEN** se revisa el fichero del repositorio público con el que se comparan las preguntas vetadas
- **THEN** contiene solo huellas criptográficas y no el texto de ninguna pregunta ni respuesta

### Requirement: Secretos del despliegue acotados
Los secretos del CI SHALL estar disponibles solo en los pasos que los usan. Las acciones de GitHub SHALL fijarse por SHA de commit, y las herramientas que el CI descarga en cada ejecución SHALL fijarse en una versión exacta. Las dependencias de npm y de GitHub Actions SHALL tener actualizaciones automáticas de seguridad, con las alertas de Dependabot activadas en el repositorio.

#### Scenario: Instalación de dependencias sin secretos
- **WHEN** el workflow de despliegue ejecuta `pnpm install`
- **THEN** ese paso no tiene acceso a `VERCEL_TOKEN`

#### Scenario: Versiones fijadas
- **WHEN** se revisan los workflows y la acción compartida
- **THEN** cada `uses:` de una acción externa apunta a un SHA de commit, y la CLI de Vercel y la imagen de SonarQube tienen una versión exacta

#### Scenario: Actualizaciones de seguridad
- **WHEN** se publica una versión que corrige una vulnerabilidad de una dependencia de npm o de una acción usada
- **THEN** Dependabot avisa con una alerta y abre un pull request para actualizarla

#### Scenario: Ajustes de Dependabot
- **WHEN** se revisa la configuración de seguridad del repositorio
- **THEN** las alertas de Dependabot y sus actualizaciones de seguridad están activadas

## ADDED Requirements

### Requirement: Escaneo de secretos en el repositorio público
El repositorio público SHALL tener activados el escaneo de secretos y la protección al hacer push, para que un push que contenga una clave reconocible se bloquee antes de publicarse.

#### Scenario: Ajustes de escaneo
- **WHEN** se revisa la configuración de seguridad del repositorio
- **THEN** el escaneo de secretos y la protección al hacer push están activados

#### Scenario: Push con una clave secreta
- **WHEN** un desarrollador intenta subir un commit con una clave secreta de un proveedor reconocido
- **THEN** GitHub rechaza el push y explica qué fichero y qué línea la contienen

### Requirement: Aviso privado de vulnerabilidades
El repositorio SHALL publicar una política de seguridad que explique cómo avisar en privado de una vulnerabilidad, y SHALL tener activado el aviso privado de vulnerabilidades de GitHub. La política MUST pedir que no se publique el fallo antes de corregirlo ni se pruebe con datos de otros jugadores.

#### Scenario: Avisar de una vulnerabilidad
- **WHEN** una persona abre la pestaña "Security" del repositorio
- **THEN** ve la política de seguridad y el botón para enviar un aviso privado

#### Scenario: Contacto alternativo
- **WHEN** una persona sin cuenta de GitHub lee la política de seguridad
- **THEN** encuentra un email al que escribir

### Requirement: Previews protegidos
Los despliegues de previsualización, que usan Supabase dev, SHALL pedir inicio de sesión de Vercel. Solo producción SHALL ser accesible sin sesión.

#### Scenario: Abrir un preview sin sesión
- **WHEN** alguien sin sesión de Vercel abre la URL de un preview
- **THEN** recibe la pantalla de inicio de sesión de Vercel o un 401, y no el juego

#### Scenario: Abrir producción
- **WHEN** alguien abre https://backtonostalgia.vercel.app sin sesión
- **THEN** ve el juego
