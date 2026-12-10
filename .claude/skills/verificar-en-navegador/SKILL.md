---
name: verificar-en-navegador
description: Verifica en el navegador, con playwright-cli, el comportamiento de un cambio de Back to Nostalgia en la app de desarrollo (pnpm dev, http://localhost:5173, Supabase dev). Úsala siempre que una tarea de OpenSpec (o el usuario) pida comprobar algo en el navegador, antes de marcar esa tarea como hecha y en lugar de pedir al usuario que lo pruebe a mano.
---

# Verificar en el navegador

Las comprobaciones en el navegador de las tareas de OpenSpec las hace Claude, no el usuario. Se usa `playwright-cli` (skill `playwright-cli`) contra la app de desarrollo: `pnpm dev` en `http://localhost:5173`, que apunta a Supabase dev según `.env.local`. No hace falta Docker.

## 1. Preparar

- Comprueba que la app responde: `Invoke-WebRequest http://localhost:5173/ -UseBasicParsing` (o `curl -s -o /dev/null -w "%{http_code}" http://localhost:5173/`).
- Si no responde, arranca `pnpm dev` **en segundo plano** (`run_in_background`) y espera a que responda. Si la has arrancado tú, páralo al terminar; si ya estaba en marcha, déjalo.

## 2. Comprobar

- Abre una sesión con nombre por cambio: `playwright-cli -s=<cambio> open http://localhost:5173/`. Sin `--persistent`, cada `open` es un **jugador anónimo nuevo**, con el reto de hoy sin empezar. Para otro jugador desde cero, `close` y `open` otra vez.
- Recorre cada comprobación de la tarea como lo haría el jugador: `snapshot`, `click <ref>`, `fill`, `press`, `goto`, `go-back`. Busca textos con `find`.
- Comprueba el resultado con datos, no a ojo:
  - la ruta: `eval "location.pathname"`;
  - los encabezados y textos esperados en el `snapshot` o con `find`;
  - los errores: `console error`.
- Las esperas de la partida (3 s de lectura, el minuto de cada pregunta, el salto de 2 a 5,5 s) son reales y no hay botón "Terminar": la pregunta se cierra al acabar el minuto. Si una comprobación depende de tiempos (la lectura, los últimos 10 s, el revelado), recórrela en un solo script con `run-code --filename=<script.js>`: cada llamada suelta a `playwright-cli` tarda más de un segundo y se come la lectura.
- Si una comprobación visual importa (tema, maquetación), guarda una captura en el scratchpad (`screenshot --filename=<ruta absoluta>`) y mírala con Read.

### Límites (Supabase dev es compartido)

- Solo se juega como jugador anónimo desde la interfaz. **Nunca** cargues contenido (`content:push`), ejecutes migraciones ni llames a RPC de administración contra dev.
- No uses "Borrar mis datos" ni vincules emails reales salvo que la tarea lo pida expresamente.
- Si la app no apunta a Supabase dev (por ejemplo, a prod), para y avisa. Puedes comprobarlo en la consola del navegador o preguntando al usuario, sin leer ni mostrar claves.
- Los estados que dependen de la hora del servidor (la gracia de 15 minutos tras las 09:00, el cambio de día, un día sin reto) no se pueden provocar en el navegador. Di que quedan cubiertos por los tests unitarios o de base de datos que los prueban, y nómbralos.

## 3. Cerrar

- `playwright-cli -s=<cambio> close`.
- Marca la tarea como hecha solo si **todas** sus comprobaciones han pasado.
- En el resumen, enumera cada comprobación con su resultado y su evidencia (ruta, texto encontrado, captura), y lo que no se pudo verificar y por qué.
- Si algo falla, no marques la tarea: informa del fallo con lo observado.
