// Almacén de los hechos en Supabase (bucket year-facts y funciones content_*)
// para publishFacts: lo usan pnpm content:facts:push y la preparación de los
// e2e. Necesita un cliente con la clave secreta. Los errores se lanzan.
import type { SupabaseClient } from '@supabase/supabase-js';
import type { Database } from '../../src/api/database.types.ts';
import type { FactsStore } from './publish.ts';

export const FACTS_BUCKET = 'year-facts';
const CREDITS_DIR = 'credits';

export function supabaseFactsStore(supabase: SupabaseClient<Database>): FactsStore {
  const bucket = supabase.storage.from(FACTS_BUCKET);
  return {
    async listImages(year) {
      const { data, error } = await bucket.list(String(year), { limit: 1000 });
      if (error)
        throw new Error(`No se pueden listar las imágenes de ${String(year)}: ${error.message}`);
      return data
        .filter((item) => item.name.endsWith('.webp'))
        .map((item) => `${String(year)}/${item.name}`);
    },
    async uploadImage(imagePath, data) {
      const { error } = await bucket.upload(imagePath, data, {
        contentType: 'image/webp',
        cacheControl: '31536000',
        upsert: false,
      });
      if (error) throw new Error(`No se puede subir ${imagePath}: ${error.message}`);
    },
    async removeImages(paths) {
      const { error } = await bucket.remove(paths);
      if (error) throw new Error(`No se pueden borrar ${paths.join(', ')}: ${error.message}`);
    },
    async upsertYear(year, facts) {
      const { data, error } = await supabase.rpc('content_upsert_year_facts', {
        p_year: year,
        p_facts: facts as never,
      });
      if (error) throw new Error(`${String(year)}: ${error.message}`);
      return data as { changed: number; deleted: number };
    },
    async imageCredits(decade) {
      const { data, error } = await supabase.rpc('content_image_credits', { p_decade: decade });
      if (error) throw new Error(`Créditos de ${String(decade)}: ${error.message}`);
      return data as unknown[];
    },
    async readCredits(decade) {
      const name = `${String(decade)}.json`;
      const { data: found, error: listError } = await bucket.list(CREDITS_DIR, { search: name });
      if (listError) throw new Error(`No se pueden listar los créditos: ${listError.message}`);
      if (!found.some((item) => item.name === name)) return null;
      const { data, error } = await bucket.download(`${CREDITS_DIR}/${name}`);
      if (error) throw new Error(`No se puede leer ${CREDITS_DIR}/${name}: ${error.message}`);
      return data.text();
    },
    async writeCredits(decade, json) {
      const creditsPath = `${CREDITS_DIR}/${String(decade)}.json`;
      const { error } = await bucket.upload(creditsPath, Buffer.from(json, 'utf8'), {
        contentType: 'application/json',
        // Cambian con cada carga: caché corta, a diferencia de las imágenes.
        cacheControl: '300',
        upsert: true,
      });
      if (error) throw new Error(`No se puede subir ${creditsPath}: ${error.message}`);
    },
  };
}
