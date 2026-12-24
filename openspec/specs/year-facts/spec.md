# year-facts Specification

## Purpose

Define los hechos históricos de cada año que se muestran al final del viaje en el tiempo: qué hechos se admiten, con qué imagen y licencia, cómo se revisan y publican y cómo se acredita a los autores de las imágenes.

## Requirements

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

### Requirement: Solo hechos positivos
Un hecho MUST NOT tratar de guerras, batallas, muertes, catástrofes, crímenes, atentados, epidemias ni política partidista. SHALL tratar de ciencia, tecnología, arte, música, cine, deporte o vida cotidiana. Los nacimientos de personas conocidas SHALL admitirse.

#### Scenario: Palabra de riesgo en el texto
- **WHEN** un hecho contiene "batalla", "muere", "guerra", "terremoto" u otra palabra de la lista de riesgo
- **THEN** la validación muestra un aviso con el año y el hecho, y la revisión decide si se publica

#### Scenario: Nacimiento de un artista
- **WHEN** un hecho de 1853 dice "Nace el pintor Vincent van Gogh"
- **THEN** el hecho es válido

### Requirement: Datos de cada hecho
Cada hecho SHALL tener:
- un texto en español de 1 a 200 caracteres;
- una categoría: `ciencia`, `tecnologia`, `arte`, `musica`, `cine`, `deporte` o `vida`;
- un ámbito: `espana`, `latinoamerica` o `internacional`;
- un enlace "Más información" `https://` al artículo concreto del tema.

Dentro de un año, ningún texto MUST repetirse una vez normalizado.

#### Scenario: Sin enlace
- **WHEN** un hecho no tiene enlace "Más información"
- **THEN** la validación falla e indica el año y el hecho

#### Scenario: Texto repetido en el mismo año
- **WHEN** dos hechos de 1992 solo se diferencian en mayúsculas o tildes
- **THEN** la validación falla e indica los dos hechos

### Requirement: Prioridad hispana orientativa
La validación SHALL mostrar un aviso, sin fallar, cuando en un año con al menos 10 hechos menos de un tercio sean de España o de Latinoamérica.

#### Scenario: Año poco hispano
- **WHEN** 1965 tiene 20 hechos y solo 4 son de España o de Latinoamérica
- **THEN** la validación muestra un aviso para 1965 y no falla

### Requirement: Licencias de las imágenes
La imagen de un hecho SHALL tener una de estas licencias: dominio público, CC0, CC BY o CC BY-SA. Una imagen con licencia CC BY o CC BY-SA SHALL tener autor y enlace a su página de origen. Toda imagen SHALL tener un texto alternativo en español. Las imágenes con cláusula NC o ND, o sin licencia conocida, MUST rechazarse.

#### Scenario: Imagen con cláusula no comercial
- **WHEN** la imagen candidata de un hecho tiene licencia CC BY-NC 2.0
- **THEN** se descarta y la búsqueda pasa a la siguiente fuente

#### Scenario: CC BY sin autor
- **WHEN** una imagen CC BY-SA 4.0 no tiene autor
- **THEN** la validación falla e indica el hecho

#### Scenario: Imagen sin texto alternativo
- **WHEN** la imagen de un hecho no tiene texto alternativo
- **THEN** la validación falla e indica el hecho

### Requirement: Búsqueda de imagen en cascada
Las herramientas de contenido SHALL buscar la imagen de cada hecho sin imagen en este orden, y quedarse con la primera candidata de licencia válida:
1. la imagen del tema en Wikidata;
2. Wikimedia Commons, con el tema o algo relacionado;
3. otros archivos de licencia abierta.

Si no hay ninguna, el hecho SHALL quedar sin imagen.

#### Scenario: El tema tiene imagen en Wikidata
- **WHEN** el tema del hecho tiene imagen en Wikidata con licencia CC BY-SA 3.0
- **THEN** esa imagen queda como candidata, con su autor, licencia y página de origen

#### Scenario: Ninguna fuente tiene imagen válida
- **WHEN** ninguna fuente devuelve una imagen de licencia válida para un hecho
- **THEN** el hecho queda sin imagen y la hoja de revisión lo marca como "Ilustración"

### Requirement: Imagen sin recortar
Al preparar una imagen para publicarla, el sistema SHALL reducir su tamaño y cambiar su formato, conservando la proporción original. MUST NOT recortarla ni modificar su contenido.

#### Scenario: Foto apaisada
- **WHEN** se prepara una foto de 3000 × 1500 píxeles
- **THEN** la imagen publicada mantiene la proporción 2:1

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

### Requirement: Hoja de revisión por tanda
Las herramientas de contenido SHALL ofrecer una hoja de revisión local para un rango de años. La hoja SHALL mostrar cada hecho con su texto, su enlace, su imagen candidata o la marca "Ilustración", su licencia y los avisos de validación. La persona que revisa SHALL poder aprobar o rechazar cada hecho, y la decisión SHALL quedar guardada en el fichero del año.

#### Scenario: Aprobar un hecho
- **WHEN** en la hoja de 1950–1959 se aprueba un hecho de 1953
- **THEN** el fichero de 1953 marca ese hecho como revisado

#### Scenario: Rechazar una imagen
- **WHEN** en la hoja se rechaza la imagen candidata de un hecho
- **THEN** el hecho queda sin imagen y pendiente de revisión, para buscar otra o usar la ilustración

### Requirement: Carga de los hechos
La carga de los hechos SHALL validar el contenido, publicar los hechos revisados con sus imágenes y quitar los que ya no están en el contenido. Ejecutarla dos veces con el mismo contenido SHALL dejar los mismos datos. Si la validación falla, MUST NOT publicar nada.

#### Scenario: Carga repetida
- **WHEN** se ejecuta la carga dos veces seguidas con el mismo contenido
- **THEN** los hechos y las imágenes publicados son los mismos y la segunda vez no se vuelve a subir ninguna imagen

#### Scenario: Contenido no válido
- **WHEN** se ejecuta la carga y un hecho tiene una licencia no admitida
- **THEN** la carga falla, indica el hecho y no publica ningún cambio

### Requirement: Créditos de las imágenes
El sistema SHALL ofrecer la página `/creditos`, enlazada desde el pie de página con el texto "Créditos". La página SHALL listar, por década, cada imagen publicada con:
- el año y el texto de su hecho;
- su autor;
- su licencia, enlazada a su texto;
- el enlace a su página de origen.

Las imágenes en dominio público o CC0 SHALL indicarlo en lugar del autor si no lo tienen.

#### Scenario: Abrir los créditos
- **WHEN** el jugador pulsa "Créditos" en el pie de página
- **THEN** ve la página de créditos con un selector de década y los créditos de la década seleccionada

#### Scenario: Crédito de una foto CC BY-SA
- **WHEN** el jugador elige los años 80 y un hecho de 1987 tiene una foto CC BY-SA 4.0
- **THEN** ve el autor, "CC BY-SA 4.0" enlazado al texto de la licencia y un enlace a la página de origen de la foto

#### Scenario: Créditos sin haber jugado
- **WHEN** un visitante que nunca ha jugado abre `/creditos`
- **THEN** ve los créditos sin que se cree ninguna identidad, porque se leen de un fichero público por década y no de una función de la base de datos

#### Scenario: Hecho con ilustración
- **WHEN** un hecho publicado no tiene imagen y se muestra con la ilustración propia
- **THEN** ese hecho no aparece en los créditos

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
