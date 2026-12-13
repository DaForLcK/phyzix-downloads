import type { LearningDB } from './learning';
import { verifyEmailCodeToken } from './supabaseEmailToken';
import { claimUsername } from './publicProfile';
import { readSmallJson } from './http';

export interface EmailEnv {
  DB?: LearningDB;
  LEARNING_SUPABASE_URL?: string;
  LEARNING_SUPABASE_PUBLISHABLE_KEY?: string;
  LEARNING_SUPABASE_JWKS?: string;
}

type EmailUser = { user_id: string; email: string };
type VerifiedProviderUser = { id?: string; email?: string; email_confirmed_at?: string; is_anonymous?: boolean };
const cookieName = '__Host-phyzix-learning';
const sessionSeconds = 30 * 24 * 60 * 60;
const hex = (bytes: Uint8Array) => Array.from(bytes, byte => byte.toString(16).padStart(2, '0')).join('');
const hash = async (value: string) => hex(new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(value))));

function config(env: EmailEnv) {
  const url = env.LEARNING_SUPABASE_URL?.trim().replace(/\/$/, '');
  const key = env.LEARNING_SUPABASE_PUBLISHABLE_KEY?.trim();
  return env.DB && url && /^https:\/\/[a-z0-9-]+\.supabase\.co$/.test(url) &&
    key && /^sb_publishable_[\w-]+$/.test(key) ? { url, key } : null;
}

function readToken(request: Request) {
  return request.headers.get('cookie')?.split(';').map(part => part.trim())
    .find(part => part.startsWith(cookieName + '='))?.slice(cookieName.length + 1);
}

function sessionCookie(value: string, seconds: number) {
  return cookieName + '=' + value + '; Path=/; Max-Age=' + seconds + '; Secure; HttpOnly; SameSite=Lax';
}

function response(value: unknown, status = 200, cookie?: string) {
  return Response.json(value, {
    status,
    headers: {
      'Cache-Control': 'private, no-store',
      'X-Content-Type-Options': 'nosniff',
      ...(cookie ? { 'Set-Cookie': cookie } : {}),
    },
  });
}

async function tokenHash(request: Request) {
  const token = readToken(request);
  return token && /^[a-f0-9]{64}$/.test(token) ? hash(token) : null;
}

export async function readEmailUser(request: Request, env: EmailEnv): Promise<EmailUser | null> {
  const settings = config(env);
  if (!settings || !env.DB) return null;
  const token = await tokenHash(request);
  if (!token) return null;
  const user = await env.DB.prepare('SELECT user_id, email FROM learning_email_session WHERE token_hash = ? AND expires_at > ?')
    .bind(token, Date.now()).first<EmailUser>();
  return user?.user_id.startsWith(settings.url + ':') ? user : null;
}

export async function learningEmail(request: Request, env: EmailEnv): Promise<Response> {
  const settings = config(env);
  if (request.method === 'GET') return response(settings);
  if (!['POST', 'DELETE'].includes(request.method)) return response({ error: 'Метод недоступен' }, 405);
  if (request.headers.get('origin') !== new URL(request.url).origin) return response({ error: 'Недопустимый источник запроса' }, 403);
  const db = env.DB;
  if (!settings || !db) return response({ error: 'Вход по почте пока недоступен' }, 503);

  let step = 'read session';
  try {
    const oldToken = await tokenHash(request);
    if (request.method === 'DELETE') {
      if (oldToken) await db.prepare('DELETE FROM learning_email_session WHERE token_hash = ?').bind(oldToken).run();
      return response({ signedInWithChatGPT: !!request.headers.get('oai-authenticated-user-id') }, 200, sessionCookie('', 0));
    }
    const authorization = request.headers.get('authorization') ?? '';
    if (authorization.length > 4096 || !/^Bearer [\w-]+\.[\w-]+\.[\w-]+$/.test(authorization)) {
      return response({ error: 'Подтверди адрес почты ещё раз' }, 401);
    }
    let username: unknown;
    let resetSessions = false;
    if (request.headers.get('content-type')?.startsWith('application/json')) {
      const body = await readSmallJson(request, 512);
      if (!body) return response({ error: 'Некорректная регистрация' }, 400);
      username = body.username;
      resetSessions = body.resetSessions === true && Object.keys(body).length === 1;
      if (!resetSessions && typeof username !== 'string') return response({ error: 'Введи имя пользователя.' }, 400);
    }
    step = 'verify Supabase session';
    const issuer = settings.url + '/auth/v1';
    let remote: Response | undefined;
    try {
      remote = await fetch(issuer + '/user', {
        headers: { apikey: settings.key, Authorization: authorization },
        redirect: 'error',
        signal: AbortSignal.timeout(8000),
      });
    } catch (error) {
      console.warn('PHYZIX could not reach Supabase Auth', error instanceof Error ? error.name : 'unknown');
    }

    let user: VerifiedProviderUser | null = null;
    if (remote?.ok) {
      user = await remote.json() as VerifiedProviderUser;
    } else if (remote && remote.status < 500) {
      return response({ error: 'Подтверди адрес почты ещё раз' }, 401);
    } else {
      const keys = env.LEARNING_SUPABASE_JWKS;
      if (keys) user = await verifyEmailCodeToken(authorization.slice('Bearer '.length), issuer, keys);
      if (!user) return response({ error: 'Сервис входа временно недоступен' }, 503);
    }
    if (!user || typeof user.id !== 'string' || !/^[\da-f-]{36}$/i.test(user.id) ||
      typeof user.email !== 'string' || user.email.length > 254 || !user.email_confirmed_at || user.is_anonymous) {
      return response({ error: 'Адрес почты не подтверждён' }, 403);
    }
    step = 'save confirmed session';
    const email = user.email.trim().toLowerCase();
    const id = settings.url + ':' + user.id;
    if (username !== undefined) {
      const result = await claimUsername(db, id, username);
      if ('error' in result) return response({ error: result.error }, result.status);
    }
    const platformId = request.headers.get('oai-authenticated-user-id');
    const platformEmail = request.headers.get('oai-authenticated-user-email')?.trim().toLowerCase();
    if (platformId && platformEmail && platformEmail === email) {
      await db.prepare(`INSERT INTO learning_program (user_id, revision, progress)
        SELECT ?, 1, progress FROM learning_program WHERE user_id = ? ON CONFLICT(user_id) DO NOTHING`)
        .bind(id, platformId).run();
    }

    const token = hex(crypto.getRandomValues(new Uint8Array(32)));
    const now = Date.now();
    await db.prepare('DELETE FROM learning_email_session WHERE expires_at <= ?').bind(now).run();
    if (resetSessions) await db.prepare('DELETE FROM learning_email_session WHERE user_id = ?').bind(id).run();
    else if (oldToken) await db.prepare('DELETE FROM learning_email_session WHERE token_hash = ?').bind(oldToken).run();
    await db.prepare('INSERT INTO learning_email_session (token_hash, user_id, email, expires_at) VALUES (?, ?, ?, ?)')
      .bind(await hash(token), id, email, now + 1000 * sessionSeconds).run();
    return response({ ok: true }, 200, sessionCookie(token, sessionSeconds));
  } catch (error) {
    console.error('PHYZIX email sign-in failed', step, error instanceof Error ? error.name : 'unknown');
    return response({ error: 'Не удалось сохранить вход. Попробуй ещё раз.' }, 503);
  }
}

