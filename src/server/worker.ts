/** Point d'entrée Cloudflare Workers. Les fichiers statiques sont servis par Cloudflare. */
import { createApp, type Env } from './app';
import { kvStore, type KVNamespace } from './storage-kv';

type Bindings = Env & { DATA: KVNamespace };
const handle = createApp();

export default {
  fetch(request: Request, env: Bindings, context: { waitUntil(promise: Promise<unknown>): void }) {
    return handle(request, { store: kvStore(env.DATA), env, ip: request.headers.get('cf-connecting-ip') ?? 'inconnue', waitUntil: (p) => context.waitUntil(p) });
  },
};
