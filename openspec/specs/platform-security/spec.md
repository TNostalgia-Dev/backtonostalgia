# platform-security Specification

## Purpose

Define las garantías de seguridad de la plataforma: qué contenido nunca se publica, qué puede hacer un cliente con la API, qué cabeceras protegen la web y cómo se acotan los secretos y las dependencias del despliegue.

## Requirements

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

### Requirement: Sin acceso a la API sin sesión
Un cliente sin sesión (rol `anon`) MUST NOT poder leer ni modificar ninguna tabla ni ejecutar ninguna función de la API de la base de datos.

#### Scenario: Función auxiliar sin sesión
- **WHEN** un cliente sin sesión llama a `bn_normalize`, `tier_points`, `challenge_date_at`, `challenge_day_start` o `current_challenge_date`
- **THEN** recibe un error de permiso y la función no se ejecuta

#### Scenario: Función del juego sin sesión
- **WHEN** un cliente sin sesión llama a cualquier función del juego
- **THEN** recibe un error de permiso

### Requirement: Funciones permitidas con sesión
Un jugador con sesión (rol `authenticated`) SHALL poder ejecutar solo las funciones del juego, de la cuenta, del ranking y de los grupos que usa la app, que enumera el escenario "Lista de funciones permitidas". MUST NOT poder ejecutar ninguna otra ni leer o modificar tablas directamente.

#### Scenario: Lista de funciones permitidas
- **WHEN** se revisan las funciones que puede ejecutar un jugador con sesión
- **THEN** son exactamente `get_today`, `start_question`, `submit_answer`, `suggest_answer`, `finish_question`, `get_day_results`, `get_my_stats`, `delete_my_account`, `get_my_profile`, `set_username`, `clear_username`, `get_ranking`, `get_my_groups`, `create_group`, `find_group`, `join_group`, `get_group`, `get_group_ranking`, `get_member_answers`, `set_group_nickname`, `rename_group`, `leave_group` y `expel_member`

#### Scenario: Función auxiliar con sesión
- **WHEN** un jugador con sesión llama a `bn_normalize` o `current_challenge_date`
- **THEN** recibe un error de permiso

#### Scenario: Carga de contenido con sesión
- **WHEN** un jugador con sesión llama a `content_upsert_day`
- **THEN** recibe un error de permiso y no cambia ningún contenido

#### Scenario: Carga de hechos con sesión
- **WHEN** un jugador con sesión llama a la función de carga de los hechos o intenta subir un fichero al bucket de las imágenes de los hechos
- **THEN** recibe un error de permiso y no cambia ningún hecho ni ninguna imagen

#### Scenario: Créditos de las imágenes con sesión
- **WHEN** un jugador con sesión llama a la función que calcula los créditos de las imágenes
- **THEN** recibe un error de permiso; los créditos solo se leen del fichero público que publica la carga

#### Scenario: Leer la tabla de hechos con sesión
- **WHEN** un jugador con sesión intenta leer la tabla de hechos directamente
- **THEN** recibe un error de permiso

#### Scenario: Leer los nombres del ranking con sesión
- **WHEN** un jugador con sesión intenta leer o modificar directamente la tabla de nombres del ranking
- **THEN** recibe un error de permiso

#### Scenario: Leer las tablas de grupos con sesión
- **WHEN** un jugador con sesión intenta leer o modificar directamente las tablas de grupos, miembros o expulsiones
- **THEN** recibe un error de permiso

### Requirement: Objetos nuevos cerrados por defecto
Una tabla o función nueva del esquema público MUST NOT quedar accesible para `anon` ni `authenticated` hasta que una migración lo conceda expresamente, y toda tabla del esquema público SHALL tener RLS activado.

#### Scenario: Tabla nueva sin permisos
- **WHEN** una migración crea una tabla nueva en el esquema público sin conceder permisos
- **THEN** `anon` y `authenticated` no tienen ningún privilegio sobre ella, y los tests de la base de datos fallan si alguna tabla del esquema público concede privilegios a esos roles o no tiene RLS

#### Scenario: Función nueva sin permisos
- **WHEN** una migración crea una función nueva en el esquema público sin concederla
- **THEN** ni `anon` ni `authenticated` pueden ejecutarla, y los tests de la base de datos fallan si alguno de esos roles puede ejecutar una función fuera de la lista permitida

### Requirement: Límite de tamaño de las respuestas
El servidor SHALL descartar sin procesar cualquier texto de respuesta o de sugerencia de más de 200 caracteres. Una respuesta descartada SHALL tratarse como no válida, sin penalización, y una sugerencia descartada no devuelve nada.

#### Scenario: Respuesta demasiado larga
- **WHEN** un jugador envía una respuesta de 201 caracteres o más durante el periodo de respuesta
- **THEN** el servidor la trata como no válida sin normalizarla ni buscarla en la lista

#### Scenario: Sugerencia con texto demasiado largo
- **WHEN** el cliente pide una sugerencia con un texto de 201 caracteres o más
- **THEN** el servidor no devuelve ninguna sugerencia

### Requirement: Cabeceras de seguridad HTTP
Todas las respuestas de la web SHALL incluir una Content-Security-Policy que solo permita cargar scripts, estilos y fuentes del propio dominio, imágenes del propio dominio y de los proyectos de Supabase del juego, y conectar solo con el propio dominio y los proyectos de Supabase del juego. La web MUST NOT poder incrustarse en un marco de otro sitio.

#### Scenario: Cabeceras en cualquier ruta
- **WHEN** se pide cualquier ruta de la web desplegada
- **THEN** la respuesta incluye `Content-Security-Policy` con `frame-ancestors 'none'`, `Permissions-Policy`, `Cross-Origin-Opener-Policy`, `X-Content-Type-Options: nosniff` y `Referrer-Policy`

#### Scenario: Jugar con la CSP activa
- **WHEN** un jugador juega un reto completo en la web compilada con la CSP
- **THEN** la consola del navegador no muestra ninguna violación de la Content-Security-Policy

#### Scenario: Imagen del hecho con la CSP activa
- **WHEN** la pantalla final muestra un hecho con imagen en la web compilada con la CSP
- **THEN** la imagen se carga desde el proyecto de Supabase del juego y la consola no muestra ninguna violación de la Content-Security-Policy

#### Scenario: Incrustar la web
- **WHEN** otra web intenta cargar el juego en un iframe
- **THEN** el navegador no muestra el juego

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

### Requirement: Solo altas anónimas
El servidor de Auth SHALL admitir la creación de usuarios anónimos y MUST rechazar cualquier otra alta, como email y contraseña, enlace mágico o teléfono, aunque se pida directamente a la API sin pasar por la web.

#### Scenario: Alta anónima
- **WHEN** una persona pulsa "Jugar" por primera vez
- **THEN** se crea su identidad anónima

#### Scenario: Alta con email y contraseña por la API
- **WHEN** un cliente pide a la API de Auth registrar un usuario con email y contraseña
- **THEN** recibe un error y no se crea ningún usuario

### Requirement: Códigos de cuenta generados en el servidor
El código de cuenta SHALL generarse en el servidor con un generador aleatorio criptográfico, con al menos 80 bits de azar, y solo para la cuenta de la sesión que lo pide. La generación MUST limitarse a un código por minuto y cuenta, y un cliente sin sesión MUST NOT poder pedirlo.

#### Scenario: Pedir un código sin sesión
- **WHEN** un cliente sin sesión pide un código de cuenta
- **THEN** recibe un error de autorización y no cambia ninguna cuenta

#### Scenario: Pedir códigos en bucle
- **WHEN** un jugador pide dos códigos en menos de un minuto
- **THEN** el segundo se rechaza con un error de demasiadas peticiones y el primero sigue valiendo

#### Scenario: Solo la propia cuenta
- **WHEN** un jugador pide un código indicando el identificador de otra cuenta
- **THEN** el código se crea para la cuenta de su propia sesión, sin tener en cuenta el identificador indicado

### Requirement: Nombre del ranking solo de la propia cuenta
Las funciones que eligen, cambian o quitan el nombre del ranking SHALL actuar solo sobre la cuenta de la sesión que las llama, sin aceptar el identificador de otro jugador. El servidor SHALL validar el formato, la unicidad, los reservados y los bloqueados aunque la petición no llegue desde la web, SHALL descartar sin procesar los textos de más de 100 caracteres y MUST limitar los cambios a uno por minuto y cuenta.

#### Scenario: Nombre no válido enviado a la API
- **WHEN** un jugador con sesión llama directamente a la función de elegir nombre con "<script>"
- **THEN** recibe el resultado de nombre no válido y su nombre no cambia

#### Scenario: Cambios seguidos por la API
- **WHEN** un jugador con sesión pide dos cambios de nombre válidos en menos de un minuto
- **THEN** el segundo se rechaza por límite de frecuencia y el nombre es el del primero

#### Scenario: Nombre bloqueado enviado a la API
- **WHEN** un jugador con sesión llama directamente a la función de elegir nombre con un nombre bloqueado por un administrador
- **THEN** recibe el resultado de nombre no disponible y su nombre no cambia

### Requirement: Datos de un grupo solo para sus miembros
Las funciones de grupos SHALL actuar con la cuenta de la sesión y comprobar en el servidor que es miembro del grupo antes de devolver sus miembros, su código, su ranking o respuestas. Expulsar y renombrar SHALL comprobar que es su administrador. Fuera de un grupo, solo SHALL poder conocerse su nombre a partir de su código. Las respuestas de un miembro SHALL devolverse solo si las dos cuentas han terminado el reto del día de juego actual.

#### Scenario: Ranking de un grupo ajeno por la API
- **WHEN** un jugador con sesión pide directamente el ranking o los miembros de un grupo del que no es miembro
- **THEN** recibe un error y ningún dato del grupo

#### Scenario: Expulsar sin ser administrador por la API
- **WHEN** un miembro que no es administrador pide directamente expulsar a otro
- **THEN** recibe un error y el otro sigue en el grupo

#### Scenario: Respuestas de un día anterior por la API
- **WHEN** un miembro que ha terminado el reto de hoy pide directamente las respuestas de otro miembro de un día anterior
- **THEN** el servidor no admite elegir el día y solo devuelve las del día actual

### Requirement: Límite de intentos de unirse
El servidor MUST limitar los intentos de buscar o unirse a un grupo con un código que no existe a 10 por hora y cuenta, para que no se puedan adivinar códigos. Pasado el límite, SHALL rechazar cualquier código, también los válidos, hasta que pase la hora, y SHALL descartar sin procesar los códigos de más de 20 caracteres.

#### Scenario: Demasiados códigos que no existen
- **WHEN** un jugador ha probado 10 códigos que no existen en la última hora y escribe un código válido
- **THEN** ve "Has hecho demasiados intentos. Espera un poco y vuelve a probar." y no se le muestra el grupo

### Requirement: Retirada de nombres solo con la clave secreta
La función que retira y bloquea un nombre del ranking SHALL poder ejecutarse solo con la clave secreta del proyecto. Un cliente sin sesión o con la sesión de un jugador MUST NOT poder ejecutarla ni leer o modificar la lista de nombres bloqueados.

#### Scenario: Retirar un nombre con sesión
- **WHEN** un jugador con sesión llama directamente a la función de retirar nombres
- **THEN** recibe un error de permiso y no cambia ningún nombre

#### Scenario: Retirar un nombre sin sesión
- **WHEN** un cliente sin sesión llama a la función de retirar nombres
- **THEN** recibe un error de permiso y no cambia ningún nombre

#### Scenario: Leer los nombres bloqueados
- **WHEN** un jugador con sesión intenta leer directamente la lista de nombres bloqueados
- **THEN** recibe un error de permiso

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

### Requirement: Contenido no jugado sin citar en el repositorio público
`pnpm content:check` y `pnpm content:push` SHALL fallar si el contenido de un día, desde el día de juego en curso en adelante, aparece en un fichero de texto del repositorio público que git no ignora, esté commiteado o no, fuera de `openspec/changes/archive/`.

#### Scenario: Enunciado de un día no jugado en un test
- **WHEN** "Cosas que hay en un hotel" es una pregunta del día siguiente y un test del repositorio público contiene "cosas que hay en un hotel"
- **THEN** `pnpm content:check` falla e indica el día, el texto citado y el fichero

#### Scenario: Carga con una cita
- **WHEN** el desarrollador ejecuta `pnpm content:push` y un día no jugado está citado en el repositorio público
- **THEN** el comando falla con la misma indicación y no se carga ningún día

#### Scenario: Día ya jugado
- **WHEN** un test cita el enunciado y las respuestas de un día anterior al día de juego en curso
- **THEN** la validación no falla por esa cita

#### Scenario: Fichero nuevo sin commitear
- **WHEN** un cambio de OpenSpec recién creado y aún sin commitear cita una pregunta de un día no jugado
- **THEN** la validación falla por esa cita

#### Scenario: Cambio archivado
- **WHEN** un fichero de `openspec/changes/archive/` cita una pregunta de un día no jugado
- **THEN** la validación no falla por esa cita

### Requirement: Qué cuenta como cita de contenido no jugado
Cuenta como cita el enunciado de una pregunta, si tiene dos o más palabras, o una respuesta "Retro", "Vintage" o la Reliquia en un fichero que contiene también el enunciado de su pregunta. La comparación SHALL ignorar mayúsculas y tildes y contar solo palabras completas.

#### Scenario: Respuesta rara junto a su pregunta
- **WHEN** "Marsupiales" es una pregunta de un día no jugado con la respuesta "Numbat" como "Vintage", y un spec contiene "Marsupiales" y "Numbat"
- **THEN** la validación falla por "Numbat" en ese spec

#### Scenario: Enunciado de una sola palabra sin respuestas raras
- **WHEN** "Marsupiales" es una pregunta de un día no jugado y aparece en un fichero que no contiene ninguna de sus respuestas "Retro", "Vintage" ni la Reliquia
- **THEN** la validación no falla por ese fichero

#### Scenario: Palabra dentro de otra
- **WHEN** "Cesta" es una respuesta "Vintage" de un día no jugado y el fichero que cita su pregunta solo contiene "cestas"
- **THEN** no cuenta como cita de "Cesta"
