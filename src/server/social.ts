/**
 * Statistiques en direct des réseaux officiels. Chaque source est indépendante : si l'une échoue,
 * on reprend sa dernière valeur connue, sinon elle est simplement masquée (jamais de chiffre inventé).
 *  - Discord : invitation publique (membres, en ligne)
 *  - Roblox : API publique des groupes (membres)
 *  - YouTube : API officielle YouTube Data (clé secrète YOUTUBE_API_KEY)
 *  - TikTok : lecture de la page publique du profil (pas d'API publique : peut échouer)
 */
import type { Content } from '../shared/schema';
import { discordStats, type DiscordStats, type Fetcher } from './discord';
import type { Store } from './storage';

export type SiteStats = {
  discord?: DiscordStats;
  roblox?: { members: number };
  youtube?: { subscribers: number; url: string };
  tiktok?: { followers: number };
};

export type SocialEnv = { YOUTUBE_API_KEY?: string; YOUTUBE_HANDLE?: string };

const memory = new Map<string, { at: number; value: number }>();
const ttl = { roblox: 60_000, youtube: 300_000, tiktok: 300_000 } as const;
const UA = 'Mozilla/5.0 (compatible; ParisRPBot/1.0; +https://paris-rp.parisrp-roblox.workers.dev)';

/** Valeur en direct avec cache court ; en cas d'échec, dernière valeur enregistrée. */
async function cached(key: keyof typeof ttl, id: string, store: Store, now: number, load: () => Promise<number>): Promise<number | null> {
  const k = `${key}:${id}`;
  const hit = memory.get(k);
  if (hit && now - hit.at < ttl[key]) return hit.value;
  try {
    const value = await load();
    if (!Number.isFinite(value) || value < 0) throw new Error('valeur invalide');
    const previous = hit?.value;
    memory.set(k, { at: now, value });
    if (previous !== value) await store.put(`stats:${k}`, String(value)).catch(() => {});
    return value;
  } catch (error) {
    console.error(`Statistiques ${key} indisponibles :`, (error as Error).message);
    const saved = Number(await store.getText(`stats:${k}`).catch(() => null));
    return Number.isFinite(saved) && saved > 0 ? saved : null;
  }
}

export const robloxGroupId = (link: string) => link.match(/\/(?:g|groups?)\/(\d{3,12})/)?.[1] ?? null;
export const tiktokHandle = (link: string) => link.match(/tiktok\.com\/@([\w.]{2,40})/i)?.[1] ?? null;

/** « 1 abonné », « 54 abonnés », « 1,2 k abonnés », « 2,5 M d’abonnés » → nombre (arrondi par YouTube au-delà de 1 000). */
export const parseYouTubeSubscribers = (html: string): number | null => {
  const text = html.match(/"subscriberCountText"[\s\S]{0,400}?"simpleText"\s*:\s*"([^"]+)"/)?.[1]
    ?? html.match(/"label"\s*:\s*"([^"]*abonn[^"]*)"/i)?.[1];
  if (!text) return null;
  const match = text.replace(/[\u00a0\u202f]/g, ' ').match(/(\d[\d\s.,]*)\s*(k|m|md|mil|mio)?/i);
  if (!match) return null;
  const unit = (match[2] ?? '').toLowerCase();
  const raw = match[1]!.trim();
  const number = unit ? Number(raw.replace(/\s/g, '').replace(',', '.')) : Number(raw.replace(/[\s.,]/g, ''));
  if (!Number.isFinite(number)) return null;
  const factor = unit === 'k' || unit === 'mil' ? 1e3 : unit === 'm' || unit === 'mio' ? 1e6 : unit === 'md' ? 1e9 : 1;
  return Math.round(number * factor);
};

export const parseTikTokFollowers = (html: string): number | null => {
  const match = html.match(/"followerCount"\s*:\s*(\d+)/);
  return match ? Number(match[1]) : null;
};

export async function siteStats(content: Content, env: SocialEnv, store: Store, doFetch: Fetcher = fetch, now = Date.now()): Promise<SiteStats> {
  const groupId = robloxGroupId(content.links.group);
  const handle = tiktokHandle(content.links.tiktok);
  const ytHandle = (env.YOUTUBE_HANDLE || 'parisrp_Roblox').replace(/^@/, '');
  const ytKey = env.YOUTUBE_API_KEY;
  const get = (url: string, headers: Record<string, string> = {}) => doFetch(url, { headers: { accept: '*/*', ...headers }, signal: AbortSignal.timeout(4000) });

  const [discord, roblox, youtube, tiktok] = await Promise.all([
    discordStats(content.links.discord, store, doFetch, now),
    groupId ? cached('roblox', groupId, store, now, async () => {
      const r = await get(`https://groups.roblox.com/v1/groups/${groupId}`);
      if (!r.ok) throw new Error(`Roblox ${r.status}`);
      return Number(((await r.json()) as { memberCount?: unknown }).memberCount);
    }) : null,
    cached('youtube', ytHandle, store, now, async () => {
      // 1) API officielle si une clé est configurée ; 2) sinon (ou en cas d'échec) lecture de la page publique de la chaîne.
      if (ytKey) {
        try {
          const r = await get(`https://www.googleapis.com/youtube/v3/channels?part=statistics&forHandle=${encodeURIComponent(ytHandle)}&key=${encodeURIComponent(ytKey)}`);
          if (!r.ok) throw new Error(`YouTube ${r.status}`);
          const data = (await r.json()) as { items?: { statistics?: { subscriberCount?: unknown; hiddenSubscriberCount?: boolean } }[] };
          const stats = data.items?.[0]?.statistics;
          if (stats && !stats.hiddenSubscriberCount && Number.isFinite(Number(stats.subscriberCount))) return Number(stats.subscriberCount);
        } catch (error) {
          console.error('API YouTube en échec, lecture de la page publique :', (error as Error).message);
        }
      }
      const r = await get(`https://www.youtube.com/@${encodeURIComponent(ytHandle)}`, { 'user-agent': UA, 'accept-language': 'fr-FR,fr;q=0.9', cookie: 'SOCS=CAESEwgDEgk0ODE3Nzk3MjQaAmVuIAEaBgiA_LyaBg; CONSENT=YES+1' });
      if (!r.ok) throw new Error(`YouTube page ${r.status}`);
      const n = parseYouTubeSubscribers(await r.text());
      if (n === null) throw new Error('compteur introuvable dans la page');
      return n;
    }),
    handle ? cached('tiktok', handle, store, now, async () => {
      const r = await get(`https://www.tiktok.com/@${handle}`, { 'user-agent': UA, 'accept-language': 'fr-FR,fr;q=0.9' });
      if (!r.ok) throw new Error(`TikTok ${r.status}`);
      const n = parseTikTokFollowers(await r.text());
      if (n === null) throw new Error('compteur introuvable dans la page');
      return n;
    }) : null,
  ]);

  return {
    ...(discord ? { discord } : {}),
    ...(roblox !== null ? { roblox: { members: roblox } } : {}),
    ...(youtube !== null ? { youtube: { subscribers: youtube, url: `https://www.youtube.com/@${ytHandle}` } } : {}),
    ...(tiktok !== null ? { tiktok: { followers: tiktok } } : {}),
  };
}
