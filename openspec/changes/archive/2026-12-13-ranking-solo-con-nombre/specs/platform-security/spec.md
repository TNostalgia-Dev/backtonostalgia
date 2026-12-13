## MODIFIED Requirements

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

## ADDED Requirements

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
