/**
 * Intégrations Discord :
 * - statistiques publiques (membres, en ligne) lues sur l'invitation officielle, sans clé ni bot ;
 * - notification des candidatures par webhook (l'adresse du webhook est un secret d'environnement).
 */
import type { Application } from '../shared/schema';
import type { Store } from './storage';

export type DiscordStats = { members: number; online: number };
export type Fetcher = typeof fetch;

export const WEBHOOK_NAMES = ['DISCORD_WEBHOOK_URL', 'WEBHOOK_URL', 'DISCORD_WEBHOOK'] as const;

/** Code d'invitation extrait d'un lien discord.gg/… ou discord.com/invite/… */
export function inviteCode(link: string): string | null {
  const match = link.match(/^https?:\/\/(?:www\.)?(?:discord\.gg|discord(?:app)?\.com\/invite)\/([A-Za-z0-9-]{2,40})(?:[/?#].*)?$/);
  return match ? match[1]! : null;
}

const CACHE_SECONDS = 300;
const memory = new Map<string, { at: number; stats: DiscordStats }>();

export async function discordStats(link: string, store: Store, doFetch: Fetcher = fetch, now = Date.now()): Promise<DiscordStats | null> {
  const code = inviteCode(link);
  if (!code) return null;
  const cached = memory.get(code);
  if (cached && now - cached.at < CACHE_SECONDS * 1000) return cached.stats;
  const key = `stats:discord:${code}`;
  try {
    const response = await doFetch(`https://discord.com/api/v10/invites/${code}?with_counts=true`, { headers: { accept: 'application/json' }, signal: AbortSignal.timeout(4000) });
    if (!response.ok) throw new Error(`Discord ${response.status}`);
    const data = (await response.json()) as { approximate_member_count?: unknown; approximate_presence_count?: unknown };
    const members = Number(data.approximate_member_count);
    if (!Number.isFinite(members) || members < 0) throw new Error('Réponse Discord inattendue');
    const online = Number(data.approximate_presence_count);
    const stats = { members, online: Number.isFinite(online) && online >= 0 ? online : 0 };
    memory.set(code, { at: now, stats });
    // Dernière valeur connue, au cas où Discord serait momentanément injoignable.
    await store.put(key, JSON.stringify(stats)).catch(() => {});
    return stats;
  } catch (error) {
    console.error('Statistiques Discord indisponibles :', (error as Error).message);
    try {
      const saved = JSON.parse((await store.getText(key)) ?? 'null') as DiscordStats | null;
      if (saved && Number.isFinite(saved.members)) return saved;
    } catch { /* ignoré */ }
    return null;
  }
}

export const webhookUrl = (env: Record<string, unknown>) => {
  for (const name of WEBHOOK_NAMES) {
    const value = env[name];
    if (typeof value === 'string' && /^https:\/\/(?:(?:canary|ptb)\.)?discord(?:app)?\.com\/api\/webhooks\/\d+\/[\w-]+$/.test(value.trim())) return value.trim();
  }
  return null;
};

const cut = (text: string, max: number) => (text.length > max ? `${text.slice(0, max - 1)}…` : text);

/** Envoie la candidature dans le salon du webhook. Aucune mention n'est autorisée. */
export async function notifyApplication(url: string, application: Application, siteOrigin: string, doFetch: Fetcher = fetch) {
  const body = {
    username: 'Paris RP · Recrutement',
    allowed_mentions: { parse: [] },
    embeds: [{
      title: cut(`Nouvelle candidature : ${application.position}`, 250),
      color: 0xcfa95a,
      url: `${siteOrigin}/admin`,
      fields: [
        { name: 'Pseudo Roblox', value: cut(application.roblox, 100), inline: true },
        { name: 'Pseudo Discord', value: cut(application.discord, 100), inline: true },
        { name: 'Poste souhaité', value: cut(application.position, 100), inline: true },
        { name: 'Disponibilités', value: cut(application.availability, 300) },
        { name: 'Motivation', value: cut(application.motivation, 1000) },
      ],
      footer: { text: `Réf. ${application.id.replace(/-/g, '').slice(0, 8).toUpperCase()} · à traiter dans l’administration du site` },
      timestamp: application.createdAt,
    }],
  };
  const response = await doFetch(url, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body), signal: AbortSignal.timeout(5000) });
  if (!response.ok) throw new Error(`Webhook Discord : réponse ${response.status}`);
}
