# Spec Delta

## MODIFIED Requirements

### Requirement: Funciones permitidas con sesión
Un jugador con sesión (rol `authenticated`) SHALL poder ejecutar solo las funciones del juego que usa la app: `get_today`, `start_question`, `submit_answer`, `suggest_answer`, `finish_question`, `get_day_results`, `get_my_stats`, `delete_my_account`, `get_my_profile`, `set_username`, `clear_username` y `get_ranking`. MUST NOT poder ejecutar ninguna otra ni leer o modificar tablas directamente.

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

## ADDED Requirements

### Requirement: Nombre del ranking solo de la propia cuenta
Las funciones que eligen, cambian o quitan el nombre del ranking SHALL actuar solo sobre la cuenta de la sesión que las llama, sin aceptar el identificador de otro jugador. El servidor SHALL validar el formato, la unicidad y los reservados aunque la petición no llegue desde la web, SHALL descartar sin procesar los textos de más de 100 caracteres y MUST limitar los cambios a uno por minuto y cuenta.

#### Scenario: Nombre no válido enviado a la API
- **WHEN** un jugador con sesión llama directamente a la función de elegir nombre con "<script>"
- **THEN** recibe el resultado de nombre no válido y su nombre no cambia

#### Scenario: Cambios seguidos por la API
- **WHEN** un jugador con sesión pide dos cambios de nombre válidos en menos de un minuto
- **THEN** el segundo se rechaza por límite de frecuencia y el nombre es el del primero
