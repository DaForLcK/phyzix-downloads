type SigningKey = JsonWebKey & { kid?: string };

function decodeBase64Url(value: string) {
  return Uint8Array.from(atob(value.replace(/-/g, '+').replace(/_/g, '/')), char => char.charCodeAt(0));
}

function decodeJson<T>(value: string): T {
  return JSON.parse(new TextDecoder().decode(decodeBase64Url(value))) as T;
}

export async function verifyEmailCodeToken(token: string, issuer: string, publishedKeys: string) {
  try {
    const [headerPart, claimsPart, signature] = token.split('.');
    const header = decodeJson<{ alg?: string; kid?: string }>(headerPart);
    if (header.alg !== 'ES256' || typeof header.kid !== 'string' || !header.kid) return null;
    const { keys } = JSON.parse(publishedKeys) as { keys: SigningKey[] };
    const jwk = keys.find(key => key.kid === header.kid && key.kty === 'EC' && key.crv === 'P-256');
    if (!jwk) return null;
    const key = await crypto.subtle.importKey('jwk', jwk, { name: 'ECDSA', namedCurve: 'P-256' }, false, ['verify']);
    const signed = new TextEncoder().encode(headerPart + '.' + claimsPart);
    if (!await crypto.subtle.verify({ name: 'ECDSA', hash: 'SHA-256' }, key, decodeBase64Url(signature), signed)) return null;

    const claims = decodeJson<{
      iss?: string; aud?: string | string[]; role?: string; sub?: string; email?: string; phone?: string;
      exp?: number; iat?: number; nbf?: number; is_anonymous?: boolean;
      amr?: { method?: string; timestamp?: number }[];
    }>(claimsPart);
    const now = Math.floor(Date.now() / 1000);
    const audience = Array.isArray(claims.aud) ? claims.aud : [claims.aud];
    if (claims.iss !== issuer || !audience.includes('authenticated') || claims.role !== 'authenticated' ||
      claims.is_anonymous !== false || !Number.isSafeInteger(claims.exp) || claims.exp! <= now ||
      !Number.isSafeInteger(claims.iat) || claims.iat! > now + 30 ||
      (claims.nbf !== undefined && (!Number.isSafeInteger(claims.nbf) || claims.nbf > now + 30)) ||
      typeof claims.sub !== 'string' || !/^[\da-f]{8}(?:-[\da-f]{4}){3}-[\da-f]{12}$/i.test(claims.sub) ||
      // OTP alone cannot prove which contact was verified when the account also has a phone.
      !!claims.phone || typeof claims.email !== 'string' || claims.email.length > 254 || !/^[^\s@]+@[^\s@]+$/.test(claims.email) ||
      !Array.isArray(claims.amr) || !claims.amr.some(method => method?.method === 'otp' &&
        Number.isSafeInteger(method.timestamp) && method.timestamp! >= now - 900 && method.timestamp! <= now + 30)) return null;

    return { id: claims.sub, email: claims.email, email_confirmed_at: 'otp' };
  } catch {
    return null;
  }
}
