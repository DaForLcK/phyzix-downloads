import { after, before, test } from 'node:test';
import assert from 'node:assert/strict';
import { spawn, type ChildProcess } from 'node:child_process';
import { resolve } from 'node:path';
let server: ChildProcess;
const origin = 'http://127.0.0.1:43129';
let logs = '';
before(async () => {
  server = spawn(process.execPath, ['--import', 'tsx', 'server.ts', '--production'], {
    cwd: resolve('.'), env: { ...process.env, PORT: '43129', GEMINI_API_KEY: '', NODE_ENV: 'production' },
    windowsHide: true, stdio: ['ignore', 'pipe', 'pipe'],
  });
  server.stdout?.on('data', data => logs += data);
  server.stderr?.on('data', data => logs += data);
  for (let i = 0; i < 100; i++) {
    if (server.exitCode !== null) throw new Error(logs);
    try { if ((await fetch(`${origin}/api/health`)).ok) return; } catch {}
    await new Promise(resolve => setTimeout(resolve, 100));
  }
  throw new Error(`Server did not start: ${logs}`);
});
after(() => server?.kill());
const post = (route: string, body: unknown) => fetch(origin + route, {
  method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body),
});
test('production serves the app at root, download page at /download, health status and PWA manifest', async () => {
  const app = await fetch(origin);
  assert.equal(app.status, 200);
  assert.match(await app.text(), /<div id="root"><\/div>/);
  const landing = await fetch(`${origin}/download/`);
  assert.equal(landing.status, 200);
  assert.match(await landing.text(), /Открыть веб-версию/);
  const downloadRedirect = await fetch(`${origin}/download`, { redirect: 'manual' });
  assert.equal(downloadRedirect.status, 308);
  assert.equal(downloadRedirect.headers.get('location'), '/download/');
  const appRedirect = await fetch(`${origin}/app/?section=theory`, { redirect: 'manual' });
  assert.equal(appRedirect.status, 308);
  assert.equal(appRedirect.headers.get('location'), '/?section=theory');
  const health = await fetch(`${origin}/api/health`);
  assert.equal(health.status, 200);
  assert.equal((await health.json()).status, 'ok');
  assert.equal((await (await fetch(`${origin}/api/status`)).json()).isLiveAI, false);
  assert.equal((await fetch(`${origin}/manifest.webmanifest`)).status, 200);
  assert.equal((await fetch(`${origin}/api/missing`)).status, 404);
});
test('chat rejects invalid bodies without crashing', async () => {
  for (const body of [{}, { messages: [null] }, { messages: [{ role: 'user', content: 42 }] }, { messages: [{ role: 'user', content: 'Привет' }], grade: 12 }]) {
    assert.equal((await post('/api/chat', body)).status, 400);
  }
});
test('offline chat is a complete SSE response clearly marked as reference material', async () => {
  const response = await post('/api/chat', { grade: 8, messages: [{ role: 'user', content: 'Закон Ома' }] });
  assert.equal(response.status, 200);
  assert.match(response.headers.get('content-type') || '', /text\/event-stream/);
  const body = await response.text();
  assert.match(body, /Справочный режим/);
  assert.match(body, /"done":true/);
});
test('quick explain validates input and returns reference text without a key', async () => {
  assert.equal((await post('/api/quick-explain', {})).status, 400);
  assert.equal((await post('/api/quick-explain', { title: 'Закон Ома', grade: 8 })).status, 200);
});
