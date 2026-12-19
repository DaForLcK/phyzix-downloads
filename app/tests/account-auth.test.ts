import test from 'node:test';
import assert from 'node:assert/strict';
import { acceptRecovery, confirmPhoneLink, finishAccountSession, normalizedRecoveryPhone, requestPhoneLink, sendAccountCode,
  setAccountPassword, signInWithPassword, smsAvailable, validAccountPassword, verifyAccountCode } from '../src/utils/accountAuth';

const config = { url: 'https://test.supabase.co', key: 'local-fixture' };
const email = 'learner@example.test';
const phone = '+15555550199';
const password = 'Fixture-password-12';

test('password sign-in exchanges only the provider token with PHYZIX', async t => {
  const calls: Array<{ url: string; method: string; body: unknown; auth: string | null }> = [];
  t.mock.method(globalThis, 'fetch', async (url: string, init: RequestInit) => {
    calls.push({ url, method: init.method!, body: init.body ? JSON.parse(String(init.body)) : null,
      auth: new Headers(init.headers).get('authorization') });
    return url === '/api/learning/email' ? Response.json({ ok: true }) : Response.json({ access_token: 'fixture.jwt.token' });
  });
  const token = await signInWithPassword(config, email, password);
  await finishAccountSession(token);
  assert.deepEqual(calls, [
    { url: config.url + '/auth/v1/token?grant_type=password', method: 'POST', body: { email, password }, auth: null },
    { url: '/api/learning/email', method: 'POST', body: null, auth: 'Bearer fixture.jwt.token' },
  ]);
});

test('phone recovery sends only a sign-in OTP and updates the password for the verified linked account', async t => {
  const calls: Array<{ url: string; method: string; body: unknown }> = [];
  t.mock.method(globalThis, 'fetch', async (url: string, init: RequestInit) => {
    calls.push({ url, method: init.method!, body: init.body ? JSON.parse(String(init.body)) : null });
    if (url.endsWith('/settings')) return Response.json({ external: { phone: true }, sms_autoconfirm: false });
    if (url.endsWith('/verify')) return Response.json({ access_token: 'verified.sms.token' });
    if (url.endsWith('/user') && init.method === 'GET') {
      return Response.json({ email, email_confirmed_at: 'confirmed', phone: phone.slice(1), phone_confirmed_at: 'confirmed' });
    }
    return Response.json({});
  });
  assert.equal(await smsAvailable(config), true);
  await sendAccountCode(config, { phone }, true);
  const token = await verifyAccountCode(config, { phone }, '789012', 'sms');
  await acceptRecovery(config, token, { phone });
  await setAccountPassword(config, token, password);
  await finishAccountSession(token, { resetSessions: true });
  assert.deepEqual(calls[1].body, { phone, create_user: false, channel: 'sms' });
  assert.deepEqual(calls[2].body, { phone, token: '789012', type: 'sms' });
  assert.deepEqual(calls[4], { url: config.url + '/auth/v1/user', method: 'PUT', body: { password } });
  assert.deepEqual(calls[5].body, { resetSessions: true });
});

test('phone binding requires the OTP session to belong to the same email account', async t => {
  let wrongAccount = true;
  t.mock.method(globalThis, 'fetch', async (url: string, init: RequestInit) => {
    if (url.endsWith('/verify')) {
      assert.deepEqual(JSON.parse(String(init.body)), { phone, token: '123456', type: 'phone_change' });
      return Response.json({ access_token: 'verified.phone.token' });
    }
    if (init.method === 'PUT') {
      assert.deepEqual(JSON.parse(String(init.body)), { phone });
      assert.equal(new Headers(init.headers).get('authorization'), 'Bearer verified.email.token');
      return Response.json({ id: 'existing' });
    }
    const before = new Headers(init.headers).get('authorization') === 'Bearer verified.email.token';
    return Response.json({ id: before || !wrongAccount ? 'existing' : 'different', phone, phone_confirmed_at: 'confirmed' });
  });
  await requestPhoneLink(config, 'verified.email.token', phone);
  await assert.rejects(confirmPhoneLink(config, 'verified.email.token', phone, '123456'), /подтвердить привязку/);
  wrongAccount = false;
  assert.equal((await confirmPhoneLink(config, 'verified.email.token', phone, '123456')).phone, phone);
});

test('phone capability and recovery reject unavailable providers and unconfirmed contacts', async t => {
  t.mock.method(globalThis, 'fetch', async (url: string) => url.endsWith('/settings')
    ? Response.json({ external: { phone: false } })
    : Response.json({ email, email_confirmed_at: 'confirmed', phone }));
  assert.equal(await smsAvailable(config), false);
  await assert.rejects(acceptRecovery(config, 'fixture.jwt.token', { phone }), /не привязан/);
  assert.equal(normalizedRecoveryPhone('+7 (900) 000-00-00'), '+79000000000');
  assert.equal(normalizedRecoveryPhone('9000000000'), undefined);
  assert.equal(validAccountPassword('a'.repeat(10)), true);
  assert.equal(validAccountPassword('я'.repeat(40)), false);
});
