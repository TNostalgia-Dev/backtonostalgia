# Tasks

## 1. Alinear los controles al borde derecho

- [x] 1.1 En `src/layout/Layout.tsx`, quitar `mx-auto` y `max-w-4xl` del contenedor de `AudioControls` en la cabecera, manteniendo `w-full justify-end` y el padding (`px-4 sm:px-6`, `pt/pb`); verificar que `npm run typecheck`, `npm run lint` y `npm test` pasan
- [x] 1.2 Comprobar en el navegador que a 1600 px de ancho los controles quedan junto al borde derecho de la ventana y que a 360 px siguen arriba a la derecha sin desbordar (escenarios de la spec `game-audio`)
