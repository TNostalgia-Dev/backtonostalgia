# Proposal

## Why

Al volver a la portada tras completar el reto, el jugador solo ve "Ver tus resultados". Para saber cuándo hay un reto nuevo tiene que entrar en Resultados, que es la única pantalla con la cuenta atrás. Si la portada muestra también ese tiempo, el jugador sabe cuándo volver sin tener que entrar en otra pantalla.

## What Changes

- Con el reto de hoy completado, la portada muestra debajo de la tarjeta de reglas una tarjeta "El próximo reto empieza en …" con la cuenta atrás, igual que la de Resultados (mismo texto, formato y estilo).
- Cuando la cuenta atrás llega a 0 en la portada, la portada vuelve a consultar el estado del día. Si ya hay reto nuevo, aparece "Jugar" en lugar de "Ver tus resultados" y la tarjeta de la cuenta atrás desaparece.
- La cuenta atrás de Resultados no cambia: al llegar a 0 sigue mostrando "¡Ya hay un reto nuevo!" con "Jugar" hacia la portada.
- Fuera del alcance: el aviso de los días sin reto sigue mostrando la fecha y la hora del siguiente reto, sin cuenta atrás.

## Capabilities

### New Capabilities

_(ninguna)_

### Modified Capabilities

- `daily-challenge`: se añade el requisito de que la portada, con el reto de hoy completado, muestre la cuenta atrás hasta el siguiente reto y, al llegar a 0, se actualice para ofrecer "Jugar".

## Impact

- `src/pages/ResultsPage.tsx`: la cuenta atrás (`NextChallenge`) pasa a un componente compartido.
- `src/pages/HomePage.tsx`: conserva la hora del siguiente reto y el desfase del reloj del servidor, que ya llegan en `getToday()`, pinta la tarjeta y vuelve a consultar al llegar a 0.
- Tests: `src/pages/HomePage.test.tsx` (tests nuevos) y `src/pages/ResultsPage.test.tsx` (deben seguir pasando sin cambios).
- No cambian la API, el servidor ni las dependencias.
