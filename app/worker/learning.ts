import { readEmailUser, type EmailEnv } from './learningEmail';
import { isProgram } from '../src/data/learningState';
import { canOpenStep, moscowDay, readSchoolProgram } from '../src/data/schoolProgress';

interface Statement {
  bind(...values: (string | number)[]): Statement;
  first<T>(): Promise<T | null>;
  all<T>(): Promise<{ results: T[] }>;
  run(): Promise<{ meta: { changes: number } }>;
}
export interface LearningDB { prepare(query: string): Statement }

const respond = (value: unknown, status = 200) =>
  Response.json(value, { status, headers: { 'Cache-Control': 'private, no-store', 'X-Content-Type-Options': 'nosniff' } });



async function accountIdentity(request: Request, env: EmailEnv) {
  const emailUser = await readEmailUser(request, env);
  if (emailUser) return { id: emailUser.user_id, account: emailUser.email, login: 'email' as const };
  const id = request.headers.get('oai-authenticated-user-id');
  if (!id) return null;
  return { id, account: request.headers.get('oai-authenticated-user-email') ?? 'Аккаунт ChatGPT', login: 'chatgpt' as const };
}

export async function accountStatus(request: Request, env: EmailEnv): Promise<Response> {
  if (request.method !== 'GET') return respond({ error: 'Метод недоступен' }, 405);
  try {
    const identity = await accountIdentity(request, env);
    return respond({ account: identity?.account ?? null, login: identity?.login ?? null });
  } catch {
    return respond({ error: 'Не удалось загрузить профиль' }, 503);
  }
}

export async function learningProgress(request: Request, env: EmailEnv): Promise<Response> {
  const db = env.DB;
  try {
    const credentials = await accountIdentity(request, env);
    if (request.method === 'GET' && !credentials) return respond({ account: null });
    if (!credentials) return respond({ error: 'Требуется вход' }, 401);
    if (!db) return respond({ error: 'Хранилище программы недоступно' }, 503);
    const { id: identity, account, login } = credentials;

    if (request.method === 'GET') {
      const row = await db.prepare('SELECT revision, progress FROM learning_program WHERE user_id = ?')
        .bind(identity).first<{ revision: number; progress: string }>();
      return respond({ account, login, revision: row?.revision ?? 0, program: row ? JSON.parse(row.progress) : null });
    }
    if (request.method !== 'PUT') return respond({ error: 'Метод недоступен' }, 405);
    if (request.headers.get('origin') !== new URL(request.url).origin) return respond({ error: 'Недопустимый источник запроса' }, 403);
    if (Number(request.headers.get('content-length')) > 160000) return respond({ error: 'Запрос слишком большой' }, 413);
    let body;
    try {
      const text = await request.text();
      if (new TextEncoder().encode(text).length > 160000) return respond({ error: 'Запрос слишком большой' }, 413);
      body = JSON.parse(text);
    } catch { return respond({ error: 'Некорректный запрос' }, 400); }
    const updated = readSchoolProgram(body?.program);
    if (!body || !Number.isSafeInteger(body.revision) || body.revision < 0 || !updated) {
      return respond({ error: 'Неверный формат прогресса' }, 400);
    }
    if ((body.login != null || body.account != null) && (body.login !== login || body.account !== account)) {
      return respond({ error: 'Аккаунт изменился. Обнови страницу, чтобы продолжить.' }, 409);
    }
    const progress = JSON.stringify(body.program);
    const revision = body.revision as number;
    if (!isProgram(body.program)) {
      const current = revision > 0 ? await db.prepare('SELECT revision, progress FROM learning_program WHERE user_id = ?')
        .bind(identity).first<{ revision: number; progress: string }>() : null;
      const previous = current?.revision === revision ? readSchoolProgram(JSON.parse(current.progress)) : null;
      const now = new Date();
      const today = moscowDay(now);
      if (updated.lastDay > today || (previous && (updated.grade !== previous.grade ||
        updated.index < previous.index || updated.index > previous.index + 1 ||
        (updated.index === previous.index && updated.lastDay !== previous.lastDay) ||
        (updated.index > previous.index && (!canOpenStep(previous, now) || updated.lastDay !== today))))) {
        return respond({ error: 'Следующий шаг доступен в новый день по московскому времени.' }, 409);
      }
    }
    const write = revision === 0
      ? db.prepare('INSERT INTO learning_program (user_id, revision, progress) VALUES (?, 1, ?) ON CONFLICT(user_id) DO NOTHING')
          .bind(identity, progress)
      : db.prepare('UPDATE learning_program SET progress = ?, revision = revision + 1 WHERE user_id = ? AND revision = ?')
          .bind(progress, identity, revision);
    const result = await write.run();
    return result.meta.changes === 1
      ? respond({ revision: revision + 1 })
      : respond({ error: 'Прогресс изменился на другом устройстве. Обнови страницу, чтобы продолжить.' }, 409);
  } catch {
    return respond({ error: 'Хранилище программы временно недоступно' }, 503);
  }
}

