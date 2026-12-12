# Spec Delta

## MODIFIED Requirements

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

## ADDED Requirements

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
