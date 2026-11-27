// Copia de public.bn_normalize (supabase/migrations/*_schema.sql). Ignora
// mayúsculas, tildes (aguda, grave, circunfleja) y diéresis, y los espacios al
// inicio, al final y repetidos. Conserva la ñ ("año" ≠ "ano").
//
// El servidor es quien decide si una respuesta es válida; el cliente solo usa
// esta función para detectar al instante las repetidas. Las dos versiones se
// prueban con la misma batería de casos (normalize.test.ts y
// supabase/tests/schema_test.sql).

const ACCENTED = 'ÁÀÂÄáàâäÉÈÊËéèêëÍÌÎÏíìîïÓÒÔÖóòôöÚÙÛÜúùûüÑ';
const PLAIN = 'aaaaaaaaeeeeeeeeiiiiiiiioooooooouuuuuuuuñ';

const TRANSLATION = new Map([...ACCENTED].map((char, i) => [char, PLAIN.charAt(i)]));

export function normalize(input: string): string {
  const translated = [...input].map((char) => TRANSLATION.get(char) ?? char).join('');
  return translated.toLowerCase().replace(/\s+/g, ' ').trim();
}
