// Recuadro "Qué pasaba en AAAA" de la pantalla final (spec time-travel-results,
// "Hecho del año"; design.md, decisión 10): el hecho de la partida con su
// imagen, o con la ilustración de su categoría si no tiene o no carga. Nunca
// muestra el autor ni la licencia: están en /creditos. Va en cristal, como la
// lista de la partida (design.md de resultados-vivos, decisión 7). Va en la
// primera pantalla: si falta alto, solo encoge la imagen (min-h-0 en cada
// nivel), y el título y el texto se leen enteros.
import { useState } from 'react';
import { FactIllustration } from './FactIllustration';
import { useGameApi } from './gameContext';
import type { YearFact as Fact } from './types';

export function YearFact({ fact }: { fact: Fact }) {
  const api = useGameApi();
  const [broken, setBroken] = useState(false);
  const image = broken ? null : fact.image;

  return (
    <section className="stage-card flex min-h-0 flex-col gap-3 text-left">
      <h2 className="font-display text-xl font-extrabold tracking-wide uppercase italic">
        Qué pasaba en {fact.year}
      </h2>
      <figure className="flex min-h-0 flex-col gap-3">
        {/* El hueco tiene la proporción de la imagen: la página no salta al cargarla. */}
        <div
          className="relative max-h-[28rem] min-h-0 w-full"
          style={{
            aspectRatio:
              image === null ? '16 / 9' : `${String(image.width)} / ${String(image.height)}`,
          }}
        >
          {image === null ? (
            <FactIllustration
              category={fact.category}
              className="border-line absolute inset-0 h-full w-full rounded-sm border"
            />
          ) : (
            <img
              src={api.factImageUrl(image.path)}
              alt={image.alt}
              width={image.width}
              height={image.height}
              decoding="async"
              style={{ aspectRatio: `${String(image.width)} / ${String(image.height)}` }}
              className="absolute inset-0 h-full w-full rounded-sm object-contain"
              onError={() => {
                setBroken(true);
              }}
            />
          )}
        </div>
        <figcaption className="text-lg sm:text-xl">
          {fact.text}{' '}
          <a
            href={fact.more_info}
            target="_blank"
            rel="noreferrer"
            className="text-muted whitespace-nowrap underline"
          >
            Más información
          </a>
        </figcaption>
      </figure>
    </section>
  );
}
