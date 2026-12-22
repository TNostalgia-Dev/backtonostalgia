# Proposal

## Why

En la primera pantalla de la portada, el lema y el botón se centran juntos en el hueco que queda bajo el letrero. Por eso dejan mucho cielo vacío arriba y el botón pisa el horizonte, justo encima del coche. Además, con el reto completado se añade la cuenta atrás y el bloque crece: el botón cambia de sitio según el estado del día y se acerca aún más al coche. Queremos que el coche sea el centro de la escena, que la acción quede en la zona del pulgar y siempre en el mismo sitio, y que quien ya ha jugado vea primero lo que le importa: cuándo empieza el siguiente reto.

## What Changes

- **Dos huecos en la primera pantalla:**
  - **Cielo:** el texto, centrado entre el letrero y el coche.
  - **Suelo:** la acción principal, justo debajo del coche, siempre en el mismo sitio.
  - El coche queda entre los dos. Debajo del coche solo va el botón, nunca texto, porque sobre la cuadrícula de la autopista el texto no se lee bien.
- **Qué va en cada hueco según el estado del día:**

  | Estado | Cielo | Suelo |
  |---|---|---|
  | Sin identidad, sin empezar | el lema | "Jugar" |
  | Cargando | el lema | skeleton del botón |
  | A medias | el lema | "Seguir jugando" |
  | Completado | "El próximo reto empieza en" y el tiempo | "Ver tus resultados" |
  | Sin reto hoy | el aviso con la fecha y hora del siguiente | nada |
  | Error | el mensaje de error | "Reintentar" |

- **BREAKING (spec):** con el reto completado, la cuenta atrás **sustituye** al lema "3 temas · 1 minuto por tema / cuanto más rara la respuesta, más atrás viajas", en lugar de ir debajo del botón. Las reglas siguen en "Cómo se juega", al hacer scroll.
- "Cómo se juega ↓" sigue pegado al borde inferior, debajo del botón. En pantallas bajas, donde no cabe bajo el botón, pasa por debajo del pliegue y el botón no se mueve.
- El coche publica dónde está su caja en crucero para que la portada coloque el botón justo debajo con la misma referencia, sin repetir las cifras del escenario.

## Capabilities

### New Capabilities
(ninguna)

### Modified Capabilities
- `daily-challenge`:
  - cambia "Inicio de la partida desde la portada": el lema solo se ve en la primera pantalla si el reto no está completado;
  - cambia "Cuenta atrás en la portada tras completar el reto": la cuenta atrás va en el sitio del lema, encima del coche, y no debajo del botón;
  - se añade "Distribución de la primera pantalla de la portada": texto encima del coche, acción debajo, en el mismo sitio en todos los estados.

## Impact

- `src/pages/HomePage.tsx`: la primera pantalla pasa a dos huecos (cielo y suelo); `DayAction` se separa en lo que va en cada uno.
- `src/game/NextChallenge.tsx`: sin cambios de lógica; solo puede necesitar una clase para su tamaño en la portada.
- `src/layout/DeLorean.tsx`: al redimensionar, escribe en `<html>` dónde empieza y acaba el coche en crucero (`--car-top`, `--car-bottom`).
- `src/layout/car.ts`: una función pura que da esa caja a partir de `w` y `h`.
- `DESIGN.md`: la sección de la portada y el coche.
- Tests: `HomePage.test.tsx`, `car.test.ts` y `DeLorean.test.tsx`.
- Sin cambios en la API, la base de datos ni las dependencias.
