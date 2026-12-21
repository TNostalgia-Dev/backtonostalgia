# Tasks

## 1. Colores de rareza

- [x] 1.1 En `src/index.css`, poner `--color-tier-siempre: #f7ecff` y `--color-tier-ayer: #39ff88`, y ajustar el comentario de la escala (ya no va "de la estrella tenue de lo común": ahora sigue los colores de los emojis al compartir). Verificar con `pnpm test` y `pnpm build` en verde.
- [x] 1.2 En `DESIGN.md`, añadir `neon-green: '#39ff88'` a `colors` en el frontmatter y reescribir la entrada "Escala de estrellas": Neon Lilac Ink a 5px ("Lo de siempre"), Neon Green a 6px ("De ayer"), y el resto igual. Verificar que `grep -n "Faded Lavender a 5px" DESIGN.md` ya no encuentra nada.

## 2. Comprobación en el navegador

- [x] 2.1 Con playwright-cli contra `pnpm dev` (http://localhost:5173), abrir `/`. En la lista con `aria-label="Rarezas"`, la estrella de `li[data-tier="ayer"]` debe tener el color calculado `rgb(57, 255, 136)` y la de `li[data-tier="siempre"]` `rgb(247, 236, 255)`. Retro, Vintage y Reliquia conservan sus colores. Guardar una captura de la lista como prueba.
