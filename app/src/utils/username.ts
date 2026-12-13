export function readUsername(value: unknown): string | undefined {
  if (typeof value !== 'string') return;
  const name = value.trim().normalize('NFKC').toLowerCase();
  if (!/^[a-z][a-z0-9_]{2,19}$/.test(name) ||
      /^(admin|administrator|moderator|support|phyzix|system|root)(?:[0-9_].*)?$/.test(name)) return;
  return name;
}
