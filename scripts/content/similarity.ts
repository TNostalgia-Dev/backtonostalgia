// Comparaciones entre respuestas de una misma pregunta para la validación del
// contenido (cambio ampliar-respuestas-preguntas, design.md, decisiones 2 y 3).
// Trabajan sobre etiquetas ya normalizadas (normalize de src/domain).

/** true si `plural` es el plural de `singular`: +s, +es o -z → -ces. */
function isPluralOf(singular: string, plural: string): boolean {
  return (
    plural === `${singular}s` ||
    plural === `${singular}es` ||
    (singular.endsWith('z') && plural === `${singular.slice(0, -1)}ces`)
  );
}

/**
 * true si a y b son la misma respuesta en singular y en plural: mismas palabras
 * salvo al menos una que en una está en singular y en la otra en plural
 * ("moneda"/"monedas", "gafa de sol"/"gafas de sol", "lapiz"/"lapices").
 */
export function isSingularPluralPair(a: string, b: string): boolean {
  const wordsA = a.split(' ');
  const wordsB = b.split(' ');
  if (wordsA.length !== wordsB.length) {
    return false;
  }
  let differing = 0;
  for (const [i, wordA] of wordsA.entries()) {
    const wordB = wordsB[i] ?? '';
    if (wordA === wordB) {
      continue;
    }
    if (!isPluralOf(wordA, wordB) && !isPluralOf(wordB, wordA)) {
      return false;
    }
    differing++;
  }
  return differing > 0;
}

/** Distancia de Levenshtein (inserción, borrado y sustitución) por caracteres. */
export function editDistance(a: string, b: string): number {
  const source = [...a];
  const target = [...b];
  let previous = Array.from({ length: target.length + 1 }, (_, j) => j);
  for (const [i, charA] of source.entries()) {
    const current = [i + 1];
    for (const [j, charB] of target.entries()) {
      current.push(
        Math.min(
          (previous[j + 1] ?? 0) + 1,
          (current[j] ?? 0) + 1,
          (previous[j] ?? 0) + (charA === charB ? 0 : 1),
        ),
      );
    }
    previous = current;
  }
  return previous[target.length] ?? 0;
}

/** true si la última palabra acaba en -ces (posible plural de una palabra en -z). */
export function endsInCes(label: string): boolean {
  const last = label.split(' ').at(-1) ?? '';
  return last.length > 3 && last.endsWith('ces');
}
