// Grupos en memoria para el doble de GameApi: las mismas reglas que las RPC de
// la migración *_grupos.sql (límites, nombres por grupo, administrador,
// expulsiones y respuestas solo tras terminar el reto de hoy).
import { vi } from 'vitest';
import { formatGroupCode, GROUP_CODE_ALPHABET, normalizeGroupCode } from '../domain/groupCode';
import { normalize } from '../domain/normalize';
import { checkName } from '../domain/username';
import { GameFailure } from '../game/gameApi';
import type {
  GameApi,
  Group,
  GroupSummary,
  MemberQuestion,
  Ranking,
  RankingRow,
} from '../game/types';

export interface FakeMemberSeed {
  nickname: string;
  /** El propio jugador. */
  me?: boolean;
  is_admin?: boolean;
  /** Puntos del periodo; sin ellos, no aparece en el ranking. */
  points?: number;
  /** Sus respuestas de hoy; sin ellas, no ha terminado el reto. */
  answers?: MemberQuestion[];
}

export interface FakeGroupSeed {
  name: string;
  /** 6 letras del alfabeto; por defecto se genera. */
  code?: string;
  members: FakeMemberSeed[];
  /** El jugador fue expulsado de este grupo. */
  banned?: boolean;
}

interface FakeMember extends FakeMemberSeed {
  member_id: number;
  is_admin: boolean;
}

interface FakeGroup {
  id: number;
  name: string;
  code: string;
  members: FakeMember[];
  banned: boolean;
}

/** Lo que el doble de la partida sabe del jugador. */
export interface FakePlayer {
  /** Ha terminado el reto de hoy. */
  finished: () => boolean;
  /** Sus puntos de hoy si ha terminado. */
  points: () => number | null;
}

const MAX_GROUPS = 5;
const MAX_MEMBERS = 50;

/** Lo que devuelve, ya resuelto, un método de GameApi. */
type Result<K extends keyof GameApi> = Awaited<ReturnType<GameApi[K]>>;

/** Ejecuta fn como promesa: lo que lanza, rechaza (como un error de la RPC). */
function settle<T>(fn: () => T | Promise<T>): Promise<T> {
  return new Promise((resolve) => {
    resolve(fn());
  });
}

const notMember = () => new GameFailure('Ya no estás en este grupo.', 'not_a_member');

export function fakeGroups(seeds: FakeGroupSeed[], player: FakePlayer) {
  let nextGroup = 1;
  let nextMember = 100;
  let nextCode = 0;

  // Códigos deterministas: AAAAAA, BBBBBB…
  const newCode = () => GROUP_CODE_ALPHABET.charAt(nextCode++ % 23).repeat(6);

  const toMember = (seed: FakeMemberSeed): FakeMember => ({
    ...seed,
    member_id: nextMember++,
    is_admin: seed.is_admin ?? false,
  });

  const groups: FakeGroup[] = seeds.map((seed) => ({
    id: nextGroup++,
    name: seed.name,
    code: seed.code ?? newCode(),
    members: seed.members.map(toMember),
    banned: seed.banned ?? false,
  }));

  const me = (group: FakeGroup) => group.members.find((m) => m.me === true);
  const mine = () => groups.filter((g) => me(g) !== undefined);

  function member(groupId: number) {
    const group = groups.find((g) => g.id === groupId);
    const self = group === undefined ? undefined : me(group);
    if (group === undefined || self === undefined) throw notMember();
    return { group, self };
  }

  function access(code: string) {
    const canonical = normalizeGroupCode(code);
    const group = canonical === null ? undefined : groups.find((g) => g.code === canonical);
    if (group === undefined) return { status: 'not_found' as const };
    if (me(group) !== undefined) return { status: 'member' as const, group };
    if (group.banned) return { status: 'banned' as const };
    if (group.members.length >= MAX_MEMBERS) return { status: 'full' as const };
    if (mine().length >= MAX_GROUPS) return { status: 'group_limit' as const };
    return { status: 'ok' as const, group };
  }

  const nicknameTaken = (group: FakeGroup, nickname: string, except?: FakeMember) =>
    group.members.some((m) => m !== except && normalize(m.nickname) === normalize(nickname));

  function leave(group: FakeGroup, leaving: FakeMember) {
    group.members = group.members.filter((m) => m !== leaving);
    if (group.members.length === 0) {
      groups.splice(groups.indexOf(group), 1);
    } else if (leaving.is_admin) {
      group.members[0]!.is_admin = true;
    }
  }

  const summary = (group: FakeGroup): GroupSummary => ({
    id: group.id,
    name: group.name,
    members: group.members.length,
    nickname: me(group)!.nickname,
    is_admin: me(group)!.is_admin,
  });

  const memberPoints = (m: FakeMember) =>
    m.me === true ? (m.points ?? player.points()) : m.points;

  return {
    /** Estado para comprobar los efectos en los tests. */
    groups,
    /** Código con guion de un grupo, para escribirlo en los tests. */
    codeOf: (name: string) => formatGroupCode(groups.find((g) => g.name === name)?.code ?? ''),

    api: {
      getMyGroups: vi.fn<GameApi['getMyGroups']>(() => Promise.resolve(mine().map(summary))),

      createGroup: vi.fn<GameApi['createGroup']>((name, nickname) => {
        const groupName = checkName(name, 30);
        if (groupName.status !== 'ok') return Promise.resolve({ status: 'invalid_group_name' });
        const nick = checkName(nickname);
        if (nick.status !== 'ok') return Promise.resolve({ status: nick.status });
        if (mine().length >= MAX_GROUPS) return Promise.resolve({ status: 'group_limit' });
        const group: FakeGroup = {
          id: nextGroup++,
          name: groupName.name,
          code: newCode(),
          members: [toMember({ nickname: nick.name, me: true, is_admin: true })],
          banned: false,
        };
        groups.push(group);
        return Promise.resolve({ status: 'ok', group_id: group.id, code: group.code });
      }),

      findGroup: vi.fn<GameApi['findGroup']>((code) => {
        const found = access(code);
        if (found.status === 'ok') return Promise.resolve({ status: 'ok', name: found.group.name });
        if (found.status === 'member')
          return Promise.resolve({ status: 'member', group_id: found.group.id });
        return Promise.resolve({ status: found.status });
      }),

      joinGroup: vi.fn<GameApi['joinGroup']>((code, nickname) => {
        const found = access(code);
        if (found.status === 'member')
          return Promise.resolve({ status: 'member', group_id: found.group.id });
        if (found.status !== 'ok') return Promise.resolve({ status: found.status });
        const nick = checkName(nickname);
        if (nick.status !== 'ok') return Promise.resolve({ status: nick.status });
        if (nicknameTaken(found.group, nick.name)) return Promise.resolve({ status: 'taken' });
        found.group.members.push(toMember({ nickname: nick.name, me: true }));
        return Promise.resolve({ status: 'ok', group_id: found.group.id });
      }),

      getGroup: vi.fn<GameApi['getGroup']>((groupId) =>
        settle<Result<'getGroup'>>(() => {
          const { group, self } = member(groupId);
          const view = (m: FakeMember) => ({
            member_id: m.member_id,
            nickname: m.nickname,
            is_admin: m.is_admin,
          });
          const result: Group = {
            id: group.id,
            name: group.name,
            code: group.code,
            me: view(self),
            members: group.members.map(view),
          };
          return Promise.resolve(result);
        }),
      ),

      getGroupRanking: vi.fn<GameApi['getGroupRanking']>((groupId, period) =>
        settle<Result<'getGroupRanking'>>(() => {
          const { group } = member(groupId);
          const scored = group.members
            .map((m) => ({ m, points: memberPoints(m) }))
            .filter((s): s is { m: FakeMember; points: number } => s.points != null)
            .sort((a, b) => b.points - a.points || a.m.nickname.localeCompare(b.m.nickname));
          const rows: RankingRow[] = scored.map(({ m, points }) => ({
            position: scored.findIndex((s) => s.points === points) + 1,
            name: m.nickname,
            points,
            me: m.me === true,
            id: m.member_id,
          }));
          const mineRow = rows.find((r) => r.me);
          const ranking: Ranking = {
            period,
            from: period === 'all' ? null : '2030-03-12',
            to: '2030-03-12',
            total: rows.length,
            has_name: true,
            rows,
            me:
              mineRow === undefined
                ? null
                : {
                    position: mineRow.position,
                    name: mineRow.name,
                    points: mineRow.points,
                    id: mineRow.id,
                  },
          };
          return Promise.resolve(ranking);
        }),
      ),

      getMemberAnswers: vi.fn<GameApi['getMemberAnswers']>((groupId, memberId) =>
        settle<Result<'getMemberAnswers'>>(() => {
          const { group } = member(groupId);
          const target = group.members.find((m) => m.member_id === memberId);
          if (target === undefined) {
            throw new GameFailure('Ese jugador ya no está en el grupo.', 'member_not_found');
          }
          if (!player.finished()) return Promise.resolve({ status: 'locked' });
          if (target.answers === undefined) return Promise.resolve({ status: 'not_played' });
          return Promise.resolve({ status: 'ok', questions: target.answers });
        }),
      ),

      setGroupNickname: vi.fn<GameApi['setGroupNickname']>((groupId, nickname) =>
        settle<Result<'setGroupNickname'>>(() => {
          const { group, self } = member(groupId);
          const nick = checkName(nickname);
          if (nick.status !== 'ok') return Promise.resolve({ status: nick.status });
          if (nicknameTaken(group, nick.name, self)) return Promise.resolve({ status: 'taken' });
          self.nickname = nick.name;
          return Promise.resolve({ status: 'ok', nickname: nick.name });
        }),
      ),

      renameGroup: vi.fn<GameApi['renameGroup']>((groupId, name) =>
        settle<Result<'renameGroup'>>(() => {
          const { group, self } = member(groupId);
          if (!self.is_admin) return Promise.resolve({ status: 'forbidden' });
          const groupName = checkName(name, 30);
          if (groupName.status !== 'ok') return Promise.resolve({ status: 'invalid_group_name' });
          group.name = groupName.name;
          return Promise.resolve({ status: 'ok', name: group.name });
        }),
      ),

      leaveGroup: vi.fn<GameApi['leaveGroup']>((groupId) =>
        settle<Result<'leaveGroup'>>(() => {
          const { group, self } = member(groupId);
          leave(group, self);
          return Promise.resolve();
        }),
      ),

      expelMember: vi.fn<GameApi['expelMember']>((groupId, memberId) =>
        settle<Result<'expelMember'>>(() => {
          const { group, self } = member(groupId);
          if (!self.is_admin || self.member_id === memberId) {
            return Promise.resolve({ status: 'forbidden' });
          }
          const target = group.members.find((m) => m.member_id === memberId);
          if (target !== undefined) leave(group, target);
          return Promise.resolve({ status: 'ok' });
        }),
      ),
    },
  };
}
