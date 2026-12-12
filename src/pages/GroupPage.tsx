// Pantalla de un grupo, /grupos/:groupId (spec player-groups; cambio grupos,
// design.md, decisión 7): código e "Invitar", ranking del grupo (en "Hoy",
// las respuestas de los demás tras terminar el reto), tu nombre en el grupo,
// miembros, y las acciones de administrar y salir. Quien no es miembro
// vuelve a /grupos.
import { useCallback, useEffect, useId, useState, type FormEvent, type ReactNode } from 'react';
import { Navigate, useNavigate, useParams } from 'react-router';
import { useAuth } from '../auth/authContext';
import { Button } from '../components/Button';
import { CrtFrame } from '../components/CrtFrame';
import { Leaderboard, type RowDetails } from '../components/Leaderboard';
import { Page } from '../components/Page';
import { LoadingStatus, SkeletonBlock } from '../components/Skeleton';
import { TextInput } from '../components/TextInput';
import { useLeaderboard } from '../components/useLeaderboard';
import { formatGroupCode, groupInvitePath } from '../domain/groupCode';
import { checkGroupName, groupMessage, groupNameMessage } from '../domain/groups';
import { TIER_INFO } from '../domain/tiers';
import { checkName, nameMessage } from '../domain/username';
import { GameFailure } from '../game/gameApi';
import { useGameApi } from '../game/gameContext';
import { ShareButton } from '../game/ShareButton';
import type { Group, GroupMember, MemberAnswers, RankingPeriod } from '../game/types';

type Loaded =
  { status: 'loading' } | { status: 'error'; message: string } | { status: 'ready'; group: Group };

const isNotMember = (reason: unknown) =>
  reason instanceof GameFailure && reason.code === 'not_a_member';

function failureMessage(reason: unknown, fallback: string): string {
  return reason instanceof GameFailure ? reason.message : fallback;
}

function SectionTitle({ children }: { children: string }) {
  return (
    <h2 className="font-display text-xl font-extrabold tracking-wide uppercase italic">
      {children}
    </h2>
  );
}

/** Confirmación en dos pasos, como "Borrar mis datos". */
function Confirm({
  title,
  text,
  action,
  busyLabel,
  error,
  busy,
  onConfirm,
  onCancel,
}: {
  title: string;
  text: ReactNode;
  action: string;
  busyLabel: string;
  error: string | null;
  busy: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}) {
  const id = useId();
  return (
    <div
      role="alertdialog"
      aria-labelledby={`${id}-title`}
      aria-describedby={`${id}-text`}
      className="border-danger bg-danger/5 flex flex-col gap-3 rounded-sm border p-4"
    >
      <p
        id={`${id}-title`}
        className="font-display text-sm font-semibold tracking-widest uppercase"
      >
        {title}
      </p>
      <p id={`${id}-text`}>{text}</p>
      {error !== null && (
        <p role="alert" className="text-danger">
          {error}
        </p>
      )}
      <div className="flex flex-wrap gap-3">
        <Button variant="danger" disabled={busy} onClick={onConfirm}>
          {busy ? busyLabel : action}
        </Button>
        <Button variant="secondary" disabled={busy} onClick={onCancel}>
          Cancelar
        </Button>
      </div>
    </div>
  );
}

/** Código con guion e "Invitar" con el enlace /grupos/unirse/<código>. */
function Invite({ group }: { group: Group }) {
  const url = `${window.location.origin}${groupInvitePath(group.code)}`;
  return (
    <CrtFrame className="flex flex-col gap-4">
      <SectionTitle>Invitar</SectionTitle>
      <p>
        Código del grupo:{' '}
        <strong className="font-display text-accent-2 text-2xl font-black tracking-widest">
          {formatGroupCode(group.code)}
        </strong>
      </p>
      <ShareButton
        label="Invitar"
        text={`Únete a mi grupo «${group.name}» en Back to Nostalgia:`}
        url={url}
        copiedMessage="Enlace copiado"
      />
    </CrtFrame>
  );
}

/** Respuestas de hoy de otro miembro, al desplegar su fila en "Hoy". */
function MemberAnswersPanel({
  groupId,
  memberId,
  onLost,
}: {
  groupId: number;
  memberId: number;
  onLost: () => void;
}) {
  const api = useGameApi();
  const [answers, setAnswers] = useState<
    MemberAnswers | { status: 'loading' } | { status: 'error'; message: string }
  >({ status: 'loading' });

  useEffect(() => {
    let active = true;
    api.getMemberAnswers(groupId, memberId).then(
      (result) => {
        if (active) setAnswers(result);
      },
      (reason: unknown) => {
        if (!active) return;
        if (isNotMember(reason)) onLost();
        else {
          setAnswers({
            status: 'error',
            message: failureMessage(reason, 'No se han podido cargar sus respuestas.'),
          });
        }
      },
    );
    return () => {
      active = false;
    };
  }, [api, groupId, memberId, onLost]);

  switch (answers.status) {
    case 'loading':
      return (
        <LoadingStatus className="flex flex-col gap-2">
          <SkeletonBlock className="h-5 w-2/3" />
          <SkeletonBlock className="h-5 w-1/2" />
        </LoadingStatus>
      );
    case 'error':
      return (
        <p role="alert" className="text-danger">
          {answers.message}
        </p>
      );
    case 'locked':
      return <p className="text-muted">Termina el reto de hoy para ver sus respuestas.</p>;
    case 'not_played':
      return <p className="text-muted">Aún no ha terminado el reto de hoy.</p>;
    case 'ok':
      return (
        <ol className="flex flex-col gap-3">
          {answers.questions.map((question) => (
            <li key={question.position} className="flex flex-col gap-1">
              <p className="flex justify-between gap-3">
                <span className="font-display font-extrabold tracking-wide uppercase italic">
                  {question.prompt}
                </span>
                <span className="text-muted whitespace-nowrap tabular-nums">
                  {question.points} pts
                </span>
              </p>
              {question.answers.length === 0 ? (
                <p className="text-muted">Sin respuestas.</p>
              ) : (
                <ul className="flex flex-wrap gap-x-4 gap-y-1">
                  {question.answers.map((answer) => (
                    <li key={answer.label}>
                      {answer.label}{' '}
                      <span className="text-muted">
                        ({TIER_INFO[answer.tier].label}, {answer.points})
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </li>
          ))}
        </ol>
      );
  }
}

function NicknameForm({
  group,
  onSaved,
  onLost,
}: {
  group: Group;
  onSaved: () => void;
  onLost: () => void;
}) {
  const api = useGameApi();
  const [nickname, setNickname] = useState(group.me.nickname);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const [saving, setSaving] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaved(false);
    const nick = checkName(nickname);
    if (nick.status !== 'ok') {
      setError(nameMessage(nick.status));
      return;
    }
    setSaving(true);
    try {
      const result = await api.setGroupNickname(group.id, nick.name);
      if (result.status === 'ok') {
        setNickname(result.nickname);
        setError(null);
        setSaved(true);
        onSaved();
      } else {
        setError(groupMessage(result.status));
      }
    } catch (reason) {
      if (isNotMember(reason)) {
        onLost();
        return;
      }
      setError(failureMessage(reason, 'No se ha podido guardar el nombre.'));
    }
    setSaving(false);
  }

  return (
    <form className="flex flex-col gap-4" onSubmit={(event) => void handleSubmit(event)} noValidate>
      <TextInput
        label="Tu nombre en el grupo"
        // El título de la sección ya lo dice a la vista.
        hideLabel
        autoComplete="nickname"
        autoCorrect="off"
        spellCheck={false}
        maxLength={100}
        value={nickname}
        onChange={(event) => {
          setNickname(event.target.value);
          setError(null);
          setSaved(false);
        }}
        invalid={error !== null}
        hint={error ?? 'De 3 a 20 caracteres. Solo lo ven los miembros del grupo.'}
      />
      <p role="status" className="text-accent-2">
        {saved && 'Nombre guardado.'}
      </p>
      <Button type="submit" className="self-start" disabled={saving}>
        {saving ? 'Guardando…' : 'Guardar nombre'}
      </Button>
    </form>
  );
}

function MemberItem({
  group,
  member,
  onChanged,
  onLost,
}: {
  group: Group;
  member: GroupMember;
  onChanged: () => void;
  onLost: () => void;
}) {
  const api = useGameApi();
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const isMe = member.member_id === group.me.member_id;

  async function expel() {
    setBusy(true);
    setError(null);
    try {
      const result = await api.expelMember(group.id, member.member_id);
      if (result.status === 'ok') {
        onChanged();
        return;
      }
      setError(groupMessage('forbidden'));
    } catch (reason) {
      if (isNotMember(reason)) {
        onLost();
        return;
      }
      setError(failureMessage(reason, 'No se ha podido expulsar.'));
    }
    setBusy(false);
  }

  return (
    <li className="border-line flex flex-col gap-3 border-b border-dashed py-2 last:border-b-0">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <span className="text-xl">
          {member.nickname}
          {isMe && <span className="text-muted"> (tú)</span>}
          {member.is_admin && <span className="text-accent-2 ml-2 text-base">Administra</span>}
        </span>
        {group.me.is_admin && !isMe && !confirming && (
          <Button
            variant="secondary"
            onClick={() => {
              setConfirming(true);
            }}
          >
            Expulsar
          </Button>
        )}
      </div>
      {confirming && (
        <Confirm
          title={`¿Expulsar a ${member.nickname}?`}
          text="Dejará de ver el grupo y no podrá volver a entrar."
          action="Sí, expulsar"
          busyLabel="Expulsando…"
          error={error}
          busy={busy}
          onConfirm={() => void expel()}
          onCancel={() => {
            setConfirming(false);
            setError(null);
          }}
        />
      )}
    </li>
  );
}

function RenameGroup({
  group,
  onSaved,
  onLost,
}: {
  group: Group;
  onSaved: () => void;
  onLost: () => void;
}) {
  const api = useGameApi();
  const [open, setOpen] = useState(false);
  const [name, setName] = useState(group.name);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  if (!open) {
    return (
      <Button
        variant="secondary"
        className="self-start"
        onClick={() => {
          setName(group.name);
          setOpen(true);
        }}
      >
        Cambiar nombre del grupo
      </Button>
    );
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const groupName = checkGroupName(name);
    if (groupName.status !== 'ok') {
      setError(groupNameMessage(groupName));
      return;
    }
    setSaving(true);
    try {
      const result = await api.renameGroup(group.id, groupName.name);
      if (result.status === 'ok') {
        setOpen(false);
        setSaving(false);
        onSaved();
        return;
      }
      setError(groupMessage(result.status));
    } catch (reason) {
      if (isNotMember(reason)) {
        onLost();
        return;
      }
      setError(failureMessage(reason, 'No se ha podido cambiar el nombre.'));
    }
    setSaving(false);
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
          setError(null);
        }}
        invalid={error !== null}
        hint={error ?? 'De 3 a 30 caracteres. Lo verán todos los miembros.'}
      />
      <div className="flex flex-wrap gap-3">
        <Button type="submit" disabled={saving}>
          {saving ? 'Guardando…' : 'Guardar nombre del grupo'}
        </Button>
        <Button
          variant="secondary"
          disabled={saving}
          onClick={() => {
            setOpen(false);
            setError(null);
          }}
        >
          Cancelar
        </Button>
      </div>
    </form>
  );
}

function LeaveGroup({ group }: { group: Group }) {
  const api = useGameApi();
  const navigate = useNavigate();
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const alone = group.members.length === 1;

  async function leave() {
    setBusy(true);
    setError(null);
    try {
      await api.leaveGroup(group.id);
      void navigate('/grupos', { replace: true });
    } catch (reason) {
      if (isNotMember(reason)) {
        void navigate('/grupos', { replace: true });
        return;
      }
      setError(failureMessage(reason, 'No se ha podido salir del grupo.'));
      setBusy(false);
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
        Salir del grupo
      </Button>
    );
  }

  return (
    <Confirm
      title={`¿Salir de ${group.name}?`}
      text={
        alone
          ? 'Eres el único miembro: el grupo se borrará.'
          : group.me.is_admin
            ? 'Dejarás de aparecer en su ranking. La administración pasará a quien lleve más tiempo en el grupo.'
            : 'Dejarás de aparecer en su ranking. Podrás volver a entrar con el código.'
      }
      action="Sí, salir del grupo"
      busyLabel="Saliendo…"
      error={error}
      busy={busy}
      onConfirm={() => void leave()}
      onCancel={() => {
        setConfirming(false);
        setError(null);
      }}
    />
  );
}

function GroupSkeleton() {
  return (
    <CrtFrame>
      <LoadingStatus className="flex flex-col gap-4">
        <SkeletonBlock className="h-7 w-1/2" />
        <SkeletonBlock className="h-12 w-40" />
        <SkeletonBlock className="h-6 w-full" />
        <SkeletonBlock className="h-6 w-full" />
      </LoadingStatus>
    </CrtFrame>
  );
}

function GroupView({
  group,
  onChanged,
  onLost,
}: {
  group: Group;
  onChanged: () => void;
  onLost: () => void;
}) {
  const api = useGameApi();
  const [version, setVersion] = useState(0);
  const load = useCallback(
    (period: RankingPeriod) => api.getGroupRanking(group.id, period),
    [api, group.id],
  );
  const leaderboard = useLeaderboard(load, true, version);
  const changed = () => {
    setVersion((n) => n + 1);
    onChanged();
  };

  // Solo en "Hoy" se ven las respuestas de los demás (spec player-groups).
  const details: RowDetails | undefined =
    leaderboard.period === 'day'
      ? {
          canExpand: (row) => !row.me && row.id !== undefined,
          render: (row) => (
            <MemberAnswersPanel groupId={group.id} memberId={row.id ?? 0} onLost={onLost} />
          ),
        }
      : undefined;

  return (
    <>
      <Invite group={group} />
      <CrtFrame className="flex flex-col gap-5">
        <SectionTitle>Ranking del grupo</SectionTitle>
        <Leaderboard state={leaderboard} details={details} />
      </CrtFrame>
      <CrtFrame className="flex flex-col gap-4">
        <SectionTitle>Tu nombre en el grupo</SectionTitle>
        <NicknameForm key={group.me.nickname} group={group} onSaved={changed} onLost={onLost} />
      </CrtFrame>
      <CrtFrame className="flex flex-col gap-4">
        <SectionTitle>Miembros</SectionTitle>
        <ul aria-label="Miembros" className="flex flex-col">
          {group.members.map((member) => (
            <MemberItem
              key={member.member_id}
              group={group}
              member={member}
              onChanged={changed}
              onLost={onLost}
            />
          ))}
        </ul>
        {group.me.is_admin && <RenameGroup group={group} onSaved={changed} onLost={onLost} />}
        <LeaveGroup group={group} />
      </CrtFrame>
    </>
  );
}

export function GroupPage() {
  const auth = useAuth();
  const api = useGameApi();
  const navigate = useNavigate();
  const param = useParams().groupId ?? '';
  const groupId = /^\d{1,15}$/.test(param) ? Number(param) : null;
  const [loaded, setLoaded] = useState<Loaded>({ status: 'loading' });
  const [attempt, setAttempt] = useState(0);
  const hasPlayer = auth.status === 'ready' && auth.player !== null;

  const lost = useCallback(() => {
    void navigate('/grupos', { replace: true });
  }, [navigate]);

  useEffect(() => {
    if (!hasPlayer || groupId === null) return;
    let active = true;
    api.getGroup(groupId).then(
      (group) => {
        if (active) setLoaded({ status: 'ready', group });
      },
      (reason: unknown) => {
        if (!active) return;
        if (isNotMember(reason)) lost();
        else {
          setLoaded({
            status: 'error',
            message: failureMessage(reason, 'No se ha podido cargar el grupo.'),
          });
        }
      },
    );
    return () => {
      active = false;
    };
  }, [api, groupId, hasPlayer, lost, attempt]);

  // Sin identidad (o con un id que no es un número) no se es miembro de nada.
  if (groupId === null || (auth.status === 'ready' && auth.player === null)) {
    return <Navigate to="/grupos" replace />;
  }

  if (loaded.status !== 'ready') {
    return (
      <Page title="Grupo">
        {loaded.status === 'loading' && <GroupSkeleton />}
        {loaded.status === 'error' && (
          <CrtFrame className="flex flex-col gap-5">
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
          </CrtFrame>
        )}
      </Page>
    );
  }

  return (
    <Page title={loaded.group.name}>
      <GroupView
        key={loaded.group.id}
        group={loaded.group}
        onChanged={() => {
          setAttempt((n) => n + 1);
        }}
        onLost={lost}
      />
    </Page>
  );
}
