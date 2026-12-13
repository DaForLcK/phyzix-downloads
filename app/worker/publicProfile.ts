import { readUsername } from '../src/utils/username';
import type { LearningDB } from './learning';

export async function publicProfile(db: LearningDB, userId: string) {
  return db.prepare('SELECT username FROM public_profile WHERE user_id = ?')
    .bind(userId).first<{ username: string }>();
}

export async function claimUsername(db: LearningDB, userId: string, value: unknown) {
  const username = readUsername(value);
  if (!username) return { error: 'Имя должно начинаться с латинской буквы. Используй 3–20 латинских букв, цифр или знаков подчёркивания.', status: 400 };
  await db.prepare('INSERT OR IGNORE INTO public_profile (user_id, username, created_at) VALUES (?, ?, ?)')
    .bind(userId, username, Date.now()).run();
  const current = await publicProfile(db, userId);
  if (current?.username === username) return { username };
  return current
    ? { error: 'У этого аккаунта уже есть имя. Войди по его почте.', status: 409 }
    : { error: 'Это имя уже занято. Выбери другое.', status: 409 };
}
