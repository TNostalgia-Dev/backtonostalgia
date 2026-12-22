# Spec Delta

## MODIFIED Requirements

### Requirement: Dock de respuesta
Durante el periodo de respuesta, la pantalla SHALL mostrar abajo un dock de una sola fila con un anillo con los segundos que quedan, el campo "Tu respuesta" y el botón de enviar, y debajo una barra que se vacía con el tiempo. El enunciado MUST seguir visible encima del dock. Con el teclado en pantalla abierto, la pantalla de juego SHALL ocupar justo la parte visible, con el dock pegado encima del teclado desde el primer foco y sin que el jugador tenga que desplazar la pantalla.

#### Scenario: Responder en escritorio
- **WHEN** acaba la lectura en una ventana de 1280 px de ancho
- **THEN** el jugador ve en una fila el anillo con 60, el campo con el foco y el botón de enviar, y la barra de tiempo llena

#### Scenario: Teclado abierto en el móvil
- **WHEN** el jugador responde en una pantalla de 360 × 640 px con el teclado en pantalla abierto
- **THEN** el enunciado y el dock siguen visibles a la vez, sin solaparse

#### Scenario: Primer foco con el navegador desplazando la vista
- **WHEN** el jugador toca por primera vez el campo "Tu respuesta" y el navegador, al abrir el teclado, desplaza la parte visible de la página
- **THEN** la pantalla de juego sigue a la parte visible: el HUD queda arriba y el dock justo encima del teclado, sin hueco vacío debajo
