# Design

## Context

- **Primera pantalla de la portada** (`HomePage.tsx`):
  - es un `div` con `min-h-[calc(100svh-var(--header-h,0px)-1.25rem)]`, en columna;
  - en él, un bloque `flex-1 justify-center` con el lema, la acción (`DayAction`, `LoadError` o el skeleton) y, con el reto completado, `NextChallenge`;
  - debajo, el enlace "Cómo se juega ↓".
  - Todo va centrado junto, así que la acción cambia de altura según lo que haya encima y debajo.
- **El coche** lo dibuja `DeLorean.tsx` en un canvas a pantalla completa, dentro de `.scene` (`position: fixed; inset: 0`). Su sitio de crucero lo calcula `carPose` (`car.ts`):
  - centro en `h · (HORIZON + (1 − HORIZON) · ROAD_SPOT)`, que es el 80,2 % del alto, con `HORIZON` = 0,64 y `ROAD_SPOT` = 0,45;
  - ancho `carWidth(w)` = `clamp(44px, 7vw, 84px)`, y alto ese ancho por `CAR_BOX.h / CAR_BOX.w` (0,68).
  - `h` y `w` salen de `canvas.clientHeight/clientWidth` en `resize()`, en los dos caminos: con movimiento y con movimiento reducido.
- **Alturas ya disponibles:** `useHeaderHeight` publica `--header-h` en `<html>`, y `useAppHeight`, `--app-h`.
- **Coche volador:** el toque sobre el contenido (texto o algo que pinte) nunca hace volar el coche (`overContent`). El botón ya está protegido.

Motivación: ver proposal.md. Requisitos: ver `specs/daily-challenge/spec.md`.

## Goals / Non-Goals

**Goals:**
- Una sola fuente de verdad para la posición del coche: la portada no repite `HORIZON`, `ROAD_SPOT` ni el `clamp` del ancho.
- Que el botón no dependa de lo que haya en el cielo: cambiar el texto (lema, cuenta atrás, aviso o error) no lo mueve.

**Non-Goals:**
- Mover el coche, cambiar su tamaño o su sitio de crucero.
- Cambiar otras pantallas (`/resultados` sigue con su cuenta atrás tal cual).
- Animar el cambio de lema a cuenta atrás.

## Decisions

### 1. El coche publica su caja de crucero en variables CSS

- Nueva función pura en `car.ts`:
  - `cruiseBox(w, h)` devuelve `{ top, bottom }` en px de la ventana: el centro de crucero ± la mitad del alto del coche.
  - Sin `jolt` ni `warp`: es el sitio en reposo.
  - `carPose` usa la misma `y` de carretera, extraída a una función compartida para que no diverjan.
- `resize()` de `DeLorean.tsx` escribe `--car-top` y `--car-bottom` en `document.documentElement`, en px, solo si `h > 0`, y las quita al desmontar.
- El traqueteo (≤ 1,5 px) y el vuelo al pulsar no cambian las variables. El hueco de 20 px entre coche y botón absorbe el traqueteo.
- **Alternativa descartada:** calcular la posición en CSS repitiendo las constantes (`80.2%` del alto + `0.34 · clamp(44px, 7vw, 84px)`). Duplica cifras del escenario, que cambian a menudo. Además, en iOS el alto de la capa `fixed` no coincide siempre con `svh` (ver el cambio teclado-ios-escenario). Con las variables, la portada usa exactamente los números con los que se dibuja el coche.

### 2. Primera pantalla en dos huecos anclados desde arriba

```
+-------------------------------+  <- top de la primera pantalla = --header-h + 1.25rem
|  CIELO  (alto fijo)           |     alto = --car-top - --header-h - 1.25rem
|    (1 parte de hueco)         |
|    texto                      |
|    (2 partes de hueco)        |
+-------------------------------+  <- --car-top
|  (hueco del coche)            |     margin-top del suelo = --car-bottom - --car-top
+-------------------------------+  <- --car-bottom
|  SUELO  (>= 20 px)            |
|         [ botón ]             |     centrado en el hueco que queda
|         (>= 20 px)            |
|         Como se juega v       |  pegado al borde inferior si cabe
+-------------------------------+
```

- El cielo tiene un **alto fijo** calculado y pone su contenido a un tercio de su hueco libre (espaciadores `flex-1` y `flex-[2]`), más cerca del letrero que del coche.
- El suelo empieza en `--car-bottom` y centra el botón entre el coche y "Cómo se juega", con 20px como mínimo a cada lado (`py-5`): con sitio, el botón se separa del coche; sin él, queda a 20px. Su alto solo depende de la ventana, no del estado, así que el botón está en el mismo sitio sea cual sea el texto del cielo.
- Se ancla desde arriba, y no desde abajo con `--app-h`, porque así en pantallas bajas el botón no se mueve: si el suelo no cabe, la primera pantalla crece (`min-h`) y "Cómo se juega" pasa bajo el pliegue. Anclado desde abajo, el suelo empujaría al cielo y el botón subiría sobre el coche.
- La referencia superior es la misma que ya usa la primera pantalla: `--header-h` y el margen de 1,25rem del contenido. Se calcula con la página arriba del todo, que es como se ve la primera pantalla.
- **Valores de reserva** (antes del primer `resize`, o en jsdom): `--car-top` 77svh y `--car-bottom` 83svh, para que la maquetación no colapse.
- Si el texto del cielo es más alto que su hueco (un error largo en una pantalla baja), el cielo usa `min-h` en lugar de `h` y crece. En ese caso extremo el botón baja, pero nunca sube sobre el coche.

### 3. Qué va en cada hueco

- `HomePage` calcula dos nodos en lugar de uno: `sky` (lema, `NextChallenge`, aviso de día sin reto o error) y `ground` (botón, skeleton o nada).
- `DayAction` se divide:
  - el caso `unavailable` deja de ser un `<p>` en el sitio del botón y pasa al cielo;
  - `LoadError` se separa en mensaje (cielo) y "Reintentar" (suelo).
- El lema es estático. Se ve durante la carga y en todos los estados salvo `done`, `unavailable` y error. Así la carga no tiene salto de maquetación salvo cuando el día ya está completado.
- `NextChallenge` se reutiliza tal cual. En el cielo se le da el tamaño del lema (`text-2xl sm:text-3xl`) para que la cuenta atrás tenga el peso del titular. Su `role="timer"` y su texto no cambian.

### 4. Texto solo en el cielo

- Debajo del coche solo van el botón y "Cómo se juega".
- Cualquier texto de estado va arriba: sobre la cuadrícula de la autopista, el VT323 pierde contraste. El botón lleva su degradado opaco y se lee igual.

## Risks / Trade-offs

- **[Pantalla baja, 375 × 667]** El coche acaba hacia y≈550 y quedan unos 117 px hasta el borde. Caben el hueco de 20 px y el botón de 48 px; "Cómo se juega" puede no caber. → Pasa bajo el pliegue (decisión 2), lo cubre el escenario "Pantalla baja" y se comprueba en el navegador.
- **[El 1,25rem del margen superior cambia en `Layout`]** El cielo calcularía mal su alto. → Es la misma constante que ya usa la primera pantalla. La comprobación en el navegador mide que el botón no solapa al coche.
- **[Variables globales en `<html>`]** Las escribe un componente de fondo. → Mismo patrón que `--header-h` y `--app-h`. Se quitan al desmontar y solo las lee la portada.
- **[Movimiento reducido]** El coche está aparcado en el mismo sitio de crucero y `resize` también se llama en ese camino, así que las variables existen igual.
- **[Al girar el móvil o redimensionar]** `resize` actualiza las variables en cada `resize` de la ventana, igual que el canvas.
