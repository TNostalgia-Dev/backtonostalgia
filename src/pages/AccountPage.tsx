// "Tu cuenta" (spec player-account; cambio cuenta-con-codigo, design.md,
// decisión 7): identidad, nombre en el ranking (cambio ranking-global), código
// de cuenta, entrar con un código y borrar los datos.
import { useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router';
import { Button } from '../components/Button';
import { CrtFrame } from '../components/CrtFrame';
import { Page } from '../components/Page';
import { LoadingStatus, SkeletonBlock } from '../components/Skeleton';
import { TextInput } from '../components/TextInput';
import { AuthFailure, type CreatedAccountCode, type Player } from '../auth/authApi';
import { useAuth } from '../auth/authContext';
import { clearAppData } from '../lib/localData';
import { AccountUsername } from './AccountUsername';

function errorMessage(reason: unknown): string {
  return reason instanceof AuthFailure
    ? reason.message
    : 'No se ha podido completar. Inténtalo de nuevo.';
}

function SectionTitle({ children }: { children: string }) {
  return (
    <h2 className="font-display text-xl font-extrabold tracking-wide uppercase italic">
      {children}
    </h2>
  );
}

/** El código recién creado: se ve una sola vez. */
function CreatedCode({ created }: { created: CreatedAccountCode }) {
  const [copy, setCopy] = useState<'idle' | 'copied' | 'failed'>('idle');

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(created.code);
      setCopy('copied');
    } catch {
      setCopy('failed');
    }
  }

  return (
    <div className="border-accent-2/60 bg-bg/70 flex flex-col gap-3 rounded-sm border p-4">
      <p className="font-display text-sm font-semibold tracking-widest uppercase">
        Tu código de cuenta
      </p>
      <p className="text-accent-2 font-body text-4xl tracking-widest break-all">{created.code}</p>
      <div className="flex flex-wrap items-center gap-3">
        <Button variant="secondary" onClick={() => void handleCopy()}>
          Copiar
        </Button>
        {copy !== 'idle' && (
          <p role="status" className={copy === 'copied' ? 'text-accent-2' : 'text-danger'}>
            {copy === 'copied' ? 'Copiado' : 'No se ha podido copiar: apúntalo a mano.'}
          </p>
        )}
      </div>
      <p className="border-accent/40 bg-accent/10 rounded-sm border px-3 py-2">
        Apúntalo: no podremos volver a enseñártelo ni recuperarlo. Con él, cualquiera puede entrar
        en tu cuenta.
      </p>
      {created.player === null && (
        <p role="alert" className="text-danger">
          Se ha cerrado tu sesión en este dispositivo. Escribe el código en «¿Ya tienes código?»
          para volver a entrar.
        </p>
      )}
    </div>
  );
}

/** Crear el código de cuenta o, si ya hay uno, generar otro con confirmación. */
function AccountCode({ player }: { player: Player }) {
  const { api, setPlayer } = useAuth();
  const [created, setCreated] = useState<CreatedAccountCode | null>(null);
  const [confirming, setConfirming] = useState(false);
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleCreate() {
    setCreating(true);
    setError(null);
    try {
      const result = await api.createAccountCode();
      setCreated(result);
      setConfirming(false);
      if (result.player !== null) setPlayer(result.player);
    } catch (reason) {
      setError(errorMessage(reason));
    } finally {
      setCreating(false);
    }
  }

  return (
    <CrtFrame className="flex flex-col gap-4">
      <SectionTitle>Código de cuenta</SectionTitle>
      {player.hasCode ? (
        <p>
          Si has perdido tu código o crees que alguien lo conoce, genera uno nuevo: el anterior
          dejará de servir y los demás dispositivos tendrán que volver a entrar.
        </p>
      ) : (
        <p>
          Crea un código para jugar con tu cuenta desde otros dispositivos, con tu racha y tus
          estadísticas. Sin email ni contraseñas.
        </p>
      )}

      {created !== null && <CreatedCode created={created} />}

      {error !== null && (
        <p role="alert" className="text-danger">
          {error}
        </p>
      )}

      {!player.hasCode && created === null && (
        <Button className="self-start" disabled={creating} onClick={() => void handleCreate()}>
          {creating ? 'Creando…' : 'Crear código de cuenta'}
        </Button>
      )}

      {player.hasCode && !confirming && (
        <Button
          variant="secondary"
          className="self-start"
          onClick={() => {
            setConfirming(true);
          }}
        >
          Generar código nuevo
        </Button>
      )}

      {player.hasCode && confirming && (
        <div
          role="alertdialog"
          aria-labelledby="new-code-title"
          aria-describedby="new-code-text"
          className="border-accent/40 bg-accent/10 flex flex-col gap-3 rounded-sm border p-4"
        >
          <p
            id="new-code-title"
            className="font-display text-sm font-semibold tracking-widest uppercase"
          >
            ¿Generar un código nuevo?
          </p>
          <p id="new-code-text">
            El código actual dejará de servir y los demás dispositivos perderán el acceso. Este
            dispositivo sigue dentro.
          </p>
          <div className="flex flex-wrap gap-3">
            <Button disabled={creating} onClick={() => void handleCreate()}>
              {creating ? 'Generando…' : 'Sí, generar código nuevo'}
            </Button>
            <Button
              variant="secondary"
              disabled={creating}
              onClick={() => {
                setConfirming(false);
              }}
            >
              Cancelar
            </Button>
          </div>
        </div>
      )}
    </CrtFrame>
  );
}

/** "¿Ya tienes código?": entrar en la cuenta de un código en este dispositivo. */
function SignInWithCode() {
  const { api, setPlayer } = useAuth();
  const [code, setCode] = useState('');
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSending(true);
    setError(null);
    try {
      setPlayer(await api.signInWithCode(code));
    } catch (reason) {
      setError(errorMessage(reason));
      setSending(false);
    }
  }

  return (
    <CrtFrame className="flex flex-col gap-4">
      <SectionTitle>¿Ya tienes código?</SectionTitle>
      <p>Si creaste un código en otro dispositivo, escríbelo para jugar aquí con esa cuenta.</p>
      <p className="border-accent/40 bg-accent/10 rounded-sm border px-3 py-2">
        Atención: si entras con un código, el progreso que tengas en este dispositivo sin código no
        se conservará.
      </p>
      <form
        className="flex flex-col gap-3"
        onSubmit={(event) => void handleSubmit(event)}
        noValidate
      >
        <TextInput
          label="Código de cuenta"
          placeholder="XXXX-XXXX-XXXX-XXXX"
          autoComplete="off"
          autoCapitalize="characters"
          autoCorrect="off"
          spellCheck={false}
          value={code}
          onChange={(event) => {
            setCode(event.target.value);
          }}
          invalid={error !== null}
          hint={error ?? undefined}
        />
        <Button type="submit" className="self-start" disabled={sending}>
          {sending ? 'Entrando…' : 'Entrar con el código'}
        </Button>
      </form>
    </CrtFrame>
  );
}

function DeleteData() {
  const { api, setPlayer } = useAuth();
  const navigate = useNavigate();
  const [confirming, setConfirming] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleDelete() {
    setDeleting(true);
    setError(null);
    try {
      await api.deleteAccount();
      clearAppData();
      // Vuelve al estado de primera visita: sin identidad hasta que juegue.
      setPlayer(null);
      void navigate('/');
    } catch (reason) {
      setError(errorMessage(reason));
      setDeleting(false);
    }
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
        Borrar mis datos
      </Button>
    );
  }

  return (
    <div
      role="alertdialog"
      aria-labelledby="delete-title"
      aria-describedby="delete-text"
      className="border-danger bg-danger/5 flex flex-col gap-3 rounded-sm border p-4"
    >
      <p id="delete-title" className="font-display text-sm font-semibold tracking-widest uppercase">
        ¿Borrar todos tus datos?
      </p>
      <p id="delete-text">
        Se borrarán tu identidad, tu código de cuenta, tu nombre en el ranking, tus partidas y tus
        estadísticas. No se puede deshacer.
      </p>
      {error !== null && (
        <p role="alert" className="text-danger">
          {error}
        </p>
      )}
      <div className="flex flex-wrap gap-3">
        <Button variant="danger" disabled={deleting} onClick={() => void handleDelete()}>
          {deleting ? 'Borrando…' : 'Sí, borrar mis datos'}
        </Button>
        <Button
          variant="secondary"
          disabled={deleting}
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

function AccountSkeleton() {
  return (
    <LoadingStatus>
      <CrtFrame className="flex flex-col gap-4">
        <SkeletonBlock className="h-7 w-1/3" />
        <SkeletonBlock className="h-6 w-full" />
      </CrtFrame>
      <CrtFrame className="flex flex-col gap-4">
        <SkeletonBlock className="h-7 w-1/2" />
        <SkeletonBlock className="h-6 w-full" />
        <SkeletonBlock className="h-6 w-4/5" />
        <SkeletonBlock className="h-11 w-40" />
      </CrtFrame>
    </LoadingStatus>
  );
}

export function AccountPage() {
  const { status, player, error, retry } = useAuth();

  if (status === 'loading') {
    return (
      <Page title="Tu cuenta">
        <AccountSkeleton />
      </Page>
    );
  }

  if (status === 'error') {
    return (
      <Page title="Tu cuenta">
        <p role="alert" className="text-danger">
          {error ?? 'No se ha podido cargar tu cuenta.'}
        </p>
        <Button className="self-start" onClick={retry}>
          Reintentar
        </Button>
      </Page>
    );
  }

  return (
    <Page title="Tu cuenta">
      <CrtFrame className="flex flex-col gap-4">
        <SectionTitle>Tu identidad</SectionTitle>
        {player === null ? (
          <p>Aún no has jugado en este navegador.</p>
        ) : player.hasCode ? (
          <p>Tu cuenta tiene código: puedes entrar en ella desde cualquier dispositivo.</p>
        ) : (
          <p>Juegas sin código de cuenta: tu progreso se guarda solo en este navegador.</p>
        )}
      </CrtFrame>

      {player !== null && <AccountUsername key={`nombre-${player.id}`} player={player} />}

      {player !== null && <AccountCode key={player.id} player={player} />}

      {player?.hasCode !== true && <SignInWithCode />}

      {player !== null && (
        <CrtFrame className="flex flex-col gap-4">
          <SectionTitle>Borrar mis datos</SectionTitle>
          <p>
            Elimina tu identidad y todo tu progreso. El juego volverá a empezar como la primera vez.
          </p>
          <DeleteData />
        </CrtFrame>
      )}
    </Page>
  );
}
