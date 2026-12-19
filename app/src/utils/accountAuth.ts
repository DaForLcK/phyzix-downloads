export type EmailConfig = { url: string; key: string };
type Session = { access_token?: string; user?: ProviderUser };
type ProviderUser = { id?: string; email?: string; email_confirmed_at?: string; phone?: string; phone_confirmed_at?: string };
type Destination = { email: string } | { phone: string };
type OtpType = 'email' | 'sms' | 'phone_change';

export function isEmailConfig(value: unknown): value is EmailConfig | null {
  return value === null || (typeof value === 'object' && 'url' in value && 'key' in value &&
    typeof value.url === 'string' && typeof value.key === 'string');
}

export function validAccountPassword(value: string) {
  return [...value].length >= 10 && new TextEncoder().encode(value).length <= 72;
}

export function normalizedRecoveryPhone(value: string) {
  const cleaned = value.trim().replace(/[\s()-]/g, '');
  return /^\+[1-9]\d{6,14}$/.test(cleaned) ? cleaned : undefined;
}

class ProviderError extends Error {
  constructor(public readonly status: number, public readonly code: unknown, message: string) {
    super(message);
  }
}

async function provider<T>(config: EmailConfig, path: string, method: 'GET' | 'POST' | 'PUT',
  error: string, body?: Record<string, unknown>, token?: string): Promise<T> {
  const response = await fetch(config.url + '/auth/v1/' + path, {
    method,
    headers: { apikey: config.key, Accept: 'application/json',
      ...(body ? { 'Content-Type': 'application/json' } : {}),
      ...(token ? { Authorization: 'Bearer ' + token } : {}) },
    ...(body ? { body: JSON.stringify(body) } : {}),
    signal: AbortSignal.timeout(12000),
  });
  const result = await response.json().catch(() => null);
  if (!response.ok) {
    const message = response.status === 429 ? 'Слишком много попыток. Попробуй чуть позже.' : error;
    throw new ProviderError(response.status, result?.error_code ?? result?.code, message);
  }
  return result as T;
}

export async function smsAvailable(config: EmailConfig) {
  const settings = await provider<{ external?: { phone?: boolean }; sms_autoconfirm?: boolean }>(
    config, 'settings', 'GET', 'Не удалось проверить доступность SMS.');
  return settings?.external?.phone === true && settings.sms_autoconfirm !== true;
}

export async function sendAccountCode(config: EmailConfig, destination: Destination, createUser = false) {
  const byPhone = 'phone' in destination;
  await provider(config, 'otp', 'POST',
    byPhone ? 'Не удалось отправить SMS. Проверь номер или восстанови пароль по почте.'
      : 'Не удалось отправить код. Проверь адрес и попробуй ещё раз.',
    { ...destination, create_user: createUser && !byPhone, ...(byPhone ? { channel: 'sms' } : {}) });
}

export async function verifyAccountCode(config: EmailConfig, destination: Destination, code: string, type: OtpType) {
  const result = await provider<Session>(config, 'verify', 'POST', 'Код неверный или уже истёк. Запроси новый.',
    { ...destination, type, token: code });
  if (!result?.access_token) throw new Error('Не удалось подтвердить код. Запроси новый.');
  return result.access_token;
}

export async function signInWithPassword(config: EmailConfig, email: string, password: string) {
  const session = await provider<Session>(config, 'token?grant_type=password', 'POST',
    'Не удалось войти. Проверь почту и пароль.', { email, password });
  if (!session?.access_token) throw new Error('Сервис входа временно недоступен.');
  return session.access_token;
}

export function providerUser(config: EmailConfig, token: string) {
  return provider<ProviderUser>(config, 'user', 'GET', 'Не удалось подтвердить аккаунт.', undefined, token);
}

export async function acceptRecovery(config: EmailConfig, token: string, destination: Destination) {
  const user = await providerUser(config, token);
  if (!user?.email_confirmed_at || !user.email ||
      ('email' in destination && user.email.toLowerCase() !== destination.email.toLowerCase()) ||
      ('phone' in destination && (!user.phone_confirmed_at || user.phone?.replace(/^\+/, '') !== destination.phone.slice(1)))) {
    throw new Error('Этот номер или адрес не привязан к подтверждённому аккаунту.');
  }
  return token;
}

export async function setAccountPassword(config: EmailConfig, token: string, password: string) {
  if (!validAccountPassword(password)) throw new Error('Пароль должен содержать минимум 10 символов и помещаться в 72 байта.');
  try {
    await provider(config, 'user', 'PUT', 'Не удалось сохранить пароль. Попробуй ещё раз.', { password }, token);
  } catch (reason) {
    if (reason instanceof ProviderError) {
      if (reason.code === 'same_password') throw new Error('Выбери пароль, который отличается от текущего.');
      if (reason.code === 'weak_password') throw new Error('Этот пароль слишком простой. Выбери более надёжный.');
    }
    throw reason;
  }
}

export function requestPhoneLink(config: EmailConfig, token: string, phone: string) {
  return provider<ProviderUser>(config, 'user', 'PUT',
    'Не удалось отправить SMS. Проверь номер и доступность SMS.', { phone }, token);
}

export async function confirmPhoneLink(config: EmailConfig, token: string, phone: string, code: string) {
  const next = await verifyAccountCode(config, { phone }, code, 'phone_change');
  const [before, after] = await Promise.all([providerUser(config, token), providerUser(config, next)]);
  if (!before?.id || before.id !== after?.id || !after.phone_confirmed_at || after.phone?.replace(/^\+/, '') !== phone.slice(1)) {
    throw new Error('Не удалось подтвердить привязку номера.');
  }
  return after;
}

export async function finishAccountSession(token: string, body?: { username: string } | { resetSessions: true }) {
  const response = await fetch('/api/learning/email', {
    method: 'POST',
    headers: { Authorization: 'Bearer ' + token, ...(body ? { 'Content-Type': 'application/json' } : {}) },
    ...(body ? { body: JSON.stringify(body) } : {}),
  });
  if (!response.ok) {
    const reply = await response.json().catch(() => null);
    throw new ProviderError(response.status, null, reply?.error ?? 'Не удалось сохранить вход.');
  }
}

export function isExpiredAccountCode(error: unknown) {
  return error instanceof ProviderError && error.status === 401;
}
