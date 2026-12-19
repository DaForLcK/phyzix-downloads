import { checkContestAnswer, compareContestScores, contestControlKey, contestQuestion, contestTasks, defaultContestMinutes, noTimedContestTasks, readContestSettings,
  type ContestSettings } from '../src/utils/contest';
import type { PracticeTask } from '../src/data/practiceTaskBank';
import { privateJson, readSmallJson, sameOrigin } from './http';
import { readEmailUser, type EmailEnv } from './learningEmail';
import type { LearningDB } from './learning';
import { publicProfile } from './publicProfile';
import { duelRatingFor, settleDuelRating } from './duelRating';

type Player = { id: string; name: string; played: number; score: number; scoreTime: number | null; answered?: boolean };
type Room = {
  code: string;
  settings: ContestSettings;
  questionIds: string[];
  host: Player;
  guest: Player | null;
  startsAt: number | null;
  expiresAt: number;
  canceled: boolean;
};
// Rooms created before the unlimited round stored full task objects. Read them
// by ID as well so a deploy does not cut off a duel that is already running.
type StoredRoom = Partial<Omit<Room, 'questionIds'>> & Pick<Room, 'code' | 'settings' | 'host' | 'guest' | 'startsAt' | 'expiresAt' | 'canceled'>
  & { questionIds?: string[]; questions?: PracticeTask[] };
type Row = { revision: number; state: string; rating_pending: number };
const waitingMs = 20 * 60_000;
const dayMs = 86_400_000;
const noRoom = () => privateJson({ error: 'Комната не найдена или время ожидания истекло.' }, 404);
const staleRoom = () => privateJson({ error: 'Набор задач обновился. Вернись к режимам и создай новую комнату.' }, 409);

function parseRoom(state: string): Room {
  const stored = JSON.parse(state) as StoredRoom;
  const questionIds = Array.isArray(stored.questionIds)
    ? stored.questionIds
    : (stored.questions ?? []).map(task => task.id);
  return {
    code: stored.code, settings: stored.settings, questionIds,
    host: stored.host, guest: stored.guest ?? null, startsAt: stored.startsAt ?? null,
    expiresAt: stored.expiresAt, canceled: Boolean(stored.canceled),
  };
}

function codeForRoom() {
  return Array.from(crypto.getRandomValues(new Uint8Array(5)), byte => byte.toString(16).padStart(2, '0')).join('').toUpperCase();
}

function playerFor(room: Room, id: string) {
  return room.host.id === id ? room.host : room.guest?.id === id ? room.guest : null;
}

function endTime(room: Room) {
  return room.startsAt === null ? null : room.startsAt + room.settings.minutes * 60_000;
}

function isComplete(room: Room, now: number) {
  const end = endTime(room);
  return end !== null && (now >= end || (room.host.played === room.questionIds.length && room.guest!.played === room.questionIds.length));
}

export async function contestDuel(request: Request, env: EmailEnv, tasksForGrade: (grade: number) => PracticeTask[]) {
  if (!['GET', 'POST'].includes(request.method)) return privateJson({ error: 'Метод недоступен' }, 405);
  if (request.method === 'POST' && !sameOrigin(request)) return privateJson({ error: 'Недопустимый источник запроса' }, 403);

  function resolveQuestions(room: Room): PracticeTask[] | null {
    const byId = new Map(tasksForGrade(room.settings.grade).map(task => [task.id, task]));
    const questions = room.questionIds.flatMap(id => byId.get(id) ?? []);
    return questions.length === room.questionIds.length ? questions : null;
  }

  function settleRoom(db: LearningDB, room: Room, revision: number, pending: boolean) {
    const guest = room.guest!;
    return settleDuelRating(db, {
      code: room.code, revision, hostId: room.host.id, guestId: guest.id,
      controlKey: contestControlKey(room.settings),
      hostResult: Math.sign(compareContestScores(room.host, guest)),
      bothAnswered: Boolean(room.host.answered && guest.answered),
    }, pending);
  }

  async function view(db: LearningDB, room: Room, row: Pick<Row, 'revision' | 'rating_pending'>, player: Player, now: number, feedback?: boolean): Promise<Response> {
    const questions = resolveQuestions(room);
    if (!questions) return staleRoom();
    const end = endTime(room);
    const phase = room.canceled || (!room.guest && now >= room.expiresAt) ? 'expired'
      : !room.guest ? 'waiting'
        : isComplete(room, now) ? 'finished'
          : now < room.startsAt! ? 'countdown' : 'active';
    const opponent = player === room.host ? room.guest : room.host;
    const result = phase === 'finished' && opponent ? Math.sign(compareContestScores(player, opponent)) : null;
    const record = result === null ? null : await settleRoom(db, room, row.revision, row.rating_pending === 1);
    if (result !== null && row.rating_pending === 1) {
      const latest = await db.prepare('SELECT state, revision, rating_pending FROM physics_duel WHERE code = ? AND revision <> ? ORDER BY revision DESC LIMIT 1')
        .bind(room.code, row.revision).first<Row>();
      if (latest) {
        const current = parseRoom(latest.state);
        const currentMember = playerFor(current, player.id);
        if (!currentMember) return noRoom();
        return view(db, current, latest, currentMember, now, feedback);
      }
    }
    const standing = ({ name, played, score }: Player) => ({ name, played, score });
    const personalRating = record && duelRatingFor(record, player.id === room.host.id);
    const opponentRating = record && duelRatingFor(record, player.id !== room.host.id);
    return privateJson({
      code: room.code, settings: room.settings, status: phase, now, startsAt: room.startsAt, endsAt: end, count: questions.length,
      canCancel: phase === 'waiting' && player === room.host,
      player: standing(player), opponent: opponent && standing(opponent), result,
      rating: record && { ...personalRating!, opponentRating: opponentRating!.rating, opponentChange: opponentRating!.change },
      question: phase === 'active' && player.played < questions.length ? contestQuestion(questions[player.played]) : null,
      ...(feedback === undefined ? {} : { correct: feedback }),
    });
  }

  function player(id: string, name: string): Player {
    return { id, name, played: 0, score: 0, scoreTime: null };
  }

  try {
    const db = env.DB;
    const user = await readEmailUser(request, env);
    if (!db || !user) return privateJson({ error: 'Войди по подтверждённой почте, чтобы участвовать в дуэли.' }, 401);
    const profile = await publicProfile(db, user.user_id);
    if (!profile) return privateJson({ error: 'Выбери имя пользователя в профиле.' }, 403);
    const url = new URL(request.url);
    const body = request.method === 'POST' ? await readSmallJson(request, 8400) : { action: 'view', code: url.searchParams.get('room') };
    if (!body) return privateJson({ error: 'Некорректный запрос' }, 400);
    const action = body.action;
    if (!['create', 'view', 'join', 'answer', 'cancel'].some(value => action === value)) return privateJson({ error: 'Неизвестное действие' }, 400);
    const code = typeof body.code === 'string' ? body.code.trim().toUpperCase() : '';
    if (action !== 'create' && !/^[0-9A-F]{10}$/.test(code)) return noRoom();
    const now = Date.now();

    if (action === 'create') {
      const settings = readContestSettings(body.settings);
      if (!settings) return privateJson({ error: 'Проверь настройки дуэли.' }, 400);
      const existing = await db.prepare('SELECT state, revision, rating_pending FROM physics_duel WHERE owner = ? AND open_until > ? LIMIT 1')
        .bind(user.user_id, now).first<Row>();
      if (existing) {
        const room = parseRoom(existing.state);
        return await view(db, room, existing, room.host, now);
      }
      const questions = contestTasks(tasksForGrade(settings.grade), settings);
      if (!questions.length) return privateJson({ error: noTimedContestTasks }, 422);
      await db.prepare('DELETE FROM physics_duel WHERE expires_at < ? AND rating_pending = 0').bind(now).run();
      const host = player(user.user_id, profile.username);
      const room: Room = { code: codeForRoom(), settings, questionIds: questions.map(task => task.id), host, guest: null, startsAt: null, canceled: false, expiresAt: now + waitingMs };
      const insert = await db.prepare(`INSERT OR IGNORE INTO physics_duel (code, owner, open_until, expires_at, state)
          SELECT ?, ?, ?, ?, ? WHERE NOT EXISTS (SELECT 1 FROM physics_duel WHERE owner = ? AND open_until > ?)`)
        .bind(room.code, user.user_id, room.expiresAt, room.expiresAt, JSON.stringify(room), user.user_id, now).run();
      return insert.meta.changes === 1 ? await view(db, room, { revision: 1, rating_pending: 0 }, host, now)
        : privateJson({ error: 'Комната уже создаётся. Попробуй ещё раз.' }, 409);
    }

    for (let attempt = 0; attempt < 4; attempt++) {
      const row = await db.prepare('SELECT state, revision, rating_pending FROM physics_duel WHERE code = ? AND expires_at > ?')
        .bind(code, Date.now()).first<Row>();
      if (!row) return noRoom();
      const room = parseRoom(row.state);
      const questions = resolveQuestions(room);
      if (!questions) return staleRoom();
      let member = playerFor(room, user.user_id);
      let openUntil = endTime(room) ?? room.expiresAt;
      let feedback: boolean | undefined;
      const receipt = Date.now();
      if (action === 'join' && !member) {
        if (room.canceled || room.guest || receipt >= room.expiresAt) return noRoom();
        room.guest = player(user.user_id, profile.username);
        room.startsAt = receipt + 5000;
        row.rating_pending = 1;
        openUntil = endTime(room)!;
        room.expiresAt = openUntil + dayMs;
        member = room.guest;
      } else {
        if (!member) return noRoom();
        if (action === 'view' || action === 'join') return await view(db, room, row, member, receipt);
        if (action === 'cancel') {
          if (member !== room.host || room.guest) return privateJson({ error: 'Дуэль уже началась.' }, 409);
          room.canceled = true;
          openUntil = receipt;
        }
        if (action === 'answer') {
          if (!room.guest || !room.startsAt || receipt < room.startsAt) return privateJson({ error: 'Дуэль ещё не началась.' }, 409);
          if (isComplete(room, receipt) || member.played >= questions.length || body.index !== member.played) {
            return await view(db, room, row, member, receipt);
          }
          const answers = body.answers;
          if (!Array.isArray(answers) || answers.length > 10 || answers.some(value => typeof value !== 'string' || value.length > 750)) {
            return privateJson({ error: 'Некорректный ответ' }, 400);
          }
          feedback = checkContestAnswer(questions[member.played], answers);
          member.answered = true;
          member.played++;
          if (feedback) {
            member.score++;
            member.scoreTime = receipt - room.startsAt;
          }
          if (isComplete(room, receipt)) openUntil = receipt;
        }
      }
      const updated = await db.prepare(`UPDATE physics_duel SET state = ?, revision = revision + 1,
          open_until = ?, expires_at = ?, rating_pending = ? WHERE code = ? AND revision = ?`)
        .bind(JSON.stringify(room), openUntil, room.expiresAt, row.rating_pending, code, row.revision).run();
      if (updated.meta.changes === 1) return await view(db, room, { ...row, revision: row.revision + 1 }, member, receipt, feedback);
    }
    return privateJson({ error: 'Данные комнаты обновились. Попробуй ещё раз.' }, 409);
  } catch {
    return privateJson({ error: 'Дуэли временно недоступны. Попробуй ещё раз.' }, 503);
  }
}

type Leader = { username: string; rating: number; games: number; wins: number; draws: number; losses: number };

const validControlKey = (value: string | null): value is string => !!value &&
  /^(?:7|8|9|10|11):(?:all|qualitative|quantitative):(?:all|easy|medium|hard):(?:5|10|20|30)$/.test(value);

export async function contestLeaderboard(request: Request, env: EmailEnv) {
  if (request.method !== 'GET') return privateJson({ error: 'Метод недоступен' }, 405);
  const db = env.DB;
  if (!db) return privateJson({ error: 'Рейтинг временно недоступен.' }, 503);
  try {
    // Both players may close the app before the server deadline. Settle those rooms on the next leaderboard visit.
    const now = Date.now();
    const { results: due } = await db.prepare(`SELECT state, revision FROM physics_duel
      WHERE rating_pending = 1 AND open_until <= ? ORDER BY open_until, code LIMIT 12`).bind(now)
      .all<Pick<Row, 'state' | 'revision'>>();
    for (const row of due) {
      const room = parseRoom(row.state);
      if (room.guest && isComplete(room, now)) {
        await settleDuelRating(db, {
          code: room.code, revision: row.revision, hostId: room.host.id, guestId: room.guest.id,
          controlKey: contestControlKey(room.settings),
          hostResult: Math.sign(compareContestScores(room.host, room.guest)),
          bothAnswered: Boolean(room.host.answered && room.guest.answered),
        }, true);
      }
    }
    const user = await readEmailUser(request, env);
    const requested = new URL(request.url).searchParams.get('control');
    let controlKey: string;
    if (requested === null) {
      // Without a chosen control show the most played one, or the starter control.
      const popular = await db.prepare(`SELECT control_key FROM physics_control_rating
        GROUP BY control_key ORDER BY SUM(rated_duels) DESC, control_key LIMIT 1`).first<{ control_key: string }>();
      controlKey = popular?.control_key ?? contestControlKey({ grade: 8, type: 'all', level: 'all', minutes: defaultContestMinutes });
    } else if (validControlKey(requested)) {
      controlKey = requested;
    } else {
      return privateJson({ error: 'Выбери настройки рейтингового контроля.' }, 400);
    }
    const [leaders, me] = await Promise.all([
      db.prepare(`SELECT p.username, r.rating, r.rated_duels AS games,
        COALESCE(SUM(CASE WHEN (d.host_id = r.user_id AND d.host_result = 1) OR (d.guest_id = r.user_id AND d.host_result = -1) THEN 1 ELSE 0 END), 0) AS wins,
        COALESCE(SUM(CASE WHEN d.host_result = 0 THEN 1 ELSE 0 END), 0) AS draws,
        COALESCE(SUM(CASE WHEN (d.host_id = r.user_id AND d.host_result = -1) OR (d.guest_id = r.user_id AND d.host_result = 1) THEN 1 ELSE 0 END), 0) AS losses
        FROM physics_control_rating r JOIN public_profile p ON p.user_id = r.user_id
        LEFT JOIN physics_duel_rating d ON d.control_key = r.control_key AND (d.host_id = r.user_id OR d.guest_id = r.user_id)
        WHERE r.control_key = ? AND r.rated_duels > 0 GROUP BY p.user_id
        ORDER BY r.rating DESC, r.rated_duels DESC, p.username LIMIT 20`).bind(controlKey).all<Leader>(),
      user ? db.prepare(`SELECT p.username, COALESCE(r.rating, 1000) AS rating, COALESCE(r.rated_duels, 0) AS games,
        COALESCE(SUM(CASE WHEN (d.host_id = p.user_id AND d.host_result = 1) OR (d.guest_id = p.user_id AND d.host_result = -1) THEN 1 ELSE 0 END), 0) AS wins,
        COALESCE(SUM(CASE WHEN d.host_result = 0 THEN 1 ELSE 0 END), 0) AS draws,
        COALESCE(SUM(CASE WHEN (d.host_id = p.user_id AND d.host_result = -1) OR (d.guest_id = p.user_id AND d.host_result = 1) THEN 1 ELSE 0 END), 0) AS losses
        FROM public_profile p LEFT JOIN physics_control_rating r ON r.user_id = p.user_id AND r.control_key = ?
        LEFT JOIN physics_duel_rating d ON d.control_key = ? AND (d.host_id = p.user_id OR d.guest_id = p.user_id)
        WHERE p.user_id = ? GROUP BY p.user_id`).bind(controlKey, controlKey, user.user_id).first<Leader>() : null,
    ]);
    return privateJson({ controlKey, leaders: leaders.results, me });
  } catch {
    return privateJson({ error: 'Рейтинг временно недоступен.' }, 503);
  }
}
