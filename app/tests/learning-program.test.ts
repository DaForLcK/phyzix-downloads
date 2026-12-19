import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import { createWorker } from '../worker/index';
import type { PracticeTask } from '../src/data/practiceTaskBank';
import { platformAuthNavigation } from '../src/utils/pageAddress';
import { correct, diagnostic, goals, paces, quizFor, sessions } from '../src/data/learningProgram';
import { advanceLesson, initialLessonProgress, makeLessonCards } from '../src/data/lessonPath';
import { canStudy, checkQuiz, completeSession, meetsThreshold, startProgram } from '../src/data/learningState';

test('daily lessons advance at most once and keep the same session after skipped days', () => {
  const start = startProgram('step', 'high');
  assert.equal(start.entry, null);
  const monday = new Date(2026, 11, 7, 10);
  const tuesday = new Date(2026, 11, 8, 10);
  const thursday = new Date(2026, 11, 10, 10);
  assert.equal(sessions[start.index].id, 'surface');
  const next = completeSession(start, monday);
  assert.equal(sessions[next.index].id, 'hydraulics');
  assert.equal(canStudy(next, monday), false);
  assert.equal(completeSession(next, monday), next);
  assert.equal(canStudy(next, tuesday), true);
  assert.equal(sessions[next.index].id, 'hydraulics');
  assert.equal(sessions[completeSession(next, thursday).index].kind, 'test');
});

test('each control covers its skills, accepts 9 of 10 and retries with different prompts', () => {
  assert.notDeepEqual(diagnostic().map(item => item.question.prompt), diagnostic(true).map(item => item.question.prompt));
  for (const session of sessions) {
    const first = quizFor(session, 0);
    const second = quizFor(session, 1);
    assert.ok(second.every(item => !first.some(earlier => earlier.question.prompt === item.question.prompt)));
    const answers = first.map(item => item.question.answers[0]);
    assert.ok(meetsThreshold(checkQuiz(first, answers)));
    answers[0] = 'не знаю';
    assert.equal(meetsThreshold(checkQuiz(first, answers)), session.kind === 'test');
    answers[1] = 'не знаю';
    assert.equal(meetsThreshold(checkQuiz(first, answers)), false);
    if (session.kind === 'test') assert.equal(new Set(first.map(item => item.skill)).size, 2);
  }
});

function learningDatabase() {
  const sqlite = new DatabaseSync(':memory:');
  for (const migration of ['0000_learning_program.sql', '0001_learning_email.sql', '0002_public_profiles_and_duels.sql', '0003_duel_ratings.sql', '0004_control_ratings.sql']) {
    sqlite.exec(readFileSync(new URL('../drizzle/' + migration, import.meta.url), 'utf8'));
  }
  return {
    sqlite,
    DB: {
      prepare(query: string) {
        const statement = sqlite.prepare(query);
        const bound = (...values: (string | number)[]) => ({
          bind: bound,
          async first<T>() { return (statement.get(...values) ?? null) as T | null; },
          async all<T>() { return { results: statement.all(...values) as T[] }; },
          async run() { return { meta: { changes: Number(statement.run(...values).changes) } }; },
        });
        return bound();
      },
    },
  };
}

test('learning accounts isolate progress and reject stale edits', async t => {
  const { sqlite, DB } = learningDatabase();
  t.after(() => sqlite.close());
  const env = { DB };
  const worker = createWorker({});
  const url = 'https://example.test/api/learning';
  const program = startProgram('steady', 'medium');
  const existingProgram = startProgram('steady', 'medium', [true, false, true, false]);
  function request(id?: string, payload?: unknown, origin = 'https://example.test') {
    const headers = new Headers({ origin });
    if (id) headers.set('oai-authenticated-user-id', id);
    return worker.fetch(new Request(url, { headers, ...(payload ? { method: 'PUT', body: JSON.stringify(payload) } : {}) }), env);
  }
  assert.deepEqual(await (await request()).json(), { account: null });
  assert.equal((await request(undefined, { revision: 0, program })).status, 401);
  assert.equal((await request('first', { revision: 0, program }, 'https://other.test')).status, 403);
  assert.equal((await request('first', { revision: 0, program: { grade: 9 } })).status, 400);
  assert.deepEqual(await (await request('first', { revision: 0, program })).json(), { revision: 1 });
  assert.equal((await request('first', { revision: 0, program })).status, 409);
  const loaded = await request('first');
  assert.equal(loaded.headers.get('cache-control'), 'private, no-store');
  assert.deepEqual((await loaded.json()).program, program);
  assert.equal((await (await request('second')).json()).program, null);
  assert.equal((await request('second', { revision: 0, program: existingProgram })).status, 200);
  assert.deepEqual((await (await request('second')).json()).program, existingProgram);
  const next = completeSession(program);
  assert.deepEqual(await (await request('first', { revision: 1, program: next })).json(), { revision: 2 });
  assert.deepEqual((await (await request('first')).json()).program, next);
});


test('all lessons combine prediction, simulation and checked practice at every learning level', () => {
  for (const pace of paces) for (const goal of goals) {
    const program = startProgram(pace, goal);
    for (const session of sessions.filter(item => item.kind === 'lesson')) {
      const cards = makeLessonCards(session, program);
      const experiment = cards.findIndex(card => card.kind === 'experiment');
      assert.ok(experiment >= 1);
      const forecast = cards[experiment - 1];
      assert.ok(forecast.kind === 'exercise' && forecast.choices?.includes(forecast.question.answers[0]));
      assert.ok(cards.slice(experiment + 1).every(card => card.kind === 'exercise' && correct(card.question.answers[0], card.question)));
      assert.ok(cards.length <= 8);
    }
  }
});

test('wrong exercises return after the main path and leave the queue only when corrected', () => {
  const first = advanceLesson(initialLessonProgress, 4, false);
  const second = advanceLesson(first, 4, true);
  const third = advanceLesson(second, 4, false);
  const review = advanceLesson(third, 4, true);
  assert.deepEqual(review.pending, [0, 2]);
  assert.equal(review.position, 4);
  const retry = advanceLesson(review, 4, false);
  assert.deepEqual(retry.pending, [2, 0]);
  const corrected = advanceLesson(advanceLesson(retry, 4, true), 4, true);
  assert.deepEqual(corrected.pending, []);
  assert.deepEqual(corrected.firstMisses, [0, 2]);
});

test('email sign-in accepts verified users, restores their progress and revokes sessions on logout', async t => {
  const { sqlite, DB } = learningDatabase();
  t.after(() => sqlite.close());

  const worker = createWorker({});
  const site = 'https://example.test';
  const provider = 'https://phyzix-test.supabase.co';
  const env = { DB, LEARNING_SUPABASE_URL: provider, LEARNING_SUPABASE_PUBLISHABLE_KEY: 'sb_publishable_test' };
  const authorized = { 'oai-authenticated-user-id': 'legacy', 'oai-authenticated-user-email': 'learner@example.test' };
  const user = { id: '01234567-89ab-cdef-0123-456789abcdef', email: 'learner@example.test', email_confirmed_at: '2026-12-03' };
  const checkUser = t.mock.method(globalThis, 'fetch', async (url: string, init: RequestInit) => {
    assert.equal(url, provider + '/auth/v1/user');
    const auth = new Headers(init.headers).get('authorization');
    if (auth === 'Bearer verified.jwt.token') return Response.json(user);
    if (auth === 'Bearer unconfirmed.jwt.token') return Response.json({ ...user, email_confirmed_at: null });
    return new Response(null, { status: 401 });
  });

  function send(path: string, method = 'GET', headers = {}, body?: unknown, settings = env) {
    return worker.fetch(new Request(site + path, {
      method, headers: { origin: site, ...headers }, ...(body ? { body: JSON.stringify(body) } : {}),
    }), settings);
  }
  async function createSession(token: string) {
    return send('/api/learning/email', 'POST', { ...authorized, authorization: 'Bearer ' + token });
  }
  assert.equal(await (await send('/api/learning/email', 'GET', {}, undefined, { ...env, LEARNING_SUPABASE_PUBLISHABLE_KEY: '' })).json(), null);
  const guestProfile = await send('/api/account');
  assert.equal(guestProfile.headers.get('cache-control'), 'private, no-store');
  assert.deepEqual(await guestProfile.json(), { account: null, login: null });
  assert.deepEqual(await (await send('/api/account', 'GET', authorized)).json(), { account: user.email, login: 'chatgpt' });
  assert.equal((await send('/api/account', 'POST')).status, 405);
  const config = await send('/api/learning/email');
  assert.equal(config.headers.get('cache-control'), 'private, no-store');
  assert.deepEqual(await config.json(), { url: provider, key: 'sb_publishable_test' });
  assert.equal((await send('/api/learning/email', 'POST', { origin: 'https://other.example' })).status, 403);
  assert.equal((await createSession('fake.jwt.token')).status, 401);
  assert.equal((await createSession('unconfirmed.jwt.token')).status, 403);

  const firstProgram = startProgram('fast', 'high');
  const secondProgram = completeSession(firstProgram);
  assert.equal((await send('/api/learning', 'PUT', authorized, { revision: 0, program: firstProgram })).status, 200);
  const verified = await createSession('verified.jwt.token');
  assert.equal(verified.status, 200);
  const header = verified.headers.get('set-cookie')!;
  assert.match(header, /^__Host-phyzix-learning=[a-f0-9]{64}; Path=\/; Max-Age=\d+; Secure; HttpOnly; SameSite=Lax$/);
  const cookie = header.split(';')[0];
  assert.deepEqual(await (await send('/api/account', 'GET', { cookie })).json(), { account: user.email, login: 'email' });
  const stored = sqlite.prepare('SELECT token_hash FROM learning_email_session').get();
  assert.ok(!header.includes(String(stored?.token_hash)));
  assert.deepEqual(await (await send('/api/learning', 'GET', { cookie })).json(), {
    account: user.email, login: 'email', revision: 1, program: firstProgram,
  });
  assert.equal((await send('/api/learning', 'PUT', authorized, { revision: 1, program: secondProgram, account: user.email, login: 'email' })).status, 409);
  assert.equal((await send('/api/learning', 'PUT', { cookie }, { revision: 1, program: secondProgram, account: user.email, login: 'email' })).status, 200);

  const otherDevice = await createSession('verified.jwt.token');
  const secondCookie = otherDevice.headers.get('set-cookie')!.split(';')[0];
  assert.deepEqual((await (await send('/api/learning', 'GET', { cookie: secondCookie })).json()).program, secondProgram);
  const exit = await send('/api/learning/email', 'DELETE', { cookie });
  assert.match(exit.headers.get('set-cookie') ?? '', /Max-Age=0/);
  assert.deepEqual(await (await send('/api/account', 'GET', { cookie })).json(), { account: null, login: null });
  assert.deepEqual(await (await send('/api/learning', 'GET', { cookie })).json(), { account: null });
  assert.deepEqual((await (await send('/api/learning', 'GET', { cookie: secondCookie })).json()).program, secondProgram);
  const reset = await send('/api/learning/email', 'POST',
    { authorization: 'Bearer verified.jwt.token', 'content-type': 'application/json' }, { resetSessions: true });
  assert.equal(reset.status, 200);
  assert.deepEqual(await (await send('/api/account', 'GET', { cookie: secondCookie })).json(), { account: null, login: null });
  const resetCookie = reset.headers.get('set-cookie')!.split(';')[0];
  assert.deepEqual((await (await send('/api/learning', 'GET', { cookie: resetCookie })).json()).program, secondProgram);
  assert.equal(checkUser.mock.callCount(), 5);
});

test('installed app leaves sign-in, sign-out and callbacks to the hosting platform', () => {
  for (const route of ['/signin-with-chatgpt?return_to=%2F', '/signout-with-chatgpt?return_to=%2F', '/callback?code=example', '/callback/']) {
    assert.ok(platformAuthNavigation.test(route), route);
  }
  assert.equal(platformAuthNavigation.test('/?section=learning'), false);
  assert.equal(platformAuthNavigation.test('/catalog?topic=g7-5'), false);
});

test('email sign-in verifies a recent signed code token when Supabase Auth cannot be reached', async t => {
  const { sqlite, DB } = learningDatabase();
  t.after(() => sqlite.close());

  const { publicKey, privateKey } = await crypto.subtle.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, true, ['sign', 'verify']);
  const jwk = { ...await crypto.subtle.exportKey('jwk', publicKey), kid: 'test-key' };
  const worker = createWorker({});
  const site = 'https://example.test';
  const provider = 'https://phyzix-test.supabase.co';
  const env = {
    DB, LEARNING_SUPABASE_URL: provider, LEARNING_SUPABASE_PUBLISHABLE_KEY: 'sb_publishable_test',
    LEARNING_SUPABASE_JWKS: JSON.stringify({ keys: [jwk] }),
  };
  const now = Math.floor(Date.now() / 1000);
  const claims = {
    iss: provider + '/auth/v1', sub: '01234567-89ab-cdef-0123-456789abcdef', aud: 'authenticated',
    role: 'authenticated', email: 'learner@example.test', is_anonymous: false,
    exp: now + 600, iat: now, amr: [{ method: 'otp', timestamp: now }],
  };
  let outage = true;
  t.mock.method(globalThis, 'fetch', async () => {
    if (outage) throw new TypeError('Network unavailable');
    return new Response(null, { status: 401 });
  });
  const encode = (value: object) => Buffer.from(JSON.stringify(value)).toString('base64url');
  async function sign(overrides: Partial<typeof claims> = {}, kid = 'test-key') {
    const unsigned = encode({ alg: 'ES256', kid }) + '.' + encode({ ...claims, ...overrides });
    const signature = await crypto.subtle.sign({ name: 'ECDSA', hash: 'SHA-256' }, privateKey, Buffer.from(unsigned));
    return unsigned + '.' + Buffer.from(signature).toString('base64url');
  }
  async function createSession(token: string) {
    return worker.fetch(new Request(site + '/api/learning/email', {
      method: 'POST', headers: { origin: site, authorization: 'Bearer ' + token },
    }), env);
  }

  const token = await sign();
  const [header, , signature] = token.split('.');
  assert.equal((await createSession(header + '.' + encode({ ...claims, email: 'other@example.test' }) + '.' + signature)).status, 503);
  assert.equal((await createSession(await sign({}, 'unknown-key'))).status, 503);
  assert.equal((await createSession(await sign({ iss: 'https://other.example/auth/v1' }))).status, 503);
  assert.equal((await createSession(await sign({ exp: now - 1 }))).status, 503);
  assert.equal((await createSession(await sign({ amr: [{ method: 'password', timestamp: now }] }))).status, 503);
  assert.equal((await createSession(await sign({ amr: [{ method: 'otp', timestamp: now - 901 }] }))).status, 503);
  assert.equal((await createSession(await sign({ is_anonymous: true }))).status, 503);

  const confirmed = await createSession(token);
  assert.equal(confirmed.status, 200);
  const cookie = confirmed.headers.get('set-cookie')!.split(';')[0];
  const profile = await worker.fetch(new Request(site + '/api/account', { headers: { cookie } }), env);
  assert.deepEqual(await profile.json(), { account: 'learner@example.test', login: 'email' });
  outage = false;
  assert.equal((await createSession(token)).status, 401);
});

test('email registration assigns one case-insensitive username and gates duel access', async t => {
  const { sqlite, DB } = learningDatabase();
  t.after(() => sqlite.close());

  const now = 1_800_000_000_000;
  let time = now;
  t.mock.method(Date, 'now', () => time);
  const publisher = 'https://phyzix-test.supabase.co';
  const site = 'https://example.test';
  const env = { DB, LEARNING_SUPABASE_URL: publisher, LEARNING_SUPABASE_PUBLISHABLE_KEY: 'sb_publishable_test' };
  const id = (number: number) => '01234567-89ab-cdef-0123-456789abcde' + number;
  t.mock.method(globalThis, 'fetch', async (_url: string, init: RequestInit) => {
    const number = Number(new Headers(init.headers).get('authorization')?.at(-1));
    return Response.json({ id: id(number), email: `learner${number}@example.test`, email_confirmed_at: '2026-12-03' });
  });

  const base: PracticeTask = {
    id: 'one', topicId: 'pressure-7', topicTitle: 'Давление', grade: 7, type: 'quantitative', difficulty: 'easy',
    numberInTier: 1, indexInTopic: 1, title: 'Давление воды', condition: 'Найди давление воды.', unit: 'Па',
    acceptableAnswers: ['5000'], hint: '', solution: 'Давление равно произведению плотности, глубины и g.',
  };
  const second = { ...base, id: 'two', condition: 'Найди давление на опору.' };
  const asset = { body: Buffer.from(JSON.stringify({ tasks: [base, second, { ...base, id: 'different', difficulty: 'hard' }] })).toString('base64'),
    type: 'application/json', etag: '"tasks"' };
  const worker = createWorker({ '/practice-bank/aaaaaaaaaaaa/pressure-7.json': asset });

  function api(path: string, body?: unknown, cookie?: string, headers = {}) {
    return worker.fetch(new Request(site + path, { method: body === undefined ? 'GET' : 'POST',
      headers: { origin: site, ...(cookie ? { cookie } : {}), ...(body === undefined ? {} : { 'content-type': 'application/json' }), ...headers },
      ...(body === undefined ? {} : { body: JSON.stringify(body) }) }), env);
  }

  async function register(number: number, username: string) {
    return api('/api/learning/email', { username }, undefined, { authorization: `Bearer confirmed.jwt.number${number}` });
  }

  assert.equal((await api('/api/profile')).status, 401);
  assert.equal((await register(1, 'admin')).status, 400);
  const hostSession = await register(1, 'Alice');
  assert.equal(hostSession.status, 200);
  const host = hostSession.headers.get('set-cookie')!.split(';')[0];
  assert.deepEqual(await (await api('/api/profile', undefined, host)).json(), { username: 'alice' });
  assert.equal((await register(2, 'ALICE')).status, 409);
  assert.equal((await api('/api/profile', { username: 'renamed' }, host)).status, 409);
  const guestSession = await register(2, 'bob');
  const guest = guestSession.headers.get('set-cookie')!.split(';')[0];
  const strangerSession = await register(3, 'carlos');
  const stranger = strangerSession.headers.get('set-cookie')!.split(';')[0];

  const settings = { grade: 7, type: 'quantitative', level: 'easy', minutes: 30 };
  assert.equal((await api('/api/duel', { action: 'create', settings }, host, { origin: 'https://else.test' })).status, 403);
  for (const minutes of [0, 7, '10']) {
    assert.equal((await api('/api/duel', { action: 'create', settings: { ...settings, minutes } }, host)).status, 400);
  }
  const created = await (await api('/api/duel', { action: 'create', settings }, host)).json();
  assert.equal(created.status, 'waiting');
  assert.equal(created.count, 2);
  assert.equal(created.question, null);
  const { code } = created;
  assert.equal((await api('/api/duel?room=' + code, undefined, stranger)).status, 404);

  const joined = await (await api('/api/duel', { action: 'join', code }, guest)).json();
  assert.equal(joined.status, 'countdown');
  assert.equal(joined.startsAt, now + 5000);
  assert.equal(joined.endsAt, joined.startsAt + 1_800_000);
  assert.equal(joined.question, null);
  assert.equal((await api('/api/duel', { action: 'join', code }, stranger)).status, 404);
  assert.equal((await api('/api/duel', { action: 'answer', code, index: 0, answers: ['5 кПа'] }, host)).status, 409);

  const viewFor = (cookie: string) => api('/api/duel?room=' + code, undefined, cookie).then(response => response.json());
  time = joined.startsAt - 1;
  for (const view of await Promise.all([viewFor(host), viewFor(guest)])) {
    assert.equal(view.status, 'countdown');
    assert.equal(view.startsAt, joined.startsAt);
    assert.equal(view.endsAt, joined.endsAt);
    assert.equal(view.question, null);
  }

  time = joined.startsAt;
  const [hostView, guestView] = await Promise.all([viewFor(host), viewFor(guest)]);
  assert.equal(hostView.status, 'active');
  assert.equal(guestView.status, 'active');
  assert.deepEqual(hostView.question, guestView.question);
  assert.deepEqual(Object.keys(hostView.question).sort(), ['condition', 'fields', 'figures']);
  assert.deepEqual(hostView.question.fields, [{ label: 'Ответ', unit: 'Па' }]);
  assert.equal(JSON.stringify(hostView).includes('learner'), false);

  const [first, repeated] = await Promise.all([0, 0].map(index =>
    api('/api/duel', { action: 'answer', code, index, answers: ['5 кПа'] }, host).then(response => response.json())));
  assert.equal(first.player.score, 1);
  assert.equal(repeated.player.score, 1);
  assert.equal(repeated.player.played, 1);
  time += 1500;
  const correctGuest = await (await api('/api/duel', { action: 'answer', code, index: 0, answers: ['5000 Па'] }, guest)).json();
  assert.equal(correctGuest.correct, true);
  const personalBefore = await (await api('/api/duel/rating', undefined, guest)).json();
  assert.deepEqual(personalBefore, { controlKey: '8:all:all:5', me: { username: 'bob', rating: 1000, games: 0, wins: 0, draws: 0, losses: 0 }, leaders: [] });

  time = joined.endsAt - 1;
  const beforeDeadline = await viewFor(host);
  assert.equal(beforeDeadline.status, 'active');
  assert.equal(beforeDeadline.result, null);
  time = joined.endsAt;
  const [finalView, winner, loser] = await Promise.all([
    api('/api/duel', { action: 'answer', code, index: 1, answers: ['5000'] }, guest).then(response => response.json()),
    viewFor(host), viewFor(guest),
  ]);
  assert.equal(finalView.status, 'finished');
  assert.equal(finalView.player.score, 1);
  assert.equal(finalView.result, -1);
  assert.equal(finalView.question, null);
  assert.equal(winner.status, 'finished');
  assert.equal(loser.status, 'finished');
  assert.equal(winner.result, 1);
  assert.equal(loser.result, -1);
  assert.deepEqual(winner.player, loser.opponent);
  assert.deepEqual(loser.player, winner.opponent);
  assert.deepEqual(winner.rating, { rating: 1016, change: 16, opponentRating: 984, opponentChange: -16 });
  assert.deepEqual(loser.rating, { rating: 984, change: -16, opponentRating: 1016, opponentChange: 16 });
  const publicBoard = await (await api('/api/duel/rating')).json();
  assert.deepEqual(publicBoard, { controlKey: '7:quantitative:easy:30', me: null, leaders: [
    { username: 'alice', rating: 1016, games: 1, wins: 1, draws: 0, losses: 0 },
    { username: 'bob', rating: 984, games: 1, wins: 0, draws: 0, losses: 1 },
  ] });

  const rematch = await (await api('/api/duel', { action: 'create', settings }, host)).json();
  const rematchStart = await (await api('/api/duel', { action: 'join', code: rematch.code }, guest)).json();
  time = rematchStart.endsAt;
  for (const cookie of [host, guest]) {
    const result = await (await api('/api/duel?room=' + rematch.code, undefined, cookie)).json();
    assert.equal(result.status, 'finished');
    assert.equal(result.result, 0);
    assert.equal(result.rating, null);
  }

  const unobserved = await (await api('/api/duel', { action: 'create', settings }, host)).json();
  const secondStart = await (await api('/api/duel', { action: 'join', code: unobserved.code }, guest)).json();
  time = secondStart.startsAt;
  for (const cookie of [host, guest]) {
    const answer = await (await api('/api/duel', { action: 'answer', code: unobserved.code, index: 0, answers: ['5000'] }, cookie)).json();
    assert.equal(answer.correct, true);
  }
  time = secondStart.endsAt;
  const { leaders } = await (await api('/api/duel/rating')).json();
  assert.deepEqual(leaders, [
    { username: 'alice', rating: 1015, games: 2, wins: 1, draws: 1, losses: 0 },
    { username: 'bob', rating: 985, games: 2, wins: 0, draws: 1, losses: 1 },
  ]);
});
