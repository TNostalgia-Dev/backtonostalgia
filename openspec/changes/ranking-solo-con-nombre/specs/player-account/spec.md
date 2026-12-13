## MODIFIED Requirements

### Requirement: Nombre en el ranking
Un jugador con identidad SHALL poder elegir desde "Tu cuenta", en la sección "Tu nombre en el ranking", un nombre para el ranking global. El nombre es opcional: sin él se juega igual, pero no se aparece en el ranking global ni se puede ver. Sin identidad, "Tu cuenta" MUST NOT ofrecer elegir nombre. Sin código de cuenta, la sección SHALL avisar de que perder el navegador supone perder también el nombre.

#### Scenario: Elegir nombre
- **WHEN** un jugador sin nombre escribe "Lucía" y pulsa "Guardar nombre"
- **THEN** ve "Tu nombre en el ranking es Lucía." y aparece así en el ranking global

#### Scenario: Explicación sin nombre
- **WHEN** un jugador con identidad y sin nombre abre "Tu cuenta"
- **THEN** ve en "Tu nombre en el ranking" el texto "Elige un nombre para aparecer en el ranking y poder verlo. Sin nombre juegas igual."

#### Scenario: Sin identidad
- **WHEN** una persona sin identidad guardada abre "Tu cuenta"
- **THEN** no ve la sección "Tu nombre en el ranking"

#### Scenario: Aviso sin código
- **WHEN** un jugador sin código de cuenta abre "Tu nombre en el ranking"
- **THEN** ve el aviso de que, si pierde este navegador sin haber creado un código de cuenta, pierde también su nombre

## ADDED Requirements

### Requirement: Retirada de nombres ofensivos
Un administrador SHALL poder retirar un nombre del ranking global indicando el nombre. El jugador que lo tenga SHALL quedarse sin nombre y conservar su identidad, código, racha, estadísticas, partidas y grupos. El nombre SHALL quedar bloqueado: nadie MUST poder ponérselo después. La retirada MUST NOT estar disponible para los jugadores.

#### Scenario: Retirar un nombre en uso
- **WHEN** un administrador retira el nombre "Insulto99", que tiene un jugador
- **THEN** ese jugador, al abrir "Tu cuenta", ve que no tiene nombre y puede elegir otro, y conserva su racha y sus estadísticas

#### Scenario: Volver a ponerse un nombre bloqueado
- **WHEN** el jugador al que se le retiró "Insulto99" intenta guardar "insulto99"
- **THEN** ve "Ese nombre no está disponible. Elige otro." y sigue sin nombre

#### Scenario: Variantes de un nombre bloqueado
- **WHEN** otro jugador intenta guardar "Ínsulto.99" o "insulto_99"
- **THEN** ve "Ese nombre no está disponible. Elige otro." y su nombre no cambia

#### Scenario: Bloquear un nombre que nadie usa
- **WHEN** un administrador retira un nombre que no tiene ningún jugador
- **THEN** el nombre queda bloqueado igualmente y no cambia el nombre de ningún jugador

#### Scenario: Retirar un nombre en producción
- **WHEN** el administrador lanza la retirada contra producción sin confirmarlo expresamente
- **THEN** la herramienta se niega y no cambia nada
