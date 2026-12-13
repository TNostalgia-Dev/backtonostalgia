<h1 align="center">Back to Nostalgia</h1>

<p align="center"><strong>Cuanto más rara, más atrás viajas.</strong></p>

<p align="center">
  <img src="docs/img/portada-movil.webp" alt="Portada del juego en el móvil: el letrero de neón Back to Nostalgia, el lema y el botón Jugar sobre una autopista retro" width="300">
</p>

<p align="center"><a href="https://backtonostalgia.vercel.app"><strong>▶ Jugar en backtonostalgia.vercel.app</strong></a></p>

Back to Nostalgia es un juego web diario de respuestas raras. Cada día hay un reto nuevo, igual para todos: tres preguntas y un minuto en cada una para escribir todas las respuestas que se te ocurran. Las respuestas obvias valen poco; las raras, mucho. Y cada punto te lleva un año atrás en el tiempo.

## Cómo se juega

1. **Lee la pregunta y escribe.** Tienes un minuto para dar tantas respuestas como puedas. Las repetidas y las que no valen no restan.
2. **Descubre su rareza.** Al cerrar la pregunta ves cuánto valía cada respuesta: "Lo de siempre" (1 punto), "De ayer" (2), "Retro" (3), "Vintage" (5) y, solo una por pregunta, la "Reliquia" (10).
3. **Viaja en el tiempo.** Al terminar, tus puntos se restan al año de hoy y viajas a ese año, con su estética y un hecho de la época.

El reto cambia cada día a las 09:00 (hora de Madrid) y se juega una vez al día.

## Características

- **Sin registro:** juegas al momento, sin nombre, email ni contraseña. Un código de cuenta opcional te deja seguir en otros dispositivos.
- **Pensado para el móvil:** se instala como una app (PWA) y sugiere respuestas mientras escribes.
- **Viaje por épocas:** cada década desde 1900, y el siglo XIX, tiene su propio aspecto en la pantalla final, con un hecho positivo de ese año y su foto.
- **Comparte sin destripar:** el resultado se copia como texto para el chat, sin revelar las respuestas.
- **Rachas y estadísticas,** y el porcentaje de jugadores que dio cada respuesta.
- **Ranking global** de hoy, de la semana, del mes y de siempre, para quien se pone un nombre.
- **Grupos de amigos** con su propio ranking y, una vez terminado el reto, las respuestas del día de los demás.
- **Privado por diseño:** sin publicidad, sin analítica de terceros y con los datos en la Unión Europea. Ver la [política de privacidad](https://backtonostalgia.vercel.app/privacidad).

## Hecho con

- **Frontend:** Vite, React, TypeScript y Tailwind CSS.
- **Backend:** Supabase (Postgres, Auth y una Edge Function). Toda la validación y la puntuación ocurren en la base de datos: las respuestas y su rareza nunca llegan al navegador.
- **Calidad:** Vitest, Testing Library, Playwright, pgTAP, ESLint, Prettier y SonarQube.
- **Despliegue:** Vercel y GitHub Actions.
- **Especificación:** [OpenSpec](openspec/specs/), con cada cambio archivado en [`openspec/changes/archive/`](openspec/changes/archive/).

## Arrancarlo en local

```sh
corepack enable pnpm
pnpm install
cp .env.example .env.local   # URL y clave pública de tu proyecto de Supabase
pnpm dev                     # http://localhost:5173
```

Necesitas Node.js 24 o superior y un proyecto de Supabase con las migraciones de `supabase/migrations/`. El contenido de los retos no está en este repositorio. Todo lo demás (comandos, tests, entornos, despliegue y contenido) está en [`docs/DESARROLLO.md`](docs/DESARROLLO.md).

## Fallos y seguridad

- **¿Algo no funciona o tienes una idea?** Escríbenos a [tnosltalgia.dev@gmail.com](mailto:tnosltalgia.dev@gmail.com).
- **¿Has encontrado una vulnerabilidad?** No la publiques: avísanos en privado como explica [`SECURITY.md`](SECURITY.md).

Este repositorio no acepta issues ni pull requests externos.

## Licencia y créditos

Copyright © 2026 Back to Nostalgia. **Todos los derechos reservados.** Puedes leer el código, pero no copiarlo, modificarlo ni distribuirlo sin permiso. Los detalles están en [`LICENSE`](LICENSE).

- Las fuentes Kanit y VT323 tienen la licencia SIL Open Font License.
- Las fotos de los hechos son de dominio público o con licencia libre; su autor, su licencia y el original están en la página de [créditos](https://backtonostalgia.vercel.app/creditos).
- Las dependencias conservan cada una su licencia.
