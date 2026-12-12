// Invitación a un grupo, /grupos/unirse/:code (spec player-groups; cambio
// grupos, design.md, decisión 7). Sin identidad no se consulta nada hasta
// pulsar "Continuar", que la crea como "Jugar". Con identidad se busca el
// grupo: si ya es miembro va a él; si no, elige su nombre y entra.
import { useEffect, useState, type FormEvent } from 'react';
import { useNavigate, useParams } from 'react-router';
import { useAuth } from '../auth/authContext';
import { Button, ButtonLink } from '../components/Button';
import { CrtFrame } from '../components/CrtFrame';
import { Page } from '../components/Page';
import { LoadingStatus, SkeletonBlock } from '../components/Skeleton';
import { TextInput } from '../components/TextInput';
import { normalizeGroupCode } from '../domain/groupCode';
import { groupMessage } from '../domain/groups';
import { checkName, nameMessage } from '../domain/username';
import { GameFailure } from '../game/gameApi';
import { useGameApi } from '../game/gameContext';
import type { JoinFailure } from '../game/types';

type Lookup =
  | { status: 'loading' }
  | { status: 'error'; message: string }
  | { status: 'closed'; reason: JoinFailure }
  | { status: 'ok'; name: string };

const groupPath = (groupId: number) => `/grupos/${String(groupId)}`;

function failureMessage(reason: unknown): string {
  return reason instanceof GameFailure ? reason.message : 'No se ha podido buscar el grupo.';
}

function JoinSkeleton() {
  return (
    <CrtFrame>
      <LoadingStatus className="flex flex-col gap-4">
        <SkeletonBlock className="h-7 w-2/3" />
        <SkeletonBlock className="h-12 w-full" />
        <SkeletonBlock className="h-12 w-40" />
      </LoadingStatus>
    </CrtFrame>
  );
}

function BackToGroups() {
  return (
    <ButtonLink to="/grupos" variant="secondary" className="self-start">
      Ir a mis grupos
    </ButtonLink>
  );
}

function JoinForm({ code, name }: { code: string; name: string }) {
  const api = useGameApi();
  const navigate = useNavigate();
  const [nickname, setNickname] = useState('');
  const [nicknameError, setNicknameError] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [sending, setSending] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const nick = checkName(nickname);
    setError(null);
    if (nick.status !== 'ok') {
      setNicknameError(nameMessage(nick.status));
      return;
    }
    setSending(true);
    try {
      const result = await api.joinGroup(code, nick.name);
      if (result.status === 'ok' || result.status === 'member') {
        void navigate(groupPath(result.group_id), { replace: true });
        return;
      }
      if (
        result.status === 'invalid_length' ||
        result.status === 'invalid_chars' ||
        result.status === 'reserved' ||
        result.status === 'taken'
      ) {
        setNicknameError(groupMessage(result.status));
      } else {
        setError(groupMessage(result.status));
      }
    } catch (reason) {
      setError(
        reason instanceof GameFailure ? reason.message : 'No se ha podido entrar en el grupo.',
      );
    }
    setSending(false);
  }

  return (
    <form className="flex flex-col gap-5" onSubmit={(event) => void handleSubmit(event)} noValidate>
      <p className="text-2xl">
        Vas a entrar en el grupo{' '}
        <strong className="font-display tracking-wide uppercase italic">{name}</strong>.
      </p>
      <TextInput
        label="Tu nombre en el grupo"
        autoComplete="nickname"
        autoCorrect="off"
        spellCheck={false}
        maxLength={100}
        value={nickname}
        onChange={(event) => {
          setNickname(event.target.value);
          setNicknameError(null);
        }}
        invalid={nicknameError !== null}
        hint={nicknameError ?? 'De 3 a 20 caracteres. Solo lo ven los miembros del grupo.'}
      />
      {error !== null && (
        <p role="alert" className="text-danger">
          {error}
        </p>
      )}
      <Button type="submit" className="self-start" disabled={sending}>
        {sending ? 'Entrando…' : 'Entrar en el grupo'}
      </Button>
    </form>
  );
}

export function JoinGroupPage() {
  const auth = useAuth();
  const api = useGameApi();
  const navigate = useNavigate();
  const code = normalizeGroupCode(useParams().code ?? '');
  const [lookup, setLookup] = useState<Lookup>({ status: 'loading' });
  const [attempt, setAttempt] = useState(0);
  const [creating, setCreating] = useState(false);
  const hasPlayer = auth.status === 'ready' && auth.player !== null;

  useEffect(() => {
    // Sin identidad no se consulta nada (spec player-groups).
    if (!hasPlayer || code === null) return;
    let active = true;
    api.findGroup(code).then(
      (result) => {
        if (!active) return;
        if (result.status === 'member') {
          void navigate(groupPath(result.group_id), { replace: true });
        } else if (result.status === 'ok') {
          setLookup({ status: 'ok', name: result.name });
        } else {
          setLookup({ status: 'closed', reason: result.status });
        }
      },
      (reason: unknown) => {
        if (active) setLookup({ status: 'error', message: failureMessage(reason) });
      },
    );
    return () => {
      active = false;
    };
  }, [api, code, hasPlayer, navigate, attempt]);

  if (code === null) {
    return (
      <Page title="Unirse a un grupo">
        <CrtFrame className="flex flex-col gap-5">
          <p role="alert" className="text-danger text-xl">
            {groupMessage('not_found')}
          </p>
          <BackToGroups />
        </CrtFrame>
      </Page>
    );
  }

  if (auth.status === 'error') {
    return (
      <Page title="Unirse a un grupo">
        <CrtFrame className="flex flex-col gap-5">
          <p role="alert" className="text-danger">
            {auth.error ?? 'No se ha podido conectar.'}
          </p>
          <Button className="self-start" onClick={auth.retry}>
            Reintentar
          </Button>
        </CrtFrame>
      </Page>
    );
  }

  if (auth.status === 'ready' && auth.player === null) {
    return (
      <Page title="Unirse a un grupo">
        <CrtFrame className="flex flex-col gap-5">
          <p className="text-2xl">Te han invitado a un grupo de Back to Nostalgia.</p>
          <p>
            En un grupo compites con tus amigos en su propio ranking y, cuando terminas el reto, ves
            sus respuestas del día.
          </p>
          <Button
            className="self-start"
            disabled={creating}
            onClick={() => {
              setCreating(true);
              // Si falla, auth.status pasa a 'error' y se muestra arriba.
              auth
                .ensurePlayer()
                .catch(() => undefined)
                .finally(() => {
                  setCreating(false);
                });
            }}
          >
            Continuar
          </Button>
        </CrtFrame>
      </Page>
    );
  }

  return (
    <Page title="Unirse a un grupo">
      {lookup.status === 'loading' && <JoinSkeleton />}
      {lookup.status === 'error' && (
        <CrtFrame className="flex flex-col gap-5">
          <p role="alert" className="text-danger">
            {lookup.message}
          </p>
          <Button
            className="self-start"
            onClick={() => {
              setLookup({ status: 'loading' });
              setAttempt((n) => n + 1);
            }}
          >
            Reintentar
          </Button>
        </CrtFrame>
      )}
      {lookup.status === 'closed' && (
        <CrtFrame className="flex flex-col gap-5">
          <p role="alert" className="text-danger text-xl">
            {groupMessage(lookup.reason)}
          </p>
          <BackToGroups />
        </CrtFrame>
      )}
      {lookup.status === 'ok' && (
        <CrtFrame>
          <JoinForm code={code} name={lookup.name} />
        </CrtFrame>
      )}
    </Page>
  );
}
