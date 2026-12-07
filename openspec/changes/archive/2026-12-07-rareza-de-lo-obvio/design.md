# Design

## Context

- **Generador** (`generador/lib.js` del repositorio de contenido): construye cada pregunta a partir de bloques por rareza (`siempre`, `ayer`, `retro`, `vintage`) y del campo `reliquia`, y desde el 8 de diciembre exige que todas las entradas de `obvias` sean formas de la pregunta.
- **Sonda** (`generador/sonda.js`): dice si cada entrada puntúa, pero no a qué rareza llega.
- **Cifras de hoy:** del 8 al 27 de diciembre, las entradas de `obvias` llegan a 489 respuestas "Lo de siempre", 1364 "De ayer", 982 "Retro", 96 "Vintage" y 13 Reliquias.
- **Listas `obvias` mezcladas:** se escribieron a ciegas, pero algunas llevan relleno de cola larga ("Ahuehuete", "Galio", "Jumpstyle") para cubrir variantes. Un aviso no basta para decidir: hay que separar lo que de verdad se escribe primero de ese relleno.

## Goals / Non-Goals

**Goals:**

- Que ninguna respuesta de las que se escriben primero valga como Vintage o como Reliquia en los días que aún no se han jugado.
- Que el generador lo avise siempre, para los días que se escriban después.

**Non-Goals:**

- **Cambiar los días ya jugados.** `content_upsert_day` no los reescribe, y no se debe.
- **Reajustar todas las rarezas de "Retro" a "De ayer"** según su popularidad. La regla solo pone un suelo: nada de lo obvio por encima de "Retro".
- **Medir la popularidad con datos reales de los jugadores.** Las respuestas aceptadas están en `submissions`, pero con pocos jugadores no hay muestra fiable; queda para más adelante.

## Decisions

### 1. Aviso en el generador, no error

`question()` calcula qué entradas de `obvias` llegan a una respuesta `vintage` o `reliquia`, y `writeDay` las imprime tras la línea de la pregunta: `revisar rareza: Mortadelo (reliquia), Televisión → Pantalla de la televisión (vintage)`. `sonda.js` añade la rareza en sus líneas OK.

**Alternativa descartada:** hacer fallar la generación. Obligaría a sacar de `obvias` el relleno legítimo solo para que pase, y a veces la decisión correcta es mantener la rareza.

### 2. Criterio de la revisión, por cada aviso

1. **Respuesta concreta muy conocida** (Mortadelo, Bakalao, Carbón dulce): sube a "Retro" o "De ayer". Si era la Reliquia, se elige otra respuesta de la pregunta que sea poco habitual y tenga gracia (spec "Rareza por popularidad estimada").
2. **Alias común que lleva a una respuesta rara** ("Pulsera" → "Pulsera de acceso", "Televisión" → "Pantalla de la televisión"):
   - si el alias describe bien la respuesta, la respuesta sube de rareza;
   - si no, el alias pasa a otra respuesta o a una nueva de rareza adecuada. Por ejemplo, una respuesta "Pulsera" en "Retro", o "Televisión" como respuesta propia.
3. **Relleno de cola larga en `obvias`** ("Ahuehuete", "Galio"): se quita de `obvias`; la respuesta y su rareza no cambian.

Cada pregunta mantiene una sola Reliquia, y el validador lo comprueba.

### 3. Orden por fecha y por bloques

Se revisa por fecha, empezando por el primer día que aún no se ha jugado, en los mismos bloques que el cambio anterior: hasta el 12, del 13 al 19 y del 20 al 27. Cada bloque se carga en prod antes de las 09:00 de su primer día. Lo que no llegue a tiempo se queda como está.

## Risks / Trade-offs

- **Cambiar la Reliquia de un día** cambia su valor y el texto de los resultados. → Solo días aún no jugados; la Reliquia nueva sale de la misma pregunta y se comprueba con `check-day.sh`.
- **Criterio subjetivo** sobre qué es "lo primero que se escribe". → El aviso acota la revisión a 109 casos, y cada decisión queda visible en el diff del script del día. En el commit se resume qué subió de rareza y qué salió de `obvias`.
- **El día 8 se juega antes de que este cambio pueda aplicarse.** → Si se quiere corregir "Pulsera" en el día 8, tiene que hacerse antes de las 09:00 del 8 de diciembre, fuera de este cambio y con visto bueno para prod.
