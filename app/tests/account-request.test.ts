import test from 'node:test';
import assert from 'node:assert/strict';
import { AccountRequestError, isAccountIdentity, isPublicProfile, readAccountJson } from '../src/utils/accountRequest';

const guest = { account: null, login: null };

test('a short interruption and a temporary server failure do not turn an account into a guest', async t => {
  const identity = { account: 'learner@example.test', login: 'email' };
  let attempt = 0;
  t.mock.method(globalThis, 'fetch', async (_path: string, options: RequestInit) => {
    assert.equal(options.cache, 'no-store');
    assert.equal(options.credentials, 'same-origin');
    attempt++;
    if (attempt === 1) throw new TypeError('Network unavailable');
    if (attempt === 2) return Response.json({ error: 'Unavailable' }, { status: 503 });
    return Response.json(identity);
  });
  assert.deepEqual(await readAccountJson('/api/account', new AbortController().signal, isAccountIdentity), identity);
  assert.equal(attempt, 3);
});

test('unexpected site HTML is retried and an explicit guest response is accepted', async t => {
  let calls = 0;
  const request = t.mock.method(globalThis, 'fetch', async () =>
    ++calls === 1 ? new Response('<html></html>') : Response.json(guest));
  assert.deepEqual(await readAccountJson('/api/account', new AbortController().signal, isAccountIdentity), guest);
  assert.equal(request.mock.callCount(), 2);
});

test('HTTP session rejection is returned immediately for the duel login prompt', async t => {
  const request = t.mock.method(globalThis, 'fetch', async () => Response.json({}, { status: 401 }));
  await assert.rejects(readAccountJson('/api/profile', new AbortController().signal, isPublicProfile),
    error => error instanceof AccountRequestError && error.status === 401);
  assert.equal(request.mock.callCount(), 1);
});

test('closing the panel cancels a pending retry', async t => {
  const controller = new AbortController();
  const request = t.mock.method(globalThis, 'fetch', async () => {
    queueMicrotask(() => controller.abort());
    return Response.json({}, { status: 503 });
  });
  await assert.rejects(readAccountJson('/api/account', controller.signal, isAccountIdentity), { name: 'AbortError' });
  assert.equal(request.mock.callCount(), 1);
});
