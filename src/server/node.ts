/** Point d'entrée Node.js (local, VPS, hébergeur Node). */
import { createServer, type IncomingMessage } from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import { extname, join, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { gzipSync } from 'node:zlib';
import { createApp } from './app';
import { isConfigured } from './auth';
import { withSecurityHeaders } from './http';
import { fileStore } from './storage-file';

try {
  process.loadEnvFile();
} catch (error) {
  if ((error as NodeJS.ErrnoException).code !== 'ENOENT') throw error;
}

const root = fileURLToPath(new URL('./public', import.meta.url));
const dataDir = resolve(process.env.DATA_DIR || 'data');
const port = Number(process.env.PORT || 3000);
const trustProxy = process.env.TRUST_PROXY === '1';
const env = {
  ADMIN_PASSWORD: process.env.ADMIN_PASSWORD,
  SESSION_SECRET: process.env.SESSION_SECRET,
  SITE_URL: process.env.SITE_URL,
  DISCORD_WEBHOOK_URL: process.env.DISCORD_WEBHOOK_URL,
  YOUTUBE_API_KEY: process.env.YOUTUBE_API_KEY,
  YOUTUBE_HANDLE: process.env.YOUTUBE_HANDLE,
};
const store = fileStore(dataDir);
const handle = createApp();
const fallbackHost = `localhost:${port}`;
const MAX_BODY = 4 * 1024 * 1024;

/** Reçoit le corps en entier ; renvoie null (sans le garder en mémoire) s'il dépasse la limite. */
async function receive(req: IncomingMessage) {
  const chunks: Buffer[] = [];
  let size = 0;
  for await (const chunk of req as AsyncIterable<Buffer>) {
    size += chunk.length;
    if (size <= MAX_BODY) chunks.push(chunk);
  }
  return size <= MAX_BODY ? Buffer.concat(chunks) : null;
}

const TYPES: Record<string, string> = {
  '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.svg': 'image/svg+xml',
  '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.woff': 'font/woff', '.txt': 'text/plain; charset=utf-8', '.ico': 'image/x-icon',
};

async function staticFile(pathname: string) {
  let decoded: string;
  try {
    decoded = decodeURIComponent(pathname);
  } catch {
    return null;
  }
  const file = join(root, decoded);
  if (!file.startsWith(root + sep) || !TYPES[extname(file)]) return null;
  if (!(await stat(file).then((s) => s.isFile(), () => false))) return null;
  const type = TYPES[extname(file)]!;
  const cache = pathname.startsWith('/assets/') || pathname.startsWith('/fonts/') ? 'public, max-age=31536000, immutable' : 'public, max-age=3600';
  return new Response(new Uint8Array(await readFile(file)), { headers: { 'content-type': type, 'cache-control': cache } });
}

function toRequest(req: IncomingMessage, body: Buffer | undefined) {
  const forwarded = (name: string) => (trustProxy ? String(req.headers[name] ?? '').split(',').pop()!.trim() : '');
  const protocol = forwarded('x-forwarded-proto') === 'https' ? 'https' : 'http';
  const headers = new Headers();
  for (const [name, value] of Object.entries(req.headers)) if (value !== undefined) headers.set(name, Array.isArray(value) ? value.join(', ') : value);
  const base = new URL(`${protocol}://${/^[a-z0-9.\-:[\]]+$/i.test(req.headers.host ?? '') ? req.headers.host : fallbackHost}`);
  const target = new URL(base);
  const [pathname = '/', ...query] = (req.url ?? '/').split('?');
  target.pathname = pathname;
  target.search = query.join('?');
  const hasBody = req.method !== 'GET' && req.method !== 'HEAD';
  const init: RequestInit = { method: req.method, headers, body: hasBody && body ? new Uint8Array(body) : undefined };
  return { request: new Request(target, init), ip: forwarded('x-forwarded-for') || req.socket.remoteAddress || 'inconnue' };
}

const server = createServer(async (req, res) => {
  try {
    const received = await receive(req);
    if (received === null) {
      res.writeHead(413, { 'content-type': 'application/json; charset=utf-8' });
      return res.end(JSON.stringify({ error: 'Envoi trop volumineux.' }));
    }
    const { request, ip } = toRequest(req, received);
    const url = new URL(request.url);
    const asset = request.method === 'GET' || request.method === 'HEAD' ? await staticFile(url.pathname) : null;
    const response = asset ? withSecurityHeaders(asset, url.protocol === 'https:') : await handle(request, { store, env, ip });
    let body: Uint8Array = new Uint8Array(await response.arrayBuffer());
    const headers: Record<string, string | string[]> = Object.fromEntries(response.headers);
    const cookies = response.headers.getSetCookie();
    if (cookies.length) headers['set-cookie'] = cookies;
    if (body.length > 1024 && /text|json|xml|svg/.test(response.headers.get('content-type') ?? '') && /\bgzip\b/.test(String(req.headers['accept-encoding'] ?? ''))) {
      body = gzipSync(body);
      headers['content-encoding'] = 'gzip';
      headers.vary = 'accept-encoding';
    }
    res.writeHead(response.status, headers);
    res.end(req.method === 'HEAD' ? undefined : body);
  } catch (error) {
    console.error(error);
    if (!res.headersSent) res.writeHead(400);
    res.end('Requête invalide.');
  }
});

// Supprime les données expirées (compteurs, candidatures de plus de 180 jours).
const purge = () => store.list('').catch(console.error);
void purge();
setInterval(purge, 6 * 60 * 60 * 1000).unref();

server.listen(port, process.env.HOST || '0.0.0.0', () => {
  console.log(`PARIS RP en ligne : http://localhost:${port}`);
  if (!isConfigured(env)) console.log('Administration désactivée : exécutez « npm run setup », puis relancez le serveur.');
});
