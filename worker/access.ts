// Verifying a Cloudflare Access token for real.
//
// Most /work routes only check that `cf-access-jwt-assertion` is PRESENT, a
// backstop that leans on the Access policy in front of them. Where more is at
// stake the token is verified here: signature against the team's published
// keys, audience, issuer and expiry. The rig's ingest uses it, and so does
// /work/kame/, which hands Kame the verified email. Anything short of that
// answers as if the path did not exist.

interface Jwk {
  kid: string;
  kty: string;
  n: string;
  e: string;
  alg?: string;
}

const KEY_TTL_MS = 60 * 60 * 1000;
let cached: { team: string; at: number; keys: Map<string, CryptoKey> } | null = null;

function b64urlBytes(text: string): Uint8Array<ArrayBuffer> {
  const b64 = text.replace(/-/g, '+').replace(/_/g, '/').padEnd(Math.ceil(text.length / 4) * 4, '=');
  const raw = atob(b64);
  const out = new Uint8Array(new ArrayBuffer(raw.length));
  for (let i = 0; i < raw.length; i++) out[i] = raw.charCodeAt(i);
  return out;
}

function b64urlJson(text: string): Record<string, unknown> | null {
  try {
    return JSON.parse(new TextDecoder().decode(b64urlBytes(text)));
  } catch {
    return null;
  }
}

async function teamKeys(
  team: string,
  fetcher: typeof fetch,
  refresh = false,
): Promise<Map<string, CryptoKey>> {
  if (!refresh && cached && cached.team === team && Date.now() - cached.at < KEY_TTL_MS) {
    return cached.keys;
  }
  const response = await fetcher(`https://${team}/cdn-cgi/access/certs`);
  if (!response.ok) throw new Error(`certs ${response.status}`);
  const body = (await response.json()) as { keys?: Jwk[] };
  const keys = new Map<string, CryptoKey>();
  for (const jwk of body.keys ?? []) {
    if (jwk.kty !== 'RSA') continue;
    keys.set(
      jwk.kid,
      await crypto.subtle.importKey(
        'jwk',
        { kty: 'RSA', n: jwk.n, e: jwk.e, alg: 'RS256', ext: true },
        { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' },
        false,
        ['verify'],
      ),
    );
  }
  cached = { team, at: Date.now(), keys };
  return keys;
}

/**
 * True only for a token Access issued, for this application, still in date.
 *
 * `team` is the team domain, e.g. `example.cloudflareaccess.com`; `aud` is the
 * application's Audience tag. Both unset means not configured: false, so the
 * path fails closed.
 */
export async function accessTokenValid(
  request: Request,
  team: string | undefined,
  aud: string | undefined,
  fetcher: typeof fetch = fetch,
  now: number = Date.now(),
): Promise<boolean> {
  return (await verifiedClaims(request, team, aud, fetcher, now)) !== null;
}

/**
 * The signed-in person's email from a verified Access token, or null when the
 * token does not verify or carries none. Used to tell Kame who is asking
 * (the agreed changes of 25 Dec 2026: Kame inside Work).
 */
export async function accessEmail(
  request: Request,
  team: string | undefined,
  aud: string | undefined,
  fetcher: typeof fetch = fetch,
  now: number = Date.now(),
): Promise<string | null> {
  const claims = await verifiedClaims(request, team, aud, fetcher, now);
  return claims && typeof claims.email === 'string' && claims.email ? claims.email : null;
}

async function verifiedClaims(
  request: Request,
  team: string | undefined,
  aud: string | undefined,
  fetcher: typeof fetch,
  now: number,
): Promise<Record<string, unknown> | null> {
  if (!team || !aud) return null;
  const token = request.headers.get('cf-access-jwt-assertion');
  if (!token) return null;

  const parts = token.split('.');
  if (parts.length !== 3) return null;
  const header = b64urlJson(parts[0]);
  const claims = b64urlJson(parts[1]);
  if (!header || !claims || header.alg !== 'RS256' || typeof header.kid !== 'string') return null;

  let keys: Map<string, CryptoKey>;
  try {
    keys = await teamKeys(team, fetcher);
    // A key rotated since the cache was filled: one refresh, then give up.
    if (!keys.has(header.kid)) keys = await teamKeys(team, fetcher, true);
  } catch {
    return null;
  }
  const key = keys.get(header.kid);
  if (!key) return null;

  const signed = await crypto.subtle.verify(
    'RSASSA-PKCS1-v1_5',
    key,
    b64urlBytes(parts[2]),
    new TextEncoder().encode(`${parts[0]}.${parts[1]}`),
  );
  if (!signed) return null;

  const audiences = Array.isArray(claims.aud) ? claims.aud : [claims.aud];
  if (!audiences.includes(aud)) return null;
  if (claims.iss !== `https://${team}`) return null;
  const seconds = now / 1000;
  if (typeof claims.exp !== 'number' || claims.exp < seconds) return null;
  if (typeof claims.nbf === 'number' && claims.nbf > seconds + 60) return null;
  return claims;
}

/** For the tests: forget the cached keys. */
export function resetAccessKeys(): void {
  cached = null;
}
