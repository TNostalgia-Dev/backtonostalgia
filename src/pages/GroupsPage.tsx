// "Grupos" (spec player-groups; cambio grupos, design.md, decisión 7): los
// grupos del jugador, crear uno y unirse con un código. Sin identidad no se
// consulta nada ni se crea una: solo se ofrece unirse con un código.
import { useEffect, useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router';
import { useAuth } from '../auth/authContext';
import { Button } from '../components/Button';
import { CrtFrame } from '../components/CrtFrame';
import { Page } from '../components/Page';
import { LoadingStatus, SkeletonBlock } from '../components/Skeleton';
import { TextInput } from '../components/TextInput';
import { groupInvitePath, normalizeGroupCode, typeGroupCode } from '../domain/groupCode';
import { checkGroupName, groupMessage, groupNameMessage } from '../domain/groups';
import { checkName, nameMessage } from '../domain/username';
import { GameFailure } from '../game/gameApi';
import { useGameApi } from '../game/gameContext';
import type { GroupSummary } from '../game/types';

type Loaded =
  | { status: 'loading' }
  | { status: 'error'; message: string }
  | { status: 'ready'; groups: GroupSummary[] };

function SectionTitle({ children }: { children: string }) {
  return (
    <h2 className="font-display text-xl font-extrabold tracking-wide uppercase italic">
      {children}
    </h2>
  );
}

const members = (n: number) => `${String(n)} ${n === 1 ? 'miembro' : 'miembros'}`;

function GroupList({ groups }: { groups: GroupSummary[] }) {
  if (groups.length === 0) {
    return <p className="text-xl">Aún no estás en ningún grupo.</p>;
  }
  return (
    <ul aria-label="Tus grupos" className="flex flex-col gap-2">
      {groups.map((group) => (
        <li key={group.id}>
          <Link
            to={`/grupos/${String(group.id)}`}
            className="border-line hover:border-accent hover:bg-accent/10 flex flex-col gap-0.5 rounded-sm border px-4 py-3 transition-colors"
          >
            <span className="font-display text-lg font-extrabold tracking-wide uppercase italic">
              {group.name}
            </span>
            <span className="text-muted">
              {members(group.members)} · Eres «{group.nickname}»
              {group.is_admin ? ' · Administras' : ''}
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );
}

function GroupsSkeleton() {
  return (
    <LoadingStatus className="flex flex-col gap-2">
      {Array.from({ length: 2 }, (_, i) => (
        <div key={i} className="border-line flex flex-col gap-2 rounded-sm border px-4 py-3">
          <SkeletonBlock className="h-6 w-1/2" />
          <SkeletonBlock className="h-5 w-2/3" />
        </div>
      ))}
    </LoadingStatus>
  );
}

function CreateGroupForm({ onCancel }: { onCancel: () => void }) {
  const api = useGameApi();
  const navigate = useNavigate();
  const [name, setName] = useState('');
  const [nickname, setNickname] = useState('');
  const [nameError, setNameError] = useState<string | null>(null);
  const [nicknameError, setNicknameError] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [sending, setSending] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const groupName = checkGroupName(name);
    const nick = checkName(nickname);
    setNameError(groupName.status === 'ok' ? null : groupNameMessage(groupName));
    setNicknameError(nick.status === 'ok' ? null : nameMessage(nick.status));
    setError(null);
    if (groupName.status !== 'ok' || nick.status !== 'ok') return;

    setSending(true);
    try {
      const result = await api.createGroup(groupName.name, nick.name);
      if (result.status === 'ok') {
        void navigate(`/grupos/${String(result.group_id)}`);
        return;
      }
      if (result.status === 'invalid_group_name') setNameError(groupMessage(result.status));
      else if (result.status === 'group_limit') setError(groupMessage(result.status));
      else setNicknameError(groupMessage(result.status));
    } catch (reason) {
      setError(reason instanceof GameFailure ? reason.message : 'No se ha podido crear el grupo.');
    }
    setSending(false);
  }

  return (
    <form className="flex flex-col gap-4" onSubmit={(event) => void handleSubmit(event)} noValidate>
      <TextInput
        label="Nombre del grupo"
        autoComplete="off"
        maxLength={100}
        value={name}
        onChange={(event) => {
          setName(event.target.value);
          setNameError(null);
        }}
        invalid={nameError !== null}
        hint={nameError ?? 'De 3 a 30 caracteres. No hace falta que sea único.'}
      />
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
      <div className="flex flex-wrap gap-3">
        <Button type="submit" disabled={sending}>
          {sending ? 'Creando…' : 'Crear grupo'}
        </Button>
        <Button variant="secondary" disabled={sending} onClick={onCancel}>
          Cancelar
        </Button>
      </div>
    </form>
  );
}

/** El código se escribe con formato ABC-DEF; "Continuar" lleva a la invitación. */
function JoinGroupForm({ onCancel }: { onCancel: () => void }) {
  const navigate = useNavigate();
  const [code, setCode] = useState('');
  const [error, setError] = useState<string | null>(null);

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const canonical = normalizeGroupCode(code);
    if (canonical === null) {
      setError(groupMessage('not_found'));
      return;
    }
    void navigate(groupInvitePath(canonical));
  }

  return (
    <form className="flex flex-col gap-4" onSubmit={handleSubmit} noValidate>
      <TextInput
        label="Código del grupo"
        placeholder="ABC-DEF"
        autoComplete="off"
        autoCapitalize="characters"
        autoCorrect="off"
        spellCheck={false}
        value={code}
        onChange={(event) => {
          setCode(typeGroupCode(event.target.value));
          setError(null);
        }}
        invalid={error !== null}
        hint={error ?? 'Te lo da cualquier miembro del grupo.'}
      />
      <div className="flex flex-wrap gap-3">
        <Button type="submit">Continuar</Button>
        <Button variant="secondary" onClick={onCancel}>
          Cancelar
        </Button>
      </div>
    </form>
  );
}

function Actions({ canCreate }: { canCreate: boolean }) {
  const [open, setOpen] = useState<'create' | 'join' | null>(null);
  const close = () => {
    setOpen(null);
  };

  return (
    <CrtFrame className="flex flex-col gap-4">
      {open === 'create' && (
        <>
          <SectionTitle>Crear grupo</SectionTitle>
          <CreateGroupForm onCancel={close} />
        </>
      )}
      {open === 'join' && (
        <>
          <SectionTitle>Unirse a un grupo</SectionTitle>
          <JoinGroupForm onCancel={close} />
        </>
      )}
      {open === null && (
        <>
          <p>
            Crea un grupo para competir con tus amigos o únete con el código que te hayan pasado.
          </p>
          <div className="flex flex-wrap gap-3">
            {canCreate && (
              <Button
                onClick={() => {
                  setOpen('create');
                }}
              >
                Crear grupo
              </Button>
            )}
            <Button
              variant={canCreate ? 'secondary' : 'primary'}
              onClick={() => {
                setOpen('join');
              }}
            >
              Unirse a un grupo
            </Button>
          </div>
        </>
      )}
    </CrtFrame>
  );
}

export function GroupsPage() {
  const auth = useAuth();
  const api = useGameApi();
  const [loaded, setLoaded] = useState<Loaded>({ status: 'loading' });
  const [attempt, setAttempt] = useState(0);
  // Sin identidad no se consulta nada ni se crea una (spec player-groups).
  const newVisitor = auth.status === 'ready' && auth.player === null;

  useEffect(() => {
    if (auth.status !== 'ready' || newVisitor) return;
    let active = true;
    api.getMyGroups().then(
      (groups) => {
        if (active) setLoaded({ status: 'ready', groups });
      },
      (reason: unknown) => {
        if (active) {
          setLoaded({
            status: 'error',
            message:
              reason instanceof GameFailure
                ? reason.message
                : 'No se han podido cargar tus grupos.',
          });
        }
      },
    );
    return () => {
      active = false;
    };
  }, [api, auth.status, newVisitor, attempt]);

  return (
    <Page title="Grupos">
      {!newVisitor && (
        <CrtFrame className="flex flex-col gap-4">
          <SectionTitle>Tus grupos</SectionTitle>
          {loaded.status === 'loading' && <GroupsSkeleton />}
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
          {loaded.status === 'ready' && <GroupList groups={loaded.groups} />}
        </CrtFrame>
      )}
      <Actions canCreate={auth.status === 'ready' && !newVisitor} />
    </Page>
  );
}
