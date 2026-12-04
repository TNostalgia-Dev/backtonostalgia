import { useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router';
import { Button } from '../components/Button';
import { CrtFrame } from '../components/CrtFrame';
import { Page } from '../components/Page';
import { LoadingStatus, SkeletonBlock } from '../components/Skeleton';
import { TextInput } from '../components/TextInput';
import { AuthFailure } from '../auth/authApi';
import { useAuth } from '../auth/authContext';
import { looksLikeEmail } from '../lib/email';
import { clearAppData } from '../lib/localData';

type FormStatus =
  | { kind: 'idle' }
  | { kind: 'sending' }
  | { kind: 'sent'; message: string }
  | { kind: 'error'; message: string };

function errorMessage(reason: unknown): string {
  return reason instanceof AuthFailure
    ? reason.message
    : 'No se ha podido completar. Inténtalo de nuevo.';
}

interface EmailFormProps {
  label: string;
  submitLabel: string;
  onSubmit: (email: string) => Promise<string>;
}

/** Formulario de un email que muestra el resultado del envío. */
function EmailForm({ label, submitLabel, onSubmit }: EmailFormProps) {
  const [email, setEmail] = useState('');
  const [status, setStatus] = useState<FormStatus>({ kind: 'idle' });

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const trimmed = email.trim();
    if (!looksLikeEmail(trimmed)) {
      setStatus({ kind: 'error', message: 'Escribe un email válido.' });
      return;
    }
    setStatus({ kind: 'sending' });
    try {
      setStatus({ kind: 'sent', message: await onSubmit(trimmed) });
    } catch (reason) {
      setStatus({ kind: 'error', message: errorMessage(reason) });
    }
  }

  return (
    <form className="flex flex-col gap-3" onSubmit={(event) => void handleSubmit(event)} noValidate>
      <TextInput
        label={label}
        type="email"
        autoComplete="email"
        value={email}
        onChange={(event) => {
          setEmail(event.target.value);
        }}
        invalid={status.kind === 'error'}
        hint={status.kind === 'error' ? status.message : undefined}
      />
      <Button type="submit" className="self-start" disabled={status.kind === 'sending'}>
        {status.kind === 'sending' ? 'Enviando…' : submitLabel}
      </Button>
      {status.kind === 'sent' && (
        <p role="status" className="text-accent-2">
          {status.message}
        </p>
      )}
    </form>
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
        Se borrarán tu identidad, tu email, tus partidas y tus estadísticas. No se puede deshacer.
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
        <SkeletonBlock className="h-11 w-full" />
        <SkeletonBlock className="h-11 w-40" />
      </CrtFrame>
    </LoadingStatus>
  );
}

export function AccountPage() {
  const { status, player, error, api, ensurePlayer, setPlayer, retry } = useAuth();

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
        <h2 className="font-display text-xl font-extrabold tracking-wide uppercase italic">
          Tu identidad
        </h2>
        {player === null ? (
          <p>Aún no has jugado en este navegador.</p>
        ) : player.email === null ? (
          <p>Juegas sin cuenta: tu progreso se guarda solo en este navegador.</p>
        ) : (
          <p>
            Tu cuenta está vinculada a <strong className="text-accent-2">{player.email}</strong>.
            Puedes entrar con ese email desde cualquier dispositivo.
          </p>
        )}
        {player?.pendingEmail != null && (
          <p className="text-muted">
            Falta confirmar <strong>{player.pendingEmail}</strong>: abre el enlace que te hemos
            enviado.
          </p>
        )}
      </CrtFrame>

      {(player?.email ?? null) === null && (
        <>
          <CrtFrame className="flex flex-col gap-4">
            <h2 className="font-display text-xl font-extrabold tracking-wide uppercase italic">
              Vincular un email
            </h2>
            <p>
              Guarda tu racha y tus estadísticas y juega desde otros dispositivos. Sin contraseñas:
              te enviamos un enlace.
            </p>
            <EmailForm
              label="Tu email"
              submitLabel="Vincular email"
              onSubmit={async (email) => {
                // Sin identidad, se crea la anónima a la que vincular el email.
                await ensurePlayer();
                setPlayer(await api.linkEmail(email));
                return `Te hemos enviado un enlace a ${email}. Ábrelo en este mismo navegador para terminar de vincularlo.`;
              }}
            />
          </CrtFrame>

          <CrtFrame className="flex flex-col gap-4">
            <h2 className="font-display text-xl font-extrabold tracking-wide uppercase italic">
              ¿Ya tienes cuenta?
            </h2>
            <p>
              Si vinculaste tu email en otro dispositivo, entra con él para recuperar tu progreso.
            </p>
            <p className="border-accent/40 bg-accent/10 rounded-sm border px-3 py-2">
              Atención: si entras con tu email, el progreso que tengas en este dispositivo sin
              cuenta no se conservará.
            </p>
            <EmailForm
              label="Email de tu cuenta"
              submitLabel="Entrar con tu email"
              onSubmit={async (email) => {
                await api.signInWithEmail(email);
                return `Te hemos enviado un enlace a ${email}. Ábrelo en este mismo navegador para entrar.`;
              }}
            />
          </CrtFrame>
        </>
      )}

      {player !== null && (
        <CrtFrame className="flex flex-col gap-4">
          <h2 className="font-display text-xl font-extrabold tracking-wide uppercase italic">
            Borrar mis datos
          </h2>
          <p>
            Elimina tu identidad y todo tu progreso. El juego volverá a empezar como la primera vez.
          </p>
          <DeleteData />
        </CrtFrame>
      )}
    </Page>
  );
}
