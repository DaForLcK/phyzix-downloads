import { accountProfile } from './accountProfile';
import { contestDuel, contestLeaderboard } from './contestDuel';
import { PRACTICE_TOPICS, type PracticeTask } from '../src/data/practiceTaskBank';
import { accountStatus, learningProgress } from './learning';
import { learningEmail, type EmailEnv } from './learningEmail';
import { generatePhysicsKnowledgeResponse } from './fallback';
export interface Asset { body: string; type: string; etag: string }
interface Env extends EmailEnv { GEMINI_API_KEY?: string; GEMINI_MODEL?: string }
interface Message { role: 'user' | 'model'; content: string; image?: { mimeType: string; data: string } }
const json = (value: unknown, status = 200) => Response.json(value, { status });
const validKey = (env: Env) => !!env.GEMINI_API_KEY && env.GEMINI_API_KEY !== 'MY_GEMINI_API_KEY' && env.GEMINI_API_KEY.trim().length > 10;
const validMessage = (value: unknown): value is Message => {
  if (!value || typeof value !== 'object') return false;
  const m = value as Message;
  if (!['user', 'model'].includes(m.role) || typeof m.content !== 'string' || m.content.length > 20000) return false;
  if (m.image && (m.role !== 'user' || !['image/jpeg','image/png','image/webp','image/heic','image/heif'].includes(m.image.mimeType) || typeof m.image.data !== 'string' || m.image.data.length > 12 * 1024 * 1024 || !/^[A-Za-z0-9+/]+={0,2}$/.test(m.image.data))) return false;
  return !!m.content.trim() || !!m.image;
};
async function answer(messages: Message[], grade: number, env: Env): Promise<string | null> {
  if (!validKey(env)) return null;
  try {
    const model = env.GEMINI_MODEL || 'gemini-3.8-flash';
    const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`, {
      method: 'POST', headers: { 'Content-Type': 'application/json', 'x-goog-api-key': env.GEMINI_API_KEY! },
      signal: AbortSignal.timeout(45000),
      body: JSON.stringify({ systemInstruction: { parts: [{ text: `Ты — наставник по физике для ${grade} класса. Объясняй по-русски понятно и научно корректно. Для задач показывай дано, формулы, расчёт, единицы и ответ. Если данных недостаточно, уточни. Не выдавай бытовые догадки за законы. Выделяй формулы жирным.` }] }, contents: messages.slice(-6).map(m => ({ role: m.role, parts: [ ...(m.image ? [{ inlineData: m.image }] : []), ...(m.content ? [{ text: m.content }] : []) ] })) }),
    });
    if (!response.ok) return null;
    const data = await response.json() as { candidates?: { content?: { parts?: { text?: string }[] } }[] };
    return data.candidates?.[0]?.content?.parts?.map(part => part.text || '').join('') || null;
  } catch { return null; }
}
export function createWorker(assets: Record<string, Asset>) {
  const pools = new Map<number, PracticeTask[]>();
  function sendAsset(request: Request, asset: Asset | undefined, assetPath: string) {
    if (!asset) return new Response('Not found', { status: 404 });
    const headers = { 'Content-Type': asset.type, 'Cache-Control': assetPath.startsWith('/assets/') ? 'public,max-age=31536000,immutable' : 'no-cache', 'X-Content-Type-Options': 'nosniff', ETag: asset.etag };
    if (request.headers.get('if-none-match') === asset.etag) return new Response(null, { status: 304, headers });
    return new Response(request.method === 'HEAD' ? null : Uint8Array.from(atob(asset.body), c => c.charCodeAt(0)), { headers });
  }
  const bankPaths = new Map(Object.keys(assets).filter(path => /^\/practice-bank\/[a-f0-9]{12}\//.test(path))
    .map(path => [path.split('/').at(-1)?.replace(/\.json$/, ''), path]));
  function tasksForGrade(grade: number) {
    const cached = pools.get(grade);
    if (cached) return cached;
    const decoder = new TextDecoder();
    const eligible = PRACTICE_TOPICS.filter(topic => topic.grade === grade);
    const tasks = eligible.flatMap(topic => {
      const file = bankPaths.get(topic.id);
      if (!file) return [];
      const bytes = Uint8Array.from(atob(assets[file].body), char => char.charCodeAt(0));
      return (JSON.parse(decoder.decode(bytes)) as { tasks: PracticeTask[] }).tasks;
    });
    pools.set(grade, tasks);
    return tasks;
  }
  return { async fetch(request: Request, env: Env = {}): Promise<Response> {
    const url = new URL(request.url);
    const path = url.pathname;
    if (path === '/api/profile') return accountProfile(request, env);
    if (path === '/api/duel') return contestDuel(request, env, tasksForGrade);
    if (path === '/api/duel/rating') return contestLeaderboard(request, env);
    if (path === '/api/account') return accountStatus(request, env);
    if (path === '/api/learning/email') return learningEmail(request, env);
    if (path === '/api/learning') return learningProgress(request, env);
    if (path.startsWith('/api/')) {
      if (request.method === 'GET' && path === '/api/health') return json({ status: 'ok', service: 'PHYZIX' });
      if (request.method === 'GET' && path === '/api/status') return json({ isLiveAI: validKey(env), model: env.GEMINI_MODEL || 'gemini-3.8-flash', mode: validKey(env) ? 'online_neural' : 'offline_preview' });
      if (request.method !== 'POST' || !['/api/chat', '/api/quick-explain'].includes(path)) return json({ error: 'Маршрут API не найден' }, 404);
      if (Number(request.headers.get('content-length')) > 15 * 1024 * 1024) return json({ error: 'Слишком большой запрос' }, 413);
      let data: Record<string, unknown>;
      try {
        const text = await request.text();
        if (new TextEncoder().encode(text).length > 15 * 1024 * 1024) return json({ error: 'Слишком большой запрос' }, 413);
        const parsed = JSON.parse(text);
        if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return json({ error: 'Некорректный запрос' }, 400);
        data = parsed;
      } catch { return json({ error: 'Некорректный JSON' }, 400); }
      const grade = Number(data.grade ?? 8);
      if (![7,8,9,10,11].includes(grade)) return json({ error: 'Укажите класс от 7 до 11' }, 400);
      if (path === '/api/quick-explain') {
        if (typeof data.title !== 'string' || !data.title.trim() || data.title.length > 1000) return json({ error: 'Укажите название формулы' }, 400);
        const live = await answer([{ role: 'user', content: data.title }], grade, env);
        return json({ text: live || 'Справочный режим.\n\n' + generatePhysicsKnowledgeResponse(data.title, String(grade), 'all') });
      }
      const messages = data.messages;
      if (!Array.isArray(messages) || !messages.length || messages.length > 100 || !messages.every(validMessage) || messages.at(-1)?.role !== 'user') return json({ error: 'Некорректные сообщения' }, 400);
      const live = await answer(messages, grade, env);
      const last = messages.at(-1)!;
      const text = live || 'Справочный режим. Помощник использует готовые объяснения и расчёты по поддерживаемым темам. Фотографии не распознаются.\n\n' + generatePhysicsKnowledgeResponse(last.content, String(grade), 'all', messages.slice(0, -1).filter(m => m.role === 'user' && !/^(?:дай похожую задачу|объясни ещё проще|а почему именно|приведи пример|как проверить этот закон)/i.test(m.content)).at(-1)?.content || '');
      return new Response(`data: ${JSON.stringify({ text })}\n\ndata: {"done":true}\n\n`, { headers: { 'Content-Type': 'text/event-stream; charset=utf-8', 'Cache-Control': 'no-cache' } });
    }
    if (!['GET','HEAD'].includes(request.method)) return new Response('Method not allowed', { status: 405, headers: { Allow: 'GET, HEAD' } });
    const redirect = (location: string) => new Response(null, { status: 308, headers: { Location: location } });
    if (path === '/download') return redirect('/download/' + url.search);
    if (path === '/download/' || path === '/download/index.html') {
      const landing = assets['/landing/index.html'];
      return landing ? sendAsset(request, landing, '/landing/index.html') : new Response('Not found', { status: 404 });
    }
    const landingFiles: Record<string, string> = {
      '/download/style.css': '/landing/style.css',
      '/download/logo.png': '/landing/logo.png',
    };
    const landingPath = landingFiles[path];
    if (landingPath && assets[landingPath]) return sendAsset(request, assets[landingPath], landingPath);
    if (path.startsWith('/download/')) return new Response('Not found', { status: 404 });
    if (path === '/app/sw.js' && assets['/legacy/sw.js']) return sendAsset(request, assets['/legacy/sw.js'], '/legacy/sw.js');
    if (path === '/app' || path === '/app/') return redirect('/' + url.search);
    if (path.startsWith('/app/')) return redirect('/' + path.slice('/app/'.length) + url.search);
    const assetPath = path === '/' ? '/index.html' : path;
    const asset = assets[assetPath] || (!path.split('/').at(-1)?.includes('.') && path !== '/download' ? assets['/index.html'] : null);
    if (!asset) return new Response('Not found', { status: 404 });
    return sendAsset(request, asset, assetPath);
  } };
}
