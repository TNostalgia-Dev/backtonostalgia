# Spec Delta

## ADDED Requirements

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
