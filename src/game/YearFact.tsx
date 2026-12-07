// Recuadro "Qué pasaba en AAAA" de la pantalla final (spec time-travel-results,
// "Hecho del año"; design.md, decisión 10): el hecho de la partida con su
// imagen, o con la ilustración de su categoría si no tiene o no carga. Nunca
// muestra el autor ni la licencia: están en /creditos.
import { useState } from 'react';
import { CrtFrame } from '../components/CrtFrame';
import { FactIllustration } from './FactIllustration';
import { useGameApi } from './gameContext';
import type { YearFact as Fact } from './types';

export function YearFact({ fact }: { fact: Fact }) {
  const api = useGameApi();
  const [broken, setBroken] = useState(false);
  const image = broken ? null : fact.image;

  return (
    <CrtFrame className="flex flex-col gap-3">
      <h2 className="font-display text-xl font-extrabold tracking-wide uppercase italic">
        Qué pasaba en {fact.year}
      </h2>
      <figure className="flex flex-col gap-3">
        {image === null ? (
          <FactIllustration
            category={fact.category}
            className="border-line aspect-video w-full rounded-sm border"
          />
        ) : (
          <img
            src={api.factImageUrl(image.path)}
            alt={image.alt}
            width={image.width}
            height={image.height}
            loading="lazy"
            decoding="async"
            style={{ aspectRatio: `${String(image.width)} / ${String(image.height)}` }}
            className="border-line bg-surface mx-auto h-auto max-h-[28rem] w-auto max-w-full rounded-sm border object-contain"
            onError={() => {
              setBroken(true);
            }}
          />
        )}
        <figcaption className="text-xl">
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
    </CrtFrame>
  );
}
