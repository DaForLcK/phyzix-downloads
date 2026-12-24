const storageKey = 'phyzix_visited_v1';

type VisitStorage = Pick<Storage, 'getItem' | 'setItem'>;

export function greetingForVisit(storage: VisitStorage | null): string {
  try {
    if (storage?.getItem(storageKey)) return 'С возвращением!';
    storage?.setItem(storageKey, String(Date.now()));
  } catch {
    // Storage can be unavailable in private or restricted contexts.
  }
  return 'Добро пожаловать!';
}

let cachedGreeting: string | undefined;

export function visitGreeting() {
  if (cachedGreeting) return cachedGreeting;
  let storage: Storage | null = null;
  try {
    storage = typeof localStorage === 'undefined' ? null : localStorage;
  } catch {}
  cachedGreeting = greetingForVisit(storage);
  return cachedGreeting;
}
