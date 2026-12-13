import test from 'node:test';
import assert from 'node:assert/strict';
import { createWorker } from '../worker/index';
const worker = createWorker({ '/index.html': { body: btoa('<html lang="ru">PHYZIX</html>'), type: 'text/html', etag: '"test"' } });
const send = (path: string, data: unknown) => worker.fetch(new Request('https://example.test' + path, { method: 'POST', body: JSON.stringify(data) }));
test('Worker serves the page, HEAD, conditional requests and missing assets', async () => {
  assert.match(await (await worker.fetch(new Request('https://example.test/'))).text(), /PHYZIX/);
  assert.equal((await worker.fetch(new Request('https://example.test/no-file.js'))).status, 404);
  assert.equal(await (await worker.fetch(new Request('https://example.test/', {method:'HEAD'}))).text(), '');
  assert.equal((await worker.fetch(new Request('https://example.test/', {headers:{'if-none-match':'"test"'}}))).status, 304);
});
test('Worker API validates messages and offers honest offline answers', async () => {
  assert.equal((await send('/api/chat', {messages:[null]})).status, 400);
  assert.equal((await send('/api/chat', {messages:[{role:'user',content:'Закон Ома'}],grade:4})).status, 400);
  assert.match(await (await send('/api/chat', {messages:[{role:'user',content:'Закон Ома'}]})).text(), /Справочный режим/);
  assert.equal((await send('/api/quick-explain', {})).status, 400);
  assert.equal((await worker.fetch(new Request('https://example.test/api/missing'))).status, 404);
});
test('diffusion uses live lab context and offers a related exercise after follow-ups', async () => {
  const prompt = { role: 'user', content: 'Объясни диффузию и броуновское движение для 7 класса. В симуляторе температура T = 300 К, среда: жидкость.' };
  const first = await (await send('/api/chat', { grade: 8, messages: [prompt] })).text();
  assert.match(first, /Диффузия · 7 класс/);
  assert.match(first, /300 К.*жидкость/);
  const next = await (await send('/api/chat', { messages: [prompt, { role: 'user', content: 'А почему именно так происходит?' }, {role:'user',content:'Дай похожую задачу с решением'}] })).text();
  assert.match(next, /Решение.*t₂\/t₁/);
});

test('tanker explanation uses displacement from the preset question', async () => {
  const r = await send('/api/chat', { grade: 7, messages: [{ role: 'user', content: 'Объясни закон Архимеда на примере стального танкера водоизмещением 200 000 тонн.' }] });
  const text = (await r.text()).replace(/[\u00a0\u202f]/g, ' ');
  assert.match(text, /200 000 тонн/);
  assert.doesNotMatch(text, /100 000 тонн/);
});
