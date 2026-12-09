import { z } from 'zod';
import { APPLICATION_STATUSES, contentSchema } from '../shared/schema';
import { checkPassword, clearSession, createSession, hasSession, isConfigured } from './auth';
import { deleteApplication, getApplication, listApplications, loadContent, saveApplication, saveContent } from './data';
import { HttpError, html, json, readBody, readJson } from './http';
import { resolvePage } from '../pages';
import { renderPage } from './render';
import type { Context } from './app';
import { testWebhook } from './discord';

export const MAX_IMAGE_BYTES = 2 * 1024 * 1024;
const MAX_CONTENT_BYTES = 800 * 1024;
const MAX_MEDIA = 300;

const startsWith = (data: Uint8Array, bytes: number[], offset = 0) => bytes.every((b, i) => data[offset + i] === b);

/** Le type est déduit du contenu du fichier, jamais de son nom. Le SVG est refusé. */
export function imageType(data: Uint8Array) {
  if (startsWith(data, [0xff, 0xd8, 0xff])) return 'jpg';
  if (startsWith(data, [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])) return 'png';
  if (startsWith(data, [0x52, 0x49, 0x46, 0x46]) && startsWith(data, [0x57, 0x45, 0x42, 0x50], 8)) return 'webp';
  return null;
}

const patchSchema = z.object({ status: z.enum(APPLICATION_STATUSES), note: z.string().max(1000) });

export async function adminApi(request: Request, route: string, ctx: Context, secure: boolean): Promise<Response> {
  const { store, env } = ctx;
  const { method } = request;

  // Protection CSRF : toute modification doit provenir du site lui-même.
  if (method !== 'GET') {
    const origin = request.headers.get('origin');
    if (!origin || new URL(origin).host !== new URL(request.url).host) throw new HttpError(403, 'Origine de la requête refusée.');
  }

  if (route === 'session' && method === 'GET') return json({ configured: isConfigured(env), authenticated: await hasSession(env, request) });
  if (!isConfigured(env)) throw new HttpError(503, 'Administration désactivée : définissez ADMIN_PASSWORD (12 caractères minimum) et SESSION_SECRET (32 minimum).');

  if (route === 'login' && method === 'POST') {
    const bucket = `login:${ctx.visitor}`;
    if (!(await ctx.limiter.take(store, bucket, 5, 15 * 60))) throw new HttpError(429, 'Trop de tentatives. Réessayez dans 15 minutes.');
    const body = z.object({ password: z.string().max(200) }).safeParse(await readJson(request, 2048));
    if (!body.success || !(await checkPassword(env, body.data.password))) throw new HttpError(401, 'Mot de passe incorrect.');
    await ctx.limiter.reset(store, bucket);
    return json({ ok: true }, 200, { 'set-cookie': await createSession(env, secure) });
  }

  // Tout ce qui suit exige une session valide.
  if (!(await hasSession(env, request))) throw new HttpError(401, 'Session expirée. Reconnectez-vous.');

  if (route === 'logout' && method === 'POST') return json({ ok: true }, 200, { 'set-cookie': clearSession(secure) });

  // Aperçu : rend une page avec le contenu en cours d'édition, sans rien enregistrer.
  if (route === 'preview' && method === 'POST') {
    const body = await readBody(request, 2.5 * 1024 * 1024);
    let candidate: unknown;
    try {
      candidate = JSON.parse(new URLSearchParams(new TextDecoder().decode(body)).get('content') ?? '');
    } catch {
      throw new HttpError(400, 'Contenu illisible.');
    }
    const parsed = contentSchema.safeParse(candidate);
    if (!parsed.success) throw new HttpError(422, 'Contenu invalide : corrigez les champs signalés avant de lancer l’aperçu.');
    const requested = new URL(request.url).searchParams.get('path') ?? '/';
    const path = /^\/[a-z0-9\-/]{0,100}$/.test(requested) ? requested : '/';
    const page = resolvePage(path, parsed.data, {});
    return html(renderPage(page, parsed.data, path, new URL(request.url).origin).replace('<head>', '<head><meta name="robots" content="noindex, nofollow">'), page.status ?? 200, { 'cache-control': 'no-store' });
  }

  if (route === 'content' && method === 'GET') return json(await loadContent(store));
  if (route === 'content' && method === 'PUT') {
    const parsed = contentSchema.safeParse(await readJson(request, MAX_CONTENT_BYTES));
    if (!parsed.success) {
      return json({ error: 'Certains champs sont invalides.', issues: parsed.error.issues.slice(0, 20).map((i) => ({ path: i.path.join(' › '), message: i.message })) }, 422);
    }
    for (const list of [parsed.data.about.cards, parsed.data.jobs.items, parsed.data.gallery.items, parsed.data.news.items, parsed.data.team.members, parsed.data.faq.items]) {
      if (new Set(list.map((i) => i.id)).size !== list.length) throw new HttpError(422, 'Deux éléments partagent le même identifiant.');
    }
    const current = await loadContent(store);
    if (current.revision !== parsed.data.revision) throw new HttpError(409, 'Le contenu a été modifié ailleurs. Exportez vos changements, puis rechargez la page.');
    const next = { ...parsed.data, revision: current.revision + 1 };
    await saveContent(store, next);
    return json(next);
  }

  if (route === 'media' && method === 'GET') return json((await store.list('media:')).map((k) => `/media/${k.slice('media:'.length)}`));
  if (route === 'media' && method === 'POST') {
    const data = await readBody(request, MAX_IMAGE_BYTES);
    const type = imageType(data);
    if (!type) throw new HttpError(415, 'Image refusée : formats acceptés JPEG, PNG ou WebP.');
    if ((await store.list('media:')).length >= MAX_MEDIA) throw new HttpError(409, 'Limite d’images atteinte : supprimez des images inutilisées.');
    const name = `${crypto.randomUUID()}.${type}`;
    await store.put(`media:${name}`, data);
    return json({ url: `/media/${name}` }, 201);
  }

  if (route === 'webhook-status' && method === 'GET') return json(JSON.parse((await store.getText('webhook:last')) ?? 'null'));
  if (route === 'webhook-test' && method === 'POST') return json(await testWebhook(ctx.env as Record<string, unknown>));
  if (route === 'applications' && method === 'GET') return json(await listApplications(store));

  const [resource, id = ''] = route.split('/');
  if (resource === 'media' && method === 'DELETE' && /^[a-f0-9-]{36}\.(jpg|png|webp)$/.test(id)) {
    if (JSON.stringify(await loadContent(store)).includes(`/media/${id}`)) throw new HttpError(409, 'Cette image est encore utilisée sur le site.');
    await store.delete(`media:${id}`);
    return json({ ok: true });
  }
  if (resource === 'applications' && /^[a-f0-9-]{36}$/.test(id)) {
    const application = await getApplication(store, id);
    if (!application) throw new HttpError(404, 'Candidature introuvable.');
    if (method === 'DELETE') {
      await deleteApplication(store, id);
      return json({ ok: true });
    }
    if (method === 'PATCH') {
      const patch = patchSchema.safeParse(await readJson(request, 8192));
      if (!patch.success) throw new HttpError(422, 'Statut ou note invalide.');
      const updated = { ...application, ...patch.data };
      await saveApplication(store, updated);
      return json(updated);
    }
  }
  throw new HttpError(404, 'Route inconnue.');
}
