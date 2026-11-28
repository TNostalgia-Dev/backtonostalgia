# Tasks

## 1. Base del proyecto y calidad

- [x] 1.1 Crear la app con Vite + React + TypeScript (pnpm) y verificar que `pnpm build` genera `dist/`
- [x] 1.2 Añadir Tailwind CSS v4 con el plugin de Vite y verificar que una clase de utilidad se aplica en `pnpm dev`
- [x] 1.3 Configurar ESLint (flat config, typescript-eslint, react-hooks) y Prettier, con los scripts `lint`, `typecheck`, `format` y `format:check`, y verificar que los cuatro pasan en limpio
- [x] 1.4 Configurar Vitest + Testing Library + jsdom con cobertura `lcov` y un test de humo, y verificar que `pnpm test:coverage` genera `coverage/lcov.info`
- [x] 1.5 Crear un workflow por comprobación en `.github/workflows/` (`format`, `lint`, `test`, `build`, `sonarqube`), y verificar que la sintaxis del YAML es válida y que los comandos de cada job pasan en local
- [x] 1.6 Crear `docker-compose.sonar.yml`, `sonar-project.properties` y `scripts/sonar-setup.sh` (quality gate), y verificar que un análisis local termina con el quality gate en verde
- [x] 1.7 Escribir `README.md` con los requisitos, los comandos y el flujo de OpenSpec, y verificar que los comandos documentados funcionan tal cual

## 2. Supabase: entornos y esquema

- [x] 2.1 Crear los proyectos de Supabase dev y prod en `eu-central-1`, activar el inicio de sesión anónimo y verificar la región en el panel
- [x] 2.2 Inicializar el Supabase CLI (`supabase init`) y verificar que `supabase start` levanta la base de datos local
- [x] 2.3 Migración del esquema (`days`, `questions`, `answers`, `plays`, `question_attempts`, `submissions`, enum `tier`, `tier_points`, `bn_normalize`), con tests pgTAP de las restricciones (una Reliquia por pregunta, respuestas únicas tras normalizar)
- [x] 2.4 Políticas RLS sin acceso directo a `answers` y verificar con pgTAP que `anon`/`authenticated` no pueden leer `answers` ni preguntas futuras
- [x] 2.5 Generar los tipos de TypeScript (`supabase gen types`) en `src/api/database.types.ts` y verificar que `pnpm typecheck` pasa

## 3. Lógica de juego en la base de datos

- [x] 3.1 `current_challenge_date()` con tests pgTAP para antes y después de las 09:00 y para los cambios de horario de verano
- [x] 3.2 `get_today()` (estado del día y de la partida, cierre perezoso de intentos caducados), con tests pgTAP
- [x] 3.3 `start_question()` (lectura de 3 s, respuesta de 60 s, margen de 15 min tras el cambio de día, una partida por día), con tests pgTAP
- [x] 3.4 `submit_answer()` (ventana de tiempo con 2 s de tolerancia, validación normalizada, repetidos, sin devolver la rareza), con tests pgTAP para cada caso de rechazo
- [x] 3.5 `suggest_answer()` con `fuzzystrmatch` (umbrales según la longitud, compleción de prefijo, excluir las ya dadas, una sola sugerencia, límite de frecuencia), con tests pgTAP
- [x] 3.6 `finish_question()` (revelado: niveles, puntos y Reliquia) y cálculo de `total_points` al cerrar la tercera pregunta, con tests pgTAP
- [x] 3.7 `get_day_results()` (desglose y porcentajes por respuesta) y `get_my_stats()` (rachas y estadísticas), con tests pgTAP
- [x] 3.8 `delete_my_account()` con test pgTAP que comprueba el borrado en cascada

## 4. Contenido

- [x] 4.1 Esquema `zod` del contenido diario y validador `pnpm content:check`, con tests unitarios para el contenido válido y para cada regla rota
- [x] 4.2 Generar el contenido de los primeros 30 días (90 preguntas, mezcla de preguntas generales y de nostalgia, ≥25 respuestas por pregunta con rareza) y verificar que `pnpm content:check` pasa
- [x] 4.3 Script `pnpm content:push --env dev|prod` (upsert idempotente) y verificar que dos ejecuciones seguidas dejan los mismos datos
- [x] 4.4 Generar `src/content/years.json` (1850–2026, 1–3 curiosidades por año con fuente) y un test que comprueba que no falta ningún año

## 5. Frontend base y estilo retro

- [x] 5.1 Rutas, layout, pie con enlace a Privacidad y página 404, con tests de navegación
- [x] 5.2 Sistema visual retro (tipografías autoalojadas, paleta, botones, campo de texto, marco CRT) y logo SVG; verificar con `playwright-cli` que la interfaz se ve bien en 360 px y en escritorio
- [x] 5.3 Dominio puro en `src/domain/` (`tiers`, `normalize` con la misma batería de casos que SQL, `yearTravel`, `eraForYear`), con tests unitarios al 100 %
- [x] 5.4 Temas por época (14 temas por variables CSS) y verificar en capturas que cada tema se aplica con `data-era`

## 6. Cuenta del jugador

- [x] 6.1 Inicio de sesión anónimo automático y persistencia de la sesión, con test que comprueba que una segunda carga reutiliza la misma identidad
- [x] 6.2 Pantalla "Tu cuenta": vincular email, iniciar sesión en otro dispositivo (con aviso de pérdida del progreso anónimo) y plantillas de email en español; verificar el flujo con el buzón local de Supabase (Inbucket)
- [x] 6.3 "Borrar mis datos" con confirmación, y test que comprueba la vuelta al estado de primera visita

## 7. Pantalla de juego

- [x] 7.1 `useGameMachine` (inicio, lectura, respuesta, revelado, siguiente, viaje) con tests del reducer
- [x] 7.2 Cuenta atrás sincronizada con el desfase del servidor y aviso en los últimos 10 s, con tests que usan relojes simulados
- [x] 7.3 Campo de respuesta: enviar con Enter, aviso de inválida, "Ya la tienes", lista de aceptadas sin rareza, con tests de componentes
- [x] 7.4 Sugerencia de autocompletado (debounce de 200 ms, cancelación, aceptar con toque o Tab), con tests de componentes
- [x] 7.5 Botón "Terminar" y reanudación tras recargar en mitad de una pregunta, verificados con Playwright

## 8. Revelado y viaje en el tiempo

- [x] 8.1 Revelado por pregunta (nivel, puntos, Reliquia destacada o mostrada), con tests de componentes
- [x] 8.2 Animación del contador de años y paso a la pantalla final, respetando `prefers-reduced-motion`, verificada con Playwright
- [x] 8.3 Pantalla final con el tema de época, las curiosidades del año, el desglose, el límite de 1850 y la cuenta atrás al siguiente reto, con tests de componentes

## 9. Progreso y compartir

- [x] 9.1 Pantalla de estadísticas con rachas y recuento por rareza, con tests de componentes
- [x] 9.2 Porcentajes por respuesta (marcados como provisionales) en el resumen, con tests de componentes
- [x] 9.3 `shareText` (emojis por rareza, fila vacía, sin spoilers) con tests unitarios, y botón Compartir con Web Share API o portapapeles como alternativa

## 10. Audio

- [x] 10.1 `audio/engine.ts` (AudioContext diferido, buses de efectos y música, reanudar en el primer gesto), con tests unitarios sobre un AudioContext simulado
- [ ] 10.2 Efectos (aceptada, rechazada, tic final, cierre, revelado por nivel, Reliquia, viaje), integrados en el juego y verificados a oído
- [x] 10.3 Música chiptune en inicio y resultados, controles separados guardados en `localStorage`, con tests de persistencia

## 11. Privacidad (RGPD)

- [x] 11.1 Página `/privacidad` con todos los apartados exigidos por el spec y verificar que está enlazada desde todas las pantallas
- [x] 11.2 Test de Playwright que comprueba que todas las peticiones de red van al dominio propio o a Supabase

## 12. PWA y despliegue

- [x] 12.1 `vite-plugin-pwa` (manifiesto, iconos, sin cachear las RPC) y verificar en Lighthouse que la app es instalable
- [x] 12.2 Proyecto de Vercel con *previews* → dev y `main` → prod, con variables de entorno, y verificar que un PR genera un *preview* funcional
- [ ] 12.3 Aplicar las migraciones y el contenido a prod y verificar una partida completa en producción

## 13. Integración final

- [x] 13.1 Test E2E de Playwright con un día completo (3 preguntas, revelados, viaje, compartir, volver y ver resultados) contra Supabase local, integrado en CI
- [x] 13.2 Quality gate de SonarQube en verde sobre `main` y CI completa en verde

## Workflow follow-up

- Revisar a mano `years.json` y el contenido de los 30 días antes del lanzamiento.
- Archivar el cambio (`/opsx:archive`) cuando el MVP esté en producción.
