export const json = (data: unknown, status = 200, headers: Record<string, string> = {}) =>
  new Response(JSON.stringify(data), { status, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', ...headers } });

export const html = (body: string, status = 200, headers: Record<string, string> = {}) =>
  new Response(body, { status, headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-cache', ...headers } });

export class HttpError extends Error {
  constructor(public status: number, message: string) {
    super(message);
  }
}

/** Lit le corps d'une requête en refusant tout dépassement de taille. */
export async function readBody(request: Request, maxBytes: number) {
  const tooLarge = new HttpError(413, 'Envoi trop volumineux.');
  if (Number(request.headers.get('content-length') ?? 0) > maxBytes) throw tooLarge;
  const chunks: Uint8Array[] = [];
  let size = 0;
  const reader = request.body?.getReader();
  while (reader) {
    const { done, value } = await reader.read();
    if (done) break;
    size += value.byteLength;
    if (size > maxBytes) {
      await reader.cancel();
      throw tooLarge;
    }
    chunks.push(value);
  }
  const body = new Uint8Array(size);
  let offset = 0;
  for (const chunk of chunks) {
    body.set(chunk, offset);
    offset += chunk.byteLength;
  }
  return body;
}

export async function readJson(request: Request, maxBytes: number): Promise<unknown> {
  if (!request.headers.get('content-type')?.startsWith('application/json')) throw new HttpError(415, 'Format JSON attendu.');
  const body = await readBody(request, maxBytes);
  try {
    return JSON.parse(new TextDecoder().decode(body));
  } catch {
    throw new HttpError(400, 'JSON illisible.');
  }
}

/** `framable` : la page peut être affichée dans un cadre du même site (aperçu de l'administration). */
export function withSecurityHeaders(response: Response, secure: boolean, framable = false) {
  const headers = new Headers(response.headers);
  headers.set('content-security-policy', "default-src 'self'; img-src 'self' https: data: blob:; style-src 'self' 'unsafe-inline'; script-src 'self'; object-src 'none'; base-uri 'self'; form-action 'self'; frame-ancestors " + (framable ? "'self'" : "'none'"));
  headers.set('x-content-type-options', 'nosniff');
  headers.set('x-frame-options', framable ? 'SAMEORIGIN' : 'DENY');
  headers.set('referrer-policy', 'strict-origin-when-cross-origin');
  headers.set('permissions-policy', 'camera=(), microphone=(), geolocation=()');
  if (secure) headers.set('strict-transport-security', 'max-age=31536000');
  return new Response(response.body, { status: response.status, headers });
}
