/**
 * Authentification de l'administration, entièrement côté serveur (WebCrypto).
 * - Le mot de passe et la clé de signature sont des secrets d'environnement.
 * - La session est un cookie signé (HMAC-SHA256), HttpOnly et SameSite=Strict.
 * - Changer le mot de passe ou la clé déconnecte toutes les sessions.
 */
export type AuthEnv = { ADMIN_PASSWORD?: string; SESSION_SECRET?: string };

const COOKIE = 'prp_session';
export const SESSION_SECONDS = 8 * 60 * 60;
const encoder = new TextEncoder();

export const isConfigured = (env: AuthEnv) => (env.ADMIN_PASSWORD?.length ?? 0) >= 12 && (env.SESSION_SECRET?.length ?? 0) >= 32;

const toHex = (bytes: ArrayBuffer) => Array.from(new Uint8Array(bytes), (b) => b.toString(16).padStart(2, '0')).join('');

export async function hmac(secret: string, message: string) {
  const key = await crypto.subtle.importKey('raw', encoder.encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  return toHex(await crypto.subtle.sign('HMAC', key, encoder.encode(message)));
}

/** Comparaison en temps constant de deux empreintes de même longueur. */
function safeEqual(a: string, b: string) {
  let diff = a.length ^ b.length;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

export async function checkPassword(env: AuthEnv, attempt: string) {
  const secret = env.SESSION_SECRET!;
  return safeEqual(await hmac(secret, `pw:${attempt}`), await hmac(secret, `pw:${env.ADMIN_PASSWORD}`));
}

const sign = (env: AuthEnv, expires: string) => hmac(env.SESSION_SECRET!, `session:${expires}:${env.ADMIN_PASSWORD}`);

const cookie = (value: string, maxAge: number, secure: boolean) => `${COOKIE}=${value}; Path=/; HttpOnly; SameSite=Strict; Max-Age=${maxAge}${secure ? '; Secure' : ''}`;

export async function createSession(env: AuthEnv, secure: boolean, now = Date.now()) {
  const expires = String(now + SESSION_SECONDS * 1000);
  return cookie(`${expires}.${await sign(env, expires)}`, SESSION_SECONDS, secure);
}

export const clearSession = (secure: boolean) => cookie('', 0, secure);

export async function hasSession(env: AuthEnv, request: Request, now = Date.now()) {
  if (!isConfigured(env)) return false;
  const match = request.headers.get('cookie')?.match(new RegExp(`(?:^|;\\s*)${COOKIE}=(\\d+)\\.([0-9a-f]{64})`));
  if (!match) return false;
  const [, expires, signature] = match;
  return Number(expires) > now && safeEqual(signature!, await sign(env, expires!));
}
