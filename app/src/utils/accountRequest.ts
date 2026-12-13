export class AccountRequestError extends Error {
  constructor(public readonly status: number) {
    super(`Account request returned ${status}`);
  }
}

const delays = [0, 350, 1100];
const requestTimeout = 4500;

function pause(delay: number, signal: AbortSignal) {
  return new Promise<void>((resolve, reject) => {
    signal.throwIfAborted();
    const timer = setTimeout(() => {
      signal.removeEventListener('abort', abort);
      resolve();
    }, delay);
    function abort() {
      clearTimeout(timer);
      reject(signal.reason);
    }
    signal.addEventListener('abort', abort, { once: true });
  });
}

export function isTemporaryAccountFailure(error: unknown) {
  return !(error instanceof AccountRequestError) || [408, 425, 500, 502, 503, 504].includes(error.status);
}

export async function readAccountJson<T>(path: string, signal: AbortSignal, valid: (value: unknown) => value is T): Promise<T> {
  for (const [attempt, delay] of delays.entries()) {
    signal.throwIfAborted();
    if (delay) await pause(delay, signal);
    const controller = new AbortController();
    const forwardAbort = () => controller.abort(signal.reason);
    signal.addEventListener('abort', forwardAbort, { once: true });
    const timer = setTimeout(() => controller.abort(new Error('Account request timed out')), requestTimeout);
    try {
      const http = await fetch(path, { cache: 'no-store', credentials: 'same-origin', signal: controller.signal,
        headers: { Accept: 'application/json' } });
      if (!http.ok) throw new AccountRequestError(http.status);
      const data: unknown = await http.json();
      signal.throwIfAborted();
      if (!valid(data)) throw new Error('Invalid account response');
      return data;
    } catch (error) {
      signal.throwIfAborted();
      if (!isTemporaryAccountFailure(error) || attempt === delays.length - 1) throw error;
    } finally {
      clearTimeout(timer);
      signal.removeEventListener('abort', forwardAbort);
    }
  }
  throw new Error('Account request did not complete');
}

export type AccountIdentity = { account: string | null; login: 'chatgpt' | 'email' | null };

export function isAccountIdentity(value: unknown): value is AccountIdentity {
  if (typeof value !== 'object' || value === null || !('account' in value) || !('login' in value)) return false;
  return (value.account === null && value.login === null) ||
    (typeof value.account === 'string' && (value.login === 'email' || value.login === 'chatgpt'));
}

export function isPublicProfile(value: unknown): value is { username: string | null } {
  return typeof value === 'object' && value !== null && 'username' in value &&
    (value.username === null || typeof value.username === 'string');
}
