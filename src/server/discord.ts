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

const WEBHOOK_RE = /^https:\/\/(?:(?:canary|ptb)\.)?discord(?:app)?\.com\/api(?:\/v\d+)?\/webhooks\/\d+\/[\w-]+/;

/** Adresse du webhook : nom de variable tolérant (tout nom contenant « webhook »), espaces, guillemets et paramètres acceptés. */
export function findWebhook(env: Record<string, unknown>): { name: string; url: string } | { name: string; problem: string } | null {
  const names = [...WEBHOOK_NAMES, ...Object.keys(env).filter((k) => /webhook/i.test(k) && !(WEBHOOK_NAMES as readonly string[]).includes(k))];
  let bad: { name: string; problem: string } | null = null;
  for (const name of names) {
    const value = env[name];
    if (typeof value !== 'string' || !value.trim()) continue;
    const clean = value.trim().replace(/^["'“”]+|["'“”]+$/g, '').trim();
    const match = clean.match(WEBHOOK_RE);
    if (match) return { name, url: clean.split(/\s/)[0]! };
    bad ??= { name, problem: 'La valeur n’a pas la forme d’une adresse de webhook Discord (https://discord.com/api/webhooks/…).' };
  }
  return bad;
}

export const webhookUrl = (env: Record<string, unknown>) => {
  const found = findWebhook(env);
  return found && 'url' in found ? found.url : null;
};

/** Test d'envoi pour l'administration : explique précisément ce qui ne va pas. */
export async function testWebhook(env: Record<string, unknown>, doFetch: Fetcher = fetch): Promise<{ ok: boolean; message: string }> {
  const found = findWebhook(env);
  if (!found) return { ok: false, message: 'Aucune variable de webhook n’est reçue par ce site. Ajoutez le secret DISCORD_WEBHOOK_URL dans Cloudflare → Workers → paris-rp → Settings → Variables and Secrets, puis enregistrez et déployez.' };
  if ('problem' in found) return { ok: false, message: `La variable ${found.name} existe mais ${found.problem}` };
  try {
    const response = await doFetch(found.url, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ username: 'Paris RP · Recrutement', allowed_mentions: { parse: [] }, content: '✅ Test du webhook : les candidatures arriveront dans ce salon.' }), signal: AbortSignal.timeout(5000) });
    if (response.ok) return { ok: true, message: `Message de test envoyé via ${found.name}. Vérifiez le salon Discord du webhook.` };
    if (response.status === 404 || response.status === 401) return { ok: false, message: `Discord répond ${response.status} : ce webhook a été supprimé ou son adresse est incorrecte. Recréez-le dans Discord (Paramètres du salon → Intégrations → Webhooks) et collez la nouvelle adresse.` };
    return { ok: false, message: `Discord répond ${response.status}.` };
  } catch (error) {
    return { ok: false, message: `Envoi impossible : ${(error as Error).message}` };
  }
}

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
