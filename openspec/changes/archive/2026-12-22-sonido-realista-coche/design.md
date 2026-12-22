# Design

## Context

- `src/audio/engine.ts` crea un único `AudioContext` en `unlock()` (primera interacción), con un bus `GainNode` de efectos que el interruptor "Sonido" pone a 0. Solo sabe tocar listas de notas de oscilador (`EFFECTS` en `effects.ts`) con una envolvente fija: se disparan y ya no se pueden parar, y no hay ni ruido ni filtros.
- `PlayPage.tsx` (`warpNow`) llama a `playEffect('travel')` y a `runWarp(points, { onBrake, onImpact })` en el mismo instante. `runWarp` (`scene.ts`) encadena con temporizadores: arranque (`ACCEL_MS` 1600; el despegue empieza en `LIFT_START_MS` 1400), despegue (`LIFT_MS` 1000), carga (`CHARGE_MS` 500), viaje + disparo (`warpDuration(years)` menos lo anterior, de 500 a 3800 ms), destello (`FLASH_IN_MS` 90, aquí `onImpact`) y frenada (`BRAKE_MS` 1000). Con movimiento reducido `runWarp` vuelve al momento, pero `playEffect('travel')` suena igual.
- El escenario (`Starfield`, `NeonRoad`, `DeLorean`) vive en `Layout`: si el jugador sale de /jugar a mitad del salto, la animación sigue.
- `DeLorean.tsx` llama a `runHop(hopBrakeAt(w, h))` al pulsar el coche: sube `HOP_UP_MS` 1500 (gira en los últimos `HOP_ROLL_MS` 800), baja `HOP_DOWN_MS` 1100 frenando con los chorros desde `brakeAt` y traquetea `LAND_MS` 220. `runWarp` corta el vuelo con `landCar()` (vuelve al suelo en `HOP_CUT_MS` 200).
- Se descartaron las grabaciones: sin un plan de pago de ElevenLabs no hay sonidos con licencia comercial generados a medida, y el usuario prefirió ampliar la síntesis.

## Goals / Non-Goals

**Goals:**
- Que el sonido del salto dure y cambie como la animación, con el estallido en el destello, para cualquier número de años.
- Sonidos con cuerpo (motor, chorro, viento, estallido) hechos con ruido filtrado y osciladores modulados, no con bips.
- Una partitura (qué voz suena, cuándo y cómo) hecha de datos puros y fáciles de probar, separada del motor que la toca, como ya pasa con `EFFECTS`.
- Ninguna dependencia ni archivo nuevo.

**Non-Goals:**
- Panorámica según el lado del coche, Doppler o reverb.
- Control de volumen aparte del interruptor "Sonido".
- Cortar el sonido del salto al salir de /jugar: la animación sigue y el sonido con ella.

## Decisions

### 1. Capas sintetizadas: oscilador o ruido, filtro, trémolo y curvas

```ts
type Curve = readonly (readonly [t: number, value: number])[]; // t en s desde el inicio del sonido
interface Layer {
  source: 'noise' | 'sine' | 'square' | 'sawtooth' | 'triangle';
  at: number;               // s; empieza
  until: number;            // s; acaba
  gain: Curve;              // volumen de la capa (0-1), rampas lineales
  freq?: Curve;             // Hz del oscilador (no en ruido)
  filter?: { type: 'lowpass' | 'highpass' | 'bandpass'; q?: number; freq: Curve };
  tremolo?: { hz: number; depth: number }; // LFO que suma ±depth al volumen
}
```

El motor toca cada capa así: fuente (`OscillatorNode` o `AudioBufferSourceNode` en bucle sobre un buffer de ruido blanco de 2 s, creado una vez en `unlock`), luego `BiquadFilterNode` si lo pide, luego un `GainNode` con la curva y, si lo pide, un LFO (`OscillatorNode` → `GainNode(depth)` → `gain` de la capa). Una curva se programa con `setValueAtTime` en su primer punto y `linearRampToValueAtTime` en los siguientes.

*Alternativas:* Tone.js tiene todo esto, pero es mucho peso para dos sonidos. Las grabaciones están descartadas (ver Context).

### 2. Partitura pura en `src/audio/carSounds.ts`

`travelScore(years, reducedMotion): Layer[]` y `hopScore(brakeAt): Layer[]` calculan sus tiempos con las constantes exportadas de `scene.ts`. Si cambian los tiempos de la animación, cambia el sonido. Voces del viaje (t₁ = `warpDuration(years)`, el destello; t₂ = t₁ + `BRAKE_MS`):

| Voz | Cómo | Cuándo |
|---|---|---|
| motor | dos `sawtooth` desafinadas + `square` a media frecuencia, `lowpass`; tono 45 → 110 Hz en el arranque, → 160 Hz en el viaje y baja en la frenada | 0 → t₂ |
| propulsores | ruido `lowpass` grave (rugido) + ruido `bandpass` agudo (siseo) | `LIFT_START_MS` → fin de la carga |
| carga | `sawtooth` 60 → 120 Hz con trémolo rápido (~30 Hz, como la vibración) + zumbido de energía: dos `triangle` (×1 y ×1,01, laten entre sí) 55 → 220 Hz, `lowpass` 900, trémolo lento de 6 Hz. Sustituye al chisporroteo de ruido agudo, que al escucharlo sonaba a maracas | despegue → t₁ |
| túnel | ruido `bandpass` cuyo filtro sube de 400 a ~3000 Hz, Q≈1 | fin de la carga → t₂, cayendo en la frenada |
| estallido | `sine` 90 → 30 Hz (golpe) + ruido `lowpass` 4000 → 150 Hz que se apaga en ~1,5 s | t₁ |

Con `reducedMotion`, solo el estallido, en 0. Vuelo: propulsores fuertes al principio de la subida que se apagan como sus chorros, una ráfaga de túnel corta en la vuelta (`HOP_UP_MS − HOP_ROLL_MS` → `HOP_UP_MS`), propulsores otra vez desde `HOP_UP_MS + HOP_DOWN_MS · (1 − brakeAt)` y un golpe (`sine` 120 → 50 Hz + ruido `lowpass` corto) en `HOP_UP_MS + HOP_DOWN_MS`.

Las frecuencias y los volúmenes concretos se afinan escuchando (tarea con el navegador visible). Lo que fija el diseño es la estructura y los puntos de sincronía: el arranque en 0, el estallido en el destello y el final con la frenada o el aterrizaje.

*Alternativa descartada:* que `runWarp` avise de cada fase. Toca `scene.ts`, que no sabe nada de audio, y complica cortar las capas. Programar todo en el reloj de audio desde el principio queda sincronizado porque comparte las constantes. Los temporizadores de `runWarp` se retrasan unos ms y no se nota.

### 3. Un solo sonido del coche a la vez

`AudioEngine` gana `playCar(score: Layer[]): void`. Cada llamada:
1. apaga el sonido del coche anterior, si queda: rampa de su `GainNode` a 0 en `HOP_CUT_MS` y `stop()` de sus fuentes al acabar. Así el salto apaga el vuelo justo cuando `runWarp` corta el vuelo, sin cablear el corte desde `scene.ts`;
2. crea un `GainNode` para este sonido (a `CAR_VOLUME`) conectado al bus de efectos, para que el interruptor lo silencie todo incluso a mitad;
3. programa cada capa desde `currentTime`.

Sin `unlock` o con "Sonido" apagado, no hace nada, igual que `playEffect`. `useAudio()` expone `playCar`, que queda mudo sin proveedor (tests).

### 4. Conexión con el viaje y el vuelo

`travel` sale de `EFFECTS`. `PlayPage` llama a `playCar(travelScore(reveal.points, prefersReducedMotion()))` en `warpNow`, donde antes estaba `playEffect('travel')` (así se conserva "sin respuestas, sin sonido"). `DeLorean` llama a `playCar(hopScore(brakeAt))` justo antes de `runHop`, solo si el coche vuela (`flies`). Lee `playCar` de `useAudio()` mediante una ref para no rehacer el efecto del canvas.

### 5. Desbloqueo en captura (encontrado al probar en el navegador)

`AudioProvider` desbloqueaba el audio con manejadores de `window` en burbuja, y `DeLorean` escucha `pointerdown` en `document`, que se ejecuta antes. Si el primer toque del jugador era el coche, `playCar` llegaba antes de `unlock` y el vuelo no sonaba. Ahora el desbloqueo escucha en la fase de captura de `window`, la primera de todas. El test de `AudioProvider` comprueba que un manejador de `document` ya ve el audio desbloqueado.

### 6. Efectos de la interfaz como capas, con eco y transposición

Las notas planas (un oscilador y una envolvente fija) son lo que hace planos los efectos. `EFFECTS` pasa a ser `Record<EffectName, Layer[]>`, construido con ayudas que dan cuerpo a cada nota:
- `voice(freq, at, dur, type, vol)`: la nota doblada por una segunda voz desafinada unos cents, con ataque corto y caída (curva de volumen);
- `sparkle(at, dur)`: ruido `highpass` muy corto, el brillo del ataque;
- `echo` en la capa (0-1): cuánto manda a un eco común (`DelayNode` de ~0,14 s con realimentación ~0,3 y un `lowpass`), creado en `unlock` y conectado al bus de efectos.

Así hay un solo camino en el motor: `playEffect` toca capas igual que `playCar`, pero sin callar nada. El viejo `playNote` desaparece.

`playEffect(name, step = 0)` transpone el efecto `step` semitonos: multiplica por `2^(step/12)` las curvas de tono y de filtro. El parámetro `delay`, que nadie usaba, desaparece. Con eso:
- **Racha:** `QuestionStage` toca `accepted` con `step = min(aciertos previos de la pregunta, 12)`.
- **Destellos:** `StarReveal` avisa con `onStar(i)` por cada estrella normal que se enciende por su temporizador (no si `elapsed` salta a `Infinity` por Enter, Espacio o al recargar), y `PlayPage` toca `star` con `step` = el grado i de una escala pentatónica (0, 2, 4, 7, 9, 12…), hasta dos octavas.
- **Cuenta:** `QuestionStage` toca `count` cada vez que cambia el número durante la lectura y `go` al acabar, solo si en ese montaje vio la lectura (al recargar después no suena). Recuerda el último número tocado: en el navegador, el modo estricto de React repetía el efecto al montar y el 3 sonaba dos veces.
- **Destellos antes que la fanfarria:** en `StarReveal`, el efecto de los destellos va antes que el de la mejor rareza. Si se encienden en el mismo render, suenan en orden.

Rechazada, tictac, cierre, revelados y neón mantienen sus notas y su tono, ahora con `voice`. Las rarezas ganan brillo y eco cuanto más raras.

## Risks / Trade-offs

- [La síntesis no llega al realismo de una grabación] → capas con ruido y modulación, afinadas escuchando con el usuario. Si una voz no convence, se cambia solo su partitura.
- [Demasiados nodos a la vez en móviles] → el viaje usa unas 10 capas, menos de 25 nodos. Cada fuente se para al acabar su `until` y queda libre.
- [Volumen frente a los bips de la interfaz] → constante `CAR_VOLUME`, afinada escuchando.
- [Pestaña oculta: los temporizadores de `runWarp` se ralentizan y el reloj de audio no] → el sonido puede adelantarse a la animación en una pestaña oculta. Se acepta: no se ve.
- [Clics al empezar o acabar una capa] → toda curva de volumen empieza y acaba en 0.

## Migration Plan

Sin migración: es solo frontend. Para volver atrás basta revertir el commit.
