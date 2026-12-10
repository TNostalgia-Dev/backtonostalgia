# Proposal

## Why

La sugerencia de autocompletado propone a veces respuestas que no tienen nada que ver con lo que el jugador quería decir: "tienda" → "Agenda", "comida" → "Gomina", "maleta" → "Paleta de albañil", "viento" → "Asientos" o "paquete" → "Raqueta de tenis". El jugador escribió una palabra válida en castellano que no está en la lista, y el juego le contesta con otra que no se parece en significado: parece un error del juego. Pasó en el aeropuerto del 6 de diciembre, y en el contenido del 8 al 27 hay al menos once casos parecidos.

Casi todos tienen la misma forma: cambia la primera letra, o la palabra tiene 6 o 7 letras y se admiten dos cambios. Sobre el contenido real del 8 al 27, una regla más estricta quita 10 de las 11 sugerencias absurdas conocidas y conserva el 99,4 % de las erratas que no tocan la primera letra.

## What Changes

- `suggest_answer` solo sugiere una forma que empiece por la misma letra que el texto enviado, salvo que el texto tenga 7 caracteres o más.
- La distancia de edición admitida pasa a ser 1 hasta 7 caracteres y 2 a partir de 8. Antes era 1 hasta 5 y 2 a partir de 6.
- La compleción de prefijo, de 1 a 3 letras que faltan al final, no cambia: ya exige que coincida el principio.
- El aviso de formas casi iguales del validador usa el mismo umbral nuevo, porque señala justo los pares en que la sugerencia podría confundirse. Con el umbral nuevo, las parejas de respuestas avisadas bajan de 3375 a unas 1710.
- La sonda de respuestas obvias del repositorio de contenido (`generador/sonda.js`) copia la regla nueva.

## Capabilities

### New Capabilities

(ninguna)

### Modified Capabilities

- `answer-input`:
  - nuevo requisito "Umbral de parecido de la sugerencia", que fija cuándo un texto se parece mucho a una forma: primera letra y distancia según la longitud;
  - "Avisos de revisión del contenido" pasa a usar ese umbral para las formas casi iguales;
  - "Sugerencia de autocompletado" no cambia: sigue diciendo "se parece mucho", y ahora el umbral lo define el requisito nuevo.

## Impact

- **Base de datos:** nueva migración que redefine `public.suggest_answer`, con la misma firma y los mismos permisos. Hay que aplicarla en dev y en prod.
- **Tests:** `supabase/tests/suggest_answer_test.sql` y `supabase/tests/answer_aliases_test.sql`, con los casos de umbral nuevos y los absurdos que dejan de sugerirse.
- **Validador:** `scripts/content/similarity.ts` (`nearDistance`, `nearPairs`) y sus tests; `scripts/content/schema.ts` solo si cambia el texto del aviso.
- **Repositorio de contenido:** `generador/sonda.js`.
- **Dependencia:** el cambio `avisos-por-pareja-de-respuestas` agrupa estos mismos avisos y parte del umbral nuevo, así que este cambio se aplica y se archiva antes.
- Sin cambios en el cliente: sigue llamando a `suggest_answer` igual.
