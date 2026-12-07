// Créditos de las fotos de los hechos del año (spec year-facts, "Créditos de
// las imágenes"; design.md, decisión 6): por década, cada foto con su año, el
// texto del hecho, el autor, la licencia enlazada y su original. Se lee de un
// fichero público, así que no necesita sesión.
import { useEffect, useState } from 'react';
import { Button } from '../components/Button';
import { CrtFrame } from '../components/CrtFrame';
import { Page } from '../components/Page';
import { LoadingStatus, SkeletonBlock } from '../components/Skeleton';
import { MIN_YEAR } from '../domain/yearTravel';
import { GameFailure } from '../game/gameApi';
import { useGameApi } from '../game/gameContext';
import type { ImageCredit } from '../game/types';

/** Décadas de los hechos, de la más reciente (2020) a la de MIN_YEAR (1800). */
const DECADES: readonly number[] = Array.from(
  { length: (2020 - MIN_YEAR) / 10 + 1 },
  (_, i) => 2020 - i * 10,
);

type Loaded =
  | { status: 'loading' }
  | { status: 'error'; message: string }
  | { status: 'ready'; credits: ImageCredit[] };

function decadeLabel(decade: number): string {
  return `${String(decade)}–${String(decade + 9)}`;
}

function Credit({ credit }: { credit: ImageCredit }) {
  return (
    <li className="border-line flex flex-col gap-1 border-b border-dashed pb-3 text-xl">
      <p>
        <strong className="font-display text-accent italic">{credit.year}</strong> {credit.text}
      </p>
      <p className="text-muted">
        {credit.author !== null && <>{credit.author} · </>}
        {credit.license_url === null ? (
          credit.license
        ) : (
          <a href={credit.license_url} target="_blank" rel="noreferrer" className="underline">
            {credit.license}
          </a>
        )}{' '}
        ·{' '}
        <a href={credit.page_url} target="_blank" rel="noreferrer" className="underline">
          Ver original
        </a>
      </p>
    </li>
  );
}

function CreditsSkeleton() {
  return (
    <LoadingStatus>
      <div className="flex flex-col gap-4">
        {Array.from({ length: 4 }, (_, i) => (
          <div key={i} className="flex flex-col gap-2">
            <SkeletonBlock className="h-6 w-4/5" />
            <SkeletonBlock className="h-5 w-1/2" />
          </div>
        ))}
      </div>
    </LoadingStatus>
  );
}

export function CreditsPage() {
  const api = useGameApi();
  const [decade, setDecade] = useState(DECADES[0] ?? 2020);
  const [loaded, setLoaded] = useState<Loaded>({ status: 'loading' });
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let active = true;
    api.getImageCredits(decade).then(
      (credits) => {
        if (active) setLoaded({ status: 'ready', credits });
      },
      (reason: unknown) => {
        if (active) {
          setLoaded({
            status: 'error',
            message:
              reason instanceof GameFailure
                ? reason.message
                : 'No se han podido cargar los créditos.',
          });
        }
      },
    );
    return () => {
      active = false;
    };
  }, [api, decade, attempt]);

  return (
    <Page title="Créditos">
      <CrtFrame className="flex flex-col gap-5">
        <p className="text-xl">
          Las fotos de los hechos del año son de dominio público o tienen una licencia libre. Aquí
          están su autor, su licencia y el original de cada una.
        </p>
        <label className="flex flex-col gap-1 text-xl">
          Década
          <select
            value={decade}
            onChange={(event) => {
              setLoaded({ status: 'loading' });
              setDecade(Number(event.target.value));
            }}
            className="border-line bg-bg text-ink self-start rounded-sm border px-3 py-1"
          >
            {DECADES.map((d) => (
              <option key={d} value={d}>
                {decadeLabel(d)}
              </option>
            ))}
          </select>
        </label>

        {loaded.status === 'loading' && <CreditsSkeleton />}
        {loaded.status === 'error' && (
          <>
            <p role="alert" className="text-danger">
              {loaded.message}
            </p>
            <Button
              className="self-start"
              onClick={() => {
                setLoaded({ status: 'loading' });
                setAttempt((n) => n + 1);
              }}
            >
              Reintentar
            </Button>
          </>
        )}
        {loaded.status === 'ready' &&
          (loaded.credits.length === 0 ? (
            <p className="text-muted text-xl">
              Los hechos de {decadeLabel(decade)} aún no tienen fotos.
            </p>
          ) : (
            <ul aria-label={`Fotos de ${decadeLabel(decade)}`} className="flex flex-col gap-3">
              {loaded.credits.map((credit, index) => (
                // Una misma imagen puede ilustrar dos hechos del mismo año.
                <Credit key={`${String(credit.year)}-${String(index)}`} credit={credit} />
              ))}
            </ul>
          ))}
      </CrtFrame>
    </Page>
  );
}
