import { readEmailUser, type EmailEnv } from './learningEmail';
import { claimUsername, publicProfile } from './publicProfile';

import { privateJson, readSmallJson, sameOrigin } from './http';

export async function accountProfile(request: Request, env: EmailEnv) {
  if (request.method !== 'GET' && request.method !== 'POST') return privateJson({ error: 'Метод недоступен' }, 405);
  if (request.method === 'POST' && !sameOrigin(request)) return privateJson({ error: 'Недопустимый источник запроса' }, 403);
  try {
    const user = await readEmailUser(request, env);
    if (!user || !env.DB) return privateJson({ error: 'Войди по подтверждённой почте.' }, 401);
    if (request.method === 'GET') {
      const profile = await publicProfile(env.DB, user.user_id);
      return privateJson({ username: profile?.username ?? null });
    }
    const body = await readSmallJson(request, 512);
    if (!body) return privateJson({ error: 'Некорректный запрос' }, 400);
    const result = await claimUsername(env.DB, user.user_id, body.username);
    return 'error' in result ? privateJson({ error: result.error }, result.status) : privateJson(result, 201);
  } catch {
    return privateJson({ error: 'Не удалось сохранить или загрузить имя. Попробуй ещё раз.' }, 503);
  }
}
