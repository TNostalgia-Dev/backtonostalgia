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

/**
 * Distancia de edición máxima para considerar dos formas casi iguales: la
 * misma que usa suggest_answer (≤1 hasta 7 caracteres, ≤2 a partir de 8),
 * con la longitud de la más corta, para señalar justo los pares en que la
 * sugerencia podría confundirse (spec answer-input, Umbral de parecido de la
 * sugerencia).
 */
export function nearDistance(a: string, b: string): number {
  return Math.min([...a].length, [...b].length) <= 7 ? 1 : 2;
}

/**
 * true si dos formas distintas son casi iguales: distancia de edición dentro
 * de nearDistance y, si la más corta tiene menos de 7 caracteres, la misma
 * primera letra (la sugerencia no cruza la primera letra en textos cortos).
 */
export function isNearPair(a: string, b: string): boolean {
  const shortest = Math.min([...a].length, [...b].length);
  if (shortest < 7 && [...a][0] !== [...b][0]) {
    return false;
  }
  const distance = editDistance(a, b);
  return distance > 0 && distance <= nearDistance(a, b);
}

/** Cadenas que salen de borrar hasta `depth` caracteres de `text` (incluida ella). */
function deletionVariants(text: string, depth: number): Set<string> {
  const all = new Set([text]);
  let frontier = [text];
  for (let level = 0; level < depth; level++) {
    const next: string[] = [];
    for (const current of frontier) {
      const chars = [...current];
      for (let i = 0; i < chars.length; i++) {
        const variant = chars.slice(0, i).join('') + chars.slice(i + 1).join('');
        if (!all.has(variant)) {
          all.add(variant);
          next.push(variant);
        }
      }
    }
    frontier = next;
  }
  return all;
}

/**
 * Pares [i, j] (i < j) de claves casi iguales según isNearPair. En lugar de comparar todos los pares (con miles de formas
 * serían decenas de millones), indexa las variantes con 1 o 2 borrados: dos
 * cadenas a distancia ≤ k comparten siempre una variante con ≤ k borrados.
 */
export function nearPairs(keys: readonly string[]): [number, number][] {
  const index = new Map<string, number[]>();
  keys.forEach((key, i) => {
    for (const variant of deletionVariants(key, [...key].length <= 7 ? 1 : 2)) {
      const bucket = index.get(variant);
      if (bucket === undefined) {
        index.set(variant, [i]);
      } else if (bucket.at(-1) !== i) {
        bucket.push(i);
      }
    }
  });
  const seen = new Set<string>();
  const pairs: [number, number][] = [];
  for (const bucket of index.values()) {
    for (let x = 0; x < bucket.length; x++) {
      for (let y = x + 1; y < bucket.length; y++) {
        const i = bucket[x] ?? 0;
        const j = bucket[y] ?? 0;
        const id = `${String(i)},${String(j)}`;
        if (seen.has(id)) {
          continue;
        }
        seen.add(id);
        if (isNearPair(keys[i] ?? '', keys[j] ?? '')) {
          pairs.push([i, j]);
        }
      }
    }
  }
  return pairs.sort((p, q) => p[0] - q[0] || p[1] - q[1]);
}

/**
 * Claves de una palabra: ella misma y sus posibles singulares ("meses" → "mes",
 * "monedas" → "moneda", "luces" → "luz"). Un singular y su plural comparten
 * siempre una clave.
 */
function pluralKeys(word: string): string[] {
  const keys = new Set([word, word.replace(/s$/, ''), word.replace(/es$/, '')]);
  if (word.endsWith('ces')) {
    keys.add(`${word.slice(0, -3)}z`);
  }
  return [...keys];
}

/**
 * Pares [i, j] (i < j) de claves que son la misma respuesta en singular y en
 * plural (isSingularPluralPair). Agrupa por las combinaciones de claves de sus palabras
 * y solo compara dentro de cada grupo.
 */
export function singularPluralPairs(keys: readonly string[]): [number, number][] {
  const groups = new Map<string, number[]>();
  keys.forEach((key, i) => {
    let combos = [''];
    for (const word of key.split(' ')) {
      combos = combos.flatMap((prefix) =>
        pluralKeys(word).map((stem) => (prefix === '' ? stem : `${prefix} ${stem}`)),
      );
    }
    for (const combo of new Set(combos)) {
      const group = groups.get(combo);
      if (group === undefined) {
        groups.set(combo, [i]);
      } else {
        group.push(i);
      }
    }
  });
  const seen = new Set<string>();
  const pairs: [number, number][] = [];
  for (const group of groups.values()) {
    for (let x = 0; x < group.length; x++) {
      for (let y = x + 1; y < group.length; y++) {
        const i = group[x] ?? 0;
        const j = group[y] ?? 0;
        const id = `${String(i)},${String(j)}`;
        if (!seen.has(id) && isSingularPluralPair(keys[i] ?? '', keys[j] ?? '')) {
          seen.add(id);
          pairs.push([i, j]);
        }
      }
    }
  }
  return pairs.sort((p, q) => p[0] - q[0] || p[1] - q[1]);
}
