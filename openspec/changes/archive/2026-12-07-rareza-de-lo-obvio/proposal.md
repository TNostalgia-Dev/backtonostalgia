# Proposal

## Why

Algunas respuestas que cualquiera escribe entre las primeras valen como "Vintage" (5 puntos) o como Reliquia (10 puntos). Las rarezas se asignaron antes de que entraran los alias y las respuestas obvias, y ahora no cuadran:

- **Reliquias conocidas:** Mortadelo en Disfraces, Carbón dulce en Dulces navideños, Capitán Calzoncillos en Superhéroes, Bakalao en Géneros musicales.
- **Alias comunes que llevan a una rareza alta:** "Pulsera" da la Reliquia "Pulsera de acceso" en el camping; "Televisión" da "Pantalla de la televisión", que es Vintage, en Cosas que son de cristal.

Del 8 al 27 de diciembre, las listas `obvias` llegan a 13 Reliquias y a 96 respuestas Vintage. La Reliquia debería ser un hallazgo, no lo primero que se le ocurre a cualquiera.

## What Changes

- **Regla:** lo que un jugador cualquiera escribiría primero no puede ser "Vintage" ni Reliquia. Si un alias es una palabra común, la rareza de su respuesta se decide por esa forma común.
- **Aviso del generador:** el generador del repositorio de contenido avisa, al generar un día, de las entradas de `obvias` que llegan a una respuesta "Vintage" o Reliquia.
- **Revisión de los días que aún no se han jugado,** con dos salidas para cada aviso:
  - si la entrada es de verdad de lo primero que se escribe, se sube la rareza de su respuesta, o se le quita el alias común si no la representa bien;
  - si la entrada era relleno de la lista, se quita de `obvias`.

  Cuando sale la Reliquia, se elige otra con gracia, porque cada pregunta lleva exactamente una.
- Los días revisados se cargan en dev y, con el visto bueno del usuario, en prod antes de las 09:00 de cada día.

## Capabilities

### New Capabilities

(ninguna)

### Modified Capabilities

- `daily-content`: nuevo requisito "Rareza de lo que se escribe primero". "Rareza por popularidad estimada" no cambia su texto; el requisito nuevo lo concreta para las respuestas obvias y los alias comunes.

## Impact

- **Repositorio de contenido** (`backtonostalgia-contenido`):
  - `generador/lib.js`: aviso de rareza y sus tests;
  - `generador/README.md`;
  - los scripts y JSON de los días que aún no se han jugado.
- **Supabase dev y prod:** `content:push` de esos días.
- **Este repositorio:** solo la spec. El validador (`content:check`) no conoce las listas `obvias`, que no se escriben en el JSON, así que el aviso vive en el generador.
- **Plazo:** un día ya jugado no se puede cambiar. Lo que no esté revisado antes de las 09:00 de su día se queda como está. El caso del día 8 (Pulsera → "Pulsera de acceso") solo puede corregirse antes de las 09:00 del 8 de diciembre.
