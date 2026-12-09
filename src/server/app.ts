/**
 * Application indépendante de l'hébergeur : reçoit une Request, renvoie une Response.
 * Les points d'entrée node.ts et worker.ts lui fournissent le stockage et les secrets.
 * Futurs modules (espace joueur, OAuth Roblox, statistiques) : ajoutez leurs routes ici.
 */
import { resolvePage } from '../pages';
import { publishedNews } from '../components/sections';
import { FOOTER_PAGES, NAV } from '../components/Layout';
import { adminApi } from './admin-api';
import { submitApplication } from './applications';
import { hmac, type AuthEnv } from './auth';
import { listApplications, loadContent } from './data';
import type { TrackState } from '../pages/Track';
import { siteStats } from './social';
import { HttpError, html, json, withSecurityHeaders } from './http';
import { createLimiter } from './limit';
import { adminShell, renderPage } from './render';
import type { Store } from './storage';

export type Env = AuthEnv & { SITE_URL?: string; DISCORD_WEBHOOK_URL?: string; WEBHOOK_URL?: string; DISCORD_WEBHOOK?: string; YOUTUBE_API_KEY?: string; YOUTUBE_HANDLE?: string };
export type Context = { store: Store; env: Env; visitor: string; limiter: ReturnType<typeof createLimiter>; waitUntil: (promise: Promise<unknown>) => void };

const MEDIA_TYPES: Record<string, string> = { jpg: 'image/jpeg', png: 'image/png', webp: 'image/webp' };

export function createApp() {
  const limiter = createLimiter();

  async function route(request: Request, ctx: Context, url: URL, secure: boolean, origin: string): Promise<Response> {
    const path = url.pathname;

    if (path.startsWith('/api/admin/')) return adminApi(request, path.slice('/api/admin/'.length), ctx, secure);
    if (path === '/candidature' && request.method === 'POST') return submitApplication(request, ctx, origin);
    if (request.method !== 'GET' && request.method !== 'HEAD') throw new HttpError(405, 'Méthode non autorisée.');

    if (path === '/admin') return html(adminShell(), 200, { 'cache-control': 'no-store' });
    // Anciennes et nouvelles adresses du recrutement : une seule page, /candidature.
    if (path === '/recrutement') return new Response(null, { status: 308, headers: { location: '/candidature' + url.search } });
    if (path.length > 1 && path.endsWith('/')) return new Response(null, { status: 308, headers: { location: path.replace(/\/+$/, '').replace(/^\/+/, '/') + url.search } });

    const media = path.match(/^\/media\/([a-f0-9-]{36}\.(jpg|png|webp))$/);
    if (media) {
      const data = await ctx.store.getBytes(`media:${media[1]}`);
      if (!data) throw new HttpError(404, 'Image introuvable.');
      return new Response(data as Uint8Array<ArrayBuffer>, { headers: { 'content-type': MEDIA_TYPES[media[2]!]!, 'cache-control': 'public, max-age=31536000, immutable' } });
    }

    if (path === '/api/stats') {
      const stats = await siteStats(await loadContent(ctx.store), ctx.env, ctx.store);
      return json(stats, 200, { 'cache-control': 'public, max-age=30' });
    }
    // Vérification de propriété Google Search Console (servie par le code pour éviter toute redirection).
    if (path === '/googlef36ddc6a0462b569.html') return new Response('google-site-verification: googlef36ddc6a0462b569.html', { headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'public, max-age=3600' } });
    if (path === '/robots.txt') return new Response(`User-agent: *\nDisallow: /admin\nDisallow: /suivi\nDisallow: /api/\n\nSitemap: ${origin}/sitemap.xml\n`, { headers: { 'content-type': 'text/plain; charset=utf-8' } });

    const content = await loadContent(ctx.store);
    if (path === '/sitemap.xml') {
      const paths = [...new Set([...[...NAV, ...FOOTER_PAGES].map((n) => n.href).filter((h) => !h.includes('#')), ...content.jobs.items.filter((j) => j.visible).map((j) => `/metiers/${j.id}`), ...publishedNews(content).map((n) => `/actualites/${n.id}`)])];
      return new Response(`<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${paths.map((p) => { const news = publishedNews(content).find((n) => p === `/actualites/${n.id}`); return `<url><loc>${origin}${p}</loc>${news ? `<lastmod>${news.date}</lastmod>` : ''}</url>`; }).join('')}</urlset>`, { headers: { 'content-type': 'application/xml; charset=utf-8' } });
    }

    let track: TrackState = {};
    if (path === '/suivi') {
      const ref = (url.searchParams.get('ref') ?? '').replace(/[^A-Z0-9]/gi, '').slice(0, 8).toUpperCase();
      const roblox = (url.searchParams.get('roblox') ?? '').trim().slice(0, 40);
      track = { ref, roblox };
      if (ref && roblox) {
        track.searched = true;
        if (!(await ctx.limiter.take(ctx.store, `track:${ctx.visitor}`, 20, 60 * 60))) track.limited = true;
        else {
          const hit = (await listApplications(ctx.store)).find((a) => a.id.replace(/-/g, '').slice(0, 8).toUpperCase() === ref && a.roblox.trim().toLowerCase() === roblox.toLowerCase());
          if (hit) track.found = { status: hit.status, position: hit.position, date: new Date(hit.createdAt).toLocaleDateString('fr-FR') };
        }
      }
    }
    const stats = path === '/' || path === '/statistiques' ? await siteStats(content, ctx.env, ctx.store) : {};
    const page = resolvePage(path, content, { sent: url.searchParams.get('envoyee') === '1', ref: (url.searchParams.get('ref') ?? '').replace(/[^A-Z0-9]/gi, '').slice(0, 8).toUpperCase(), values: url.searchParams.get('poste') ? { position: url.searchParams.get('poste')!.slice(0, 60) } : undefined }, stats, track);
    return html(renderPage(page, content, path, origin), page.status ?? 200, path === '/suivi' ? { 'cache-control': 'no-store' } : undefined);
  }

  return async function handle(request: Request, host: { store: Store; env: Env; ip: string; waitUntil?: (promise: Promise<unknown>) => void }): Promise<Response> {
    const url = new URL(request.url);
    const secure = url.protocol === 'https:';
    const origin = (host.env.SITE_URL || url.origin).replace(/\/+$/, '');
    let response: Response;
    try {
      // L'adresse IP n'est jamais enregistrée en clair.
      const visitor = (await hmac(host.env.SESSION_SECRET || 'paris-rp', `ip:${host.ip}`)).slice(0, 24);
      response = await route(request, { store: host.store, env: host.env, visitor, limiter, waitUntil: host.waitUntil ?? ((p) => void p.catch(() => {})) }, url, secure, origin);
    } catch (error) {
      const known = error instanceof HttpError;
      if (!known) console.error(error);
      const status = known ? error.status : 500;
      const message = known ? error.message : 'Une erreur est survenue. Réessayez dans un instant.';
      response = url.pathname.startsWith('/api/') ? json({ error: message }, status) : new Response(message, { status, headers: { 'content-type': 'text/plain; charset=utf-8' } });
    }
    // Les pages publiques et l'aperçu peuvent être affichés dans l'administration (même site uniquement).
    const framable = url.pathname === '/api/admin/preview' || !(url.pathname === '/admin' || url.pathname.startsWith('/api/'));
    const secured = withSecurityHeaders(response, secure, framable);
    return request.method === 'HEAD' ? new Response(null, secured) : secured;
  };
}
