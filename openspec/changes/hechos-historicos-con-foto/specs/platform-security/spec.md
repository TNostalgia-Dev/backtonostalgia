# Spec Delta

## MODIFIED Requirements

### Requirement: Funciones permitidas con sesión
Un jugador con sesión (rol `authenticated`) SHALL poder ejecutar solo las funciones del juego que usa la app: `get_today`, `start_question`, `submit_answer`, `suggest_answer`, `finish_question`, `get_day_results`, `get_my_stats` y `delete_my_account`. MUST NOT poder ejecutar ninguna otra ni leer o modificar tablas directamente.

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
