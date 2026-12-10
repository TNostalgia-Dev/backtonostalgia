# Spec Delta

## ADDED Requirements

### Requirement: Rareza de lo que se escribe primero
Una respuesta a la que se llega por algo que un jugador cualquiera escribiría primero, sea su forma principal o un alias, MUST NOT tener rareza "Vintage" ni ser la Reliquia. Si un alias es una palabra común, la rareza de su respuesta SHALL decidirse por esa forma común y no por la forma principal. Cada pregunta SHALL seguir teniendo exactamente una Reliquia.

#### Scenario: Personaje muy conocido
- **WHEN** "Mortadelo" es una respuesta de "Disfraces"
- **THEN** su rareza es "Lo de siempre", "De ayer" o "Retro", y la Reliquia de la pregunta es otra respuesta

#### Scenario: Alias común de una respuesta rara
- **WHEN** "Pantalla de la televisión" tiene el alias "Televisión" en "Cosas que son de cristal"
- **THEN** su rareza no es "Vintage", o "Televisión" deja de ser alias de esa respuesta

#### Scenario: Reliquia con un alias común
- **WHEN** la Reliquia de "Cosas que hay en un camping" es "Pulsera de acceso" y "Pulsera" sería uno de sus alias
- **THEN** "Pulsera" no es alias de la Reliquia: o se declara en otra respuesta que no es la Reliquia, o se elige otra Reliquia

#### Scenario: Respuesta rebuscada que sigue siendo rara
- **WHEN** "Ahuehuete" es una respuesta válida de "Árboles" que pocos escribirían
- **THEN** puede seguir siendo "Vintage"
