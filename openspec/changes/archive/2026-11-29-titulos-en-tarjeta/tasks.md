# Tasks

## 1. Título en tarjeta

- [x] 1.1 En `src/components/Page.tsx`, con el título visible, envolver el `<h1>` en un `CrtFrame` con `flex flex-col items-center text-center`, y cambiar `self-start pr-2` del `<h1>` por `px-2`. Con `hideTitle`, dejar el `<h1>` `sr-only` sin tarjeta. Verificar con `pnpm typecheck` y `pnpm lint`.
- [x] 1.2 Añadir en `src/components/components.test.tsx` tests de `Page`: con título visible, el `h1` está dentro de un elemento con la clase `crt` que no contiene nada más; con `hideTitle`, el `h1` tiene `sr-only` y no hay ningún elemento `crt` en la página. Verificar que pasan con `pnpm test` junto a los tests existentes que buscan títulos por rol (`App.test.tsx`, `ResultsPage.test.tsx`, `StatsPage.test.tsx`).
- [x] 1.3 Actualizar `DESIGN.md`: en Layout, el título visible va en su propio panel centrado, separado 24 px de los paneles de contenido; en Typography (Display), que se centra dentro de ese panel. Verificar releyendo que ninguna frase sigue describiendo el título suelto o alineado a la izquierda.

## 2. Verificación en el navegador

- [x] 2.1 Con `pnpm dev` y playwright-cli (skill verificar-en-navegador), en escritorio: abrir `/privacidad`, `/cuenta` y `/estadisticas` con un jugador que haya terminado un reto, y una ruta inexistente como `/no-existe` → en cada una se ve arriba un panel de neón que solo contiene el encabezado ("Privacidad", "Tu cuenta", "Estadísticas", "Página no encontrada") centrado, con el degradado completo en el texto, y debajo el contenido como antes (el texto de la política alineado a la izquierda).
- [x] 2.2 Con playwright-cli a 360 px de ancho: abrir `/privacidad` y `/no-existe` → el título se ve entero dentro de su panel, centrado, sin scroll horizontal ni la cursiva de la última letra recortada.
- [x] 2.3 Con playwright-cli: abrir `/` → no hay panel de título y el primer panel va bajo el rótulo; con un jugador nuevo (almacenamiento del navegador borrado), abrir `/estadisticas` → solo se ve el panel "Aún no hay estadísticas", sin panel de título, y la pestaña dice "Estadísticas · Back to Nostalgia". Los títulos de error de Resultados y Jugar no se pueden provocar de forma fiable en la app de desarrollo: quedan cubiertos por el test de `Page` de la tarea 1.2.

## 3. Integración

- [x] 3.1 Ejecutar `pnpm lint`, `pnpm typecheck`, `pnpm test` y `pnpm build`, y comprobar que todo pasa.
