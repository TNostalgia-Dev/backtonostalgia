# Spec Delta

## MODIFIED Requirements

### Requirement: Rango de años de los hechos
Los hechos SHALL pertenecer a un año entre 1800 y 2026, ambos incluidos. Cada año de ese rango SHALL tener al menos un hecho publicado. El mínimo editorial es de 10 hechos publicados por año: la validación SHALL mostrar un aviso, sin fallar, con los años que tengan menos. Ningún año SHALL tener más de 25 hechos.

#### Scenario: Año fuera del rango
- **WHEN** el contenido incluye un hecho de 1799
- **THEN** la validación falla e indica el año

#### Scenario: Año sin hechos
- **WHEN** se valida el contenido completo y 1823 no tiene ningún hecho publicable
- **THEN** la validación falla e indica 1823

#### Scenario: Demasiados hechos en un año
- **WHEN** el fichero de 1987 contiene 26 hechos
- **THEN** la validación falla e indica 1987

#### Scenario: Año por debajo del mínimo editorial
- **WHEN** 1841 tiene 7 hechos
- **THEN** la validación muestra un aviso que incluye 1841 y no falla

#### Scenario: Año con el mínimo editorial
- **WHEN** todos los años tienen 10 hechos o más
- **THEN** la validación no muestra el aviso de pocos hechos

### Requirement: Revisión antes de publicar
Un hecho SHALL publicarse solo si ha sido revisado, por una persona en la hoja de revisión o por el agente que prepara el contenido. El agente SHALL aprobar un hecho solo si ha comprobado, para ese hecho:
- el dato y el año en la fuente;
- que el enlace "Más información" existe y trata del tema;
- que ha mirado la imagen y corresponde al hecho;
- que la licencia es válida.

Cambiar el texto, el enlace o la imagen de un hecho revisado SHALL devolverlo a pendiente de revisión.

#### Scenario: Hecho sin revisar
- **WHEN** se carga el contenido y un hecho de 1955 está pendiente de revisión
- **THEN** ese hecho no se publica y la carga lo indica

#### Scenario: Cambiar la imagen de un hecho revisado
- **WHEN** se cambia la imagen de un hecho ya revisado
- **THEN** vuelve a estar pendiente de revisión

#### Scenario: Aprobación del agente
- **WHEN** el agente aprueba los hechos de 1953 que han pasado sus comprobaciones
- **THEN** el fichero de 1953 marca esos hechos como revisados y los demás siguen pendientes

#### Scenario: Enlace roto
- **WHEN** el enlace "Más información" de un hecho no existe
- **THEN** el agente no lo aprueba hasta corregir el enlace

## ADDED Requirements

### Requirement: Imagen correspondiente al hecho
La imagen de un hecho SHALL mostrar lo que el hecho cuenta. Se elige la primera opción disponible de esta lista:
1. una foto del momento o del objeto del hecho;
2. la obra de la que trata;
3. la persona protagonista, solo si el hecho trata de esa persona;
4. si no hay ninguna, la ilustración de la categoría.

La imagen MUST NOT mostrar otro objeto, otro lugar ni otra época.

#### Scenario: Inauguración de una línea de tren
- **WHEN** el hecho es la primera línea de alta velocidad de 1992 y la candidata es un tren de un modelo posterior
- **THEN** se rechaza y se busca una foto del tren o de la línea de esa época

#### Scenario: Estreno de una obra
- **WHEN** el hecho es el estreno de una ópera y hay foto de su cartel o de su partitura original
- **THEN** se prefiere esa imagen a un retrato del compositor

#### Scenario: Nacimiento de una persona
- **WHEN** el hecho es el nacimiento de una pintora conocida
- **THEN** un retrato de esa pintora corresponde al hecho

#### Scenario: Sin imagen que corresponda
- **WHEN** ninguna imagen de licencia válida muestra lo que cuenta el hecho
- **THEN** el hecho se publica con la ilustración de la categoría

### Requirement: Comprobación de enlaces e imágenes
Las herramientas de contenido SHALL comprobar, para un rango de años, que cada enlace "Más información" responde y no es una página de desambiguación. Para cada año SHALL generar una hoja local con la miniatura de la imagen de cada hecho, su id y su texto, para mirar las imágenes antes de aprobarlas.

#### Scenario: Enlace a una página de desambiguación
- **WHEN** un hecho de 1901 enlaza a una página de desambiguación de Wikipedia
- **THEN** la comprobación lo indica con el año y el hecho

#### Scenario: Enlace que no existe
- **WHEN** el enlace "Más información" de un hecho responde 404
- **THEN** la comprobación falla e indica el hecho

#### Scenario: Hoja de miniaturas
- **WHEN** se comprueba 1985
- **THEN** se genera una hoja con una miniatura por cada hecho con imagen, rotulada con su id, y una marca "Ilustración" para los que no tienen
