# Spec Delta

## MODIFIED Requirements

### Requirement: Animación de viaje
El viaje SHALL hacerse por partes: el salto de cada pregunta descuenta del año sus puntos. Al pulsar "Viajar" tras la tercera pregunta, el sistema SHALL mostrar el último salto hasta el año de destino y una llegada con ese año y los años retrocedidos, y después la pantalla final. Si la tercera cerró sin respuestas, el botón dice "Ver resultados" y la llegada se muestra sin salto. Con `prefers-reduced-motion: reduce` SHALL pasar a la pantalla final sin animación.

#### Scenario: Fin del reto
- **WHEN** el reto es de 2026, las preguntas 1 y 2 sumaron 30 puntos, la tercera cerró con 15 y el jugador pulsa "Viajar"
- **THEN** ve el año descender de 1996 a 1981, la llegada a 1981 con "Has retrocedido 45 años" y después la pantalla final

#### Scenario: Movimiento reducido
- **WHEN** el jugador tiene activado `prefers-reduced-motion: reduce` y pulsa "Viajar" tras la tercera pregunta
- **THEN** llega a la pantalla final sin ver el salto ni la llegada
