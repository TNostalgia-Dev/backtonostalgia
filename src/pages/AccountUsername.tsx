// "Tu nombre en el ranking" dentro de "Tu cuenta" (spec player-account; cambio
// ranking-global, design.md, decisión 5): elegir, cambiar y quitar el nombre.
import { useEffect, useState, type FormEvent } from 'react';
import type { Player } from '../auth/authApi';
import { Button } from '../components/Button';
import { CrtFrame } from '../components/CrtFrame';
import { SkeletonBlock } from '../components/Skeleton';
import { TextInput } from '../components/TextInput';
import { checkName, nameMessage } from '../domain/username';
import { GameFailure } from '../game/gameApi';
import { useGameApi } from '../game/gameContext';

type Profile =
  | { status: 'loading' }
  | { status: 'error'; message: string }
  | { status: 'ready'; username: string | null };

function failureMessage(reason: unknown): string {
  return reason instanceof GameFailure
    ? reason.message
    : 'No se ha podido completar. Inténtalo de nuevo.';
}

function RemoveName({ onRemoved }: { onRemoved: () => void }) {
  const api = useGameApi();
  const [confirming, setConfirming] = useState(false);
  const [removing, setRemoving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleRemove() {
    setRemoving(true);
    setError(null);
    try {
      const result = await api.clearUsername();
      if (result.status === 'ok') {
        onRemoved();
        return;
      }
      setError(nameMessage(result.status));
    } catch (reason) {
      setError(failureMessage(reason));
    }
    setRemoving(false);
  }

  if (!confirming) {
    return (
      <Button
        variant="secondary"
        className="self-start"
        onClick={() => {
          setConfirming(true);
        }}
      >
        Quitar mi nombre
      </Button>
    );
  }

  return (
    <div
      role="alertdialog"
      aria-labelledby="remove-name-title"
      aria-describedby="remove-name-text"
      className="border-accent/40 bg-accent/10 flex flex-col gap-3 rounded-sm border p-4"
    >
      <p
        id="remove-name-title"
        className="font-display text-sm font-semibold tracking-widest uppercase"
      >
        ¿Quitar tu nombre del ranking?
      </p>
      <p id="remove-name-text">
        Dejarás de aparecer en el ranking y otro jugador podrá usar tu nombre. Conservas tu racha y
        tus estadísticas.
      </p>
      {error !== null && (
        <p role="alert" className="text-danger">
          {error}
        </p>
      )}
      <div className="flex flex-wrap gap-3">
        <Button disabled={removing} onClick={() => void handleRemove()}>
          {removing ? 'Quitando…' : 'Sí, quitar mi nombre'}
        </Button>
        <Button
          variant="secondary"
          disabled={removing}
          onClick={() => {
            setConfirming(false);
          }}
        >
          Cancelar
        </Button>
      </div>
    </div>
  );
}

function NameForm({
  username,
  onSaved,
}: {
  username: string | null;
  onSaved: (username: string) => void;
}) {
  const api = useGameApi();
  const [name, setName] = useState(username ?? '');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    // El formato se comprueba aquí para avisar sin esperar a la red; el
    // servidor lo vuelve a comprobar, junto con los reservados y la unicidad.
    const check = checkName(name);
    if (check.status !== 'ok') {
      setError(nameMessage(check.status));
      return;
    }
    setSaving(true);
    setError(null);
    try {
      const result = await api.setUsername(check.name);
      if (result.status === 'ok') {
        setName(result.username);
        onSaved(result.username);
      } else {
        setError(nameMessage(result.status));
      }
    } catch (reason) {
      setError(failureMessage(reason));
    }
    setSaving(false);
  }

  return (
    <form className="flex flex-col gap-3" onSubmit={(event) => void handleSubmit(event)} noValidate>
      <TextInput
        label="Nombre en el ranking"
        autoComplete="nickname"
        autoCorrect="off"
        spellCheck={false}
        maxLength={100}
        value={name}
        onChange={(event) => {
          setName(event.target.value);
          setError(null);
        }}
        invalid={error !== null}
        hint={
          error ?? 'De 3 a 20 caracteres: letras, números, espacios, guion, punto o guion bajo.'
        }
      />
      <Button type="submit" className="self-start" disabled={saving}>
        {saving ? 'Guardando…' : 'Guardar nombre'}
      </Button>
    </form>
  );
}

function UsernameSkeleton() {
  return (
    <div aria-hidden="true" className="flex flex-col gap-3">
      <SkeletonBlock className="h-6 w-4/5" />
      <SkeletonBlock className="h-12 w-full" />
      <SkeletonBlock className="h-12 w-40" />
    </div>
  );
}

export function AccountUsername({ player }: { player: Player }) {
  const api = useGameApi();
  const [profile, setProfile] = useState<Profile>({ status: 'loading' });
  const [attempt, setAttempt] = useState(0);
  // Cambia al quitar el nombre, para que el formulario vuelva a empezar vacío.
  const [formKey, setFormKey] = useState(0);

  useEffect(() => {
    let active = true;
    api.getMyProfile().then(
      ({ username }) => {
        if (active) setProfile({ status: 'ready', username });
      },
      (reason: unknown) => {
        if (active) setProfile({ status: 'error', message: failureMessage(reason) });
      },
    );
    return () => {
      active = false;
    };
  }, [api, attempt]);

  return (
    <CrtFrame className="flex flex-col gap-4">
      <h2 className="font-display text-xl font-extrabold tracking-wide uppercase italic">
        Tu nombre en el ranking
      </h2>

      {profile.status === 'loading' && (
        <>
          <span role="status" className="sr-only">
            Cargando…
          </span>
          <UsernameSkeleton />
        </>
      )}

      {profile.status === 'error' && (
        <>
          <p role="alert" className="text-danger">
            {profile.message}
          </p>
          <Button
            className="self-start"
            onClick={() => {
              setProfile({ status: 'loading' });
              setAttempt((n) => n + 1);
            }}
          >
            Reintentar
          </Button>
        </>
      )}

      {profile.status === 'ready' && (
        <>
          {profile.username === null ? (
            <p>
              Elige un nombre para aparecer en el ranking. Sin nombre juegas igual, pero no apareces
              en él.
            </p>
          ) : (
            <p role="status">Tu nombre en el ranking es {profile.username}.</p>
          )}
          {!player.hasCode && (
            <p className="border-accent/40 bg-accent/10 rounded-sm border px-3 py-2">
              Si pierdes este navegador sin haber creado un código de cuenta, pierdes también tu
              nombre.
            </p>
          )}
          <NameForm
            key={formKey}
            username={profile.username}
            onSaved={(username) => {
              setProfile({ status: 'ready', username });
            }}
          />
          {profile.username !== null && (
            <RemoveName
              onRemoved={() => {
                setProfile({ status: 'ready', username: null });
                setFormKey((n) => n + 1);
              }}
            />
          )}
        </>
      )}
    </CrtFrame>
  );
}
