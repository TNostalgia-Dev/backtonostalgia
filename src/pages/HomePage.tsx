import { useMusic } from '../audio/audioContext';
import { ButtonLink } from '../components/Button';
import { CrtFrame } from '../components/CrtFrame';
import { Page } from '../components/Page';
import { TIER_INFO, TIERS } from '../domain/tiers';

export function HomePage() {
  useMusic();
  return (
    <Page title="El reto de hoy" documentTitle="Inicio" hideTitle>
      <CrtFrame className="flex flex-col gap-5">
        <p className="text-2xl">
          3 preguntas. 3 segundos para leer cada una y 1 minuto para responder. Escribe todas las
          respuestas que se te ocurran: cuanto más raras, más puntos.
        </p>
        <p className="text-2xl">
          Cada punto te lleva <strong className="text-accent-2">un año atrás</strong> en el tiempo.
        </p>
        <ul className="grid grid-cols-1 gap-1 text-xl sm:grid-cols-2" aria-label="Rarezas">
          {TIERS.map((tier) => (
            <li
              key={tier}
              className="border-line flex justify-between gap-4 border-b border-dashed"
            >
              <span>
                {TIER_INFO[tier].emoji} {TIER_INFO[tier].label}
              </span>
              <span className="text-muted">
                {TIER_INFO[tier].points} {TIER_INFO[tier].points === 1 ? 'punto' : 'puntos'}
              </span>
            </li>
          ))}
        </ul>
        <ButtonLink to="/jugar" state={{ autostart: true }} className="self-start">
          Jugar
        </ButtonLink>
      </CrtFrame>
    </Page>
  );
}
