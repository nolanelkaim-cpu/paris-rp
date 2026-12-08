import { JOB_TEXTS } from '../shared/job-texts';
import { contentSchema, type Application, type Content } from '../shared/schema';
import defaults from '../../content/default.json';
import type { Store } from './storage';

export const defaultContent: Content = contentSchema.parse(defaults);

/**
 * Contenu publié : celui enregistré par l'administration, sinon content/default.json.
 * Les rubriques ajoutées par une future version sont complétées avec les valeurs par défaut.
 */
/** Anciennes invitations Discord : remplacées par l'invitation officielle actuelle, même si l'ancienne est enregistrée. */
const OLD_DISCORD = /^https?:\/\/(?:www\.)?discord\.gg\/(?:K6VXe2UcX6|v3PZvBJXG)\/?$/;

/** Nouvelles affiches des métiers : appliquées une seule fois (ensuite, l'administration reste maîtresse des images). */
const METIER_IMAGES: [RegExp, string][] = [
  [/police/i, 'police'], [/pompier/i, 'pompiers'], [/samu|médical|medical/i, 'samu'], [/gendarm/i, 'gendarmerie'],
  [/^\s*dir\b|routes/i, 'dir'], [/ratp|transport/i, 'ratp'], [/illégal|illegal/i, 'illegal'], [/^\s*citoyens?\s*$/i, 'citoyens'],
];
const METIERS_FLAG = 'migration:metiers-affiches-v1';

/** Complète les fiches métiers vides (missions, conditions) avec les textes de départ. */
function fillJobTexts(content: Content) {
  for (const job of content.jobs.items) {
    const hit = JOB_TEXTS.find((t) => t.match.test(job.title) || t.match.test(job.id));
    if (!hit) continue;
    if (job.missions.length === 0) job.missions = hit.missions;
    if (!job.requirements) job.requirements = hit.requirements;
  }
}

const TEXTES_FLAG = 'migration:metiers-textes-v1';

async function migrateMetierTexts(store: Store, content: Content) {
  if (await store.getText(TEXTES_FLAG)) return;
  fillJobTexts(content);
  await saveContent(store, content);
  await store.put(TEXTES_FLAG, '1');
}

async function migrateMetierImages(store: Store, content: Content) {
  if (await store.getText(METIERS_FLAG)) return;
  for (const job of content.jobs.items) {
    const hit = METIER_IMAGES.find(([re]) => re.test(job.title) || re.test(job.id));
    if (hit) job.image = `/images/metiers/${hit[1]}.jpg`;
  }
  await saveContent(store, content);
  await store.put(METIERS_FLAG, '1');
}

export async function loadContent(store: Store): Promise<Content> {
  const raw = await store.getText('content');
  if (!raw) { const fresh = structuredClone(defaultContent); fillJobTexts(fresh); return fresh; }
  try {
    const content = contentSchema.parse({ ...defaultContent, ...JSON.parse(raw) });
    if (OLD_DISCORD.test(content.links.discord)) content.links.discord = defaultContent.links.discord;
    try {
      await migrateMetierImages(store, content);
      await migrateMetierTexts(store, content);
    } catch (error) {
      console.error('Migration des images de métiers ignorée :', error);
    }
    return content;
  } catch (error) {
    // On échoue explicitement : afficher les valeurs par défaut risquerait d'écraser les données.
    console.error('Contenu enregistré invalide :', error);
    throw new Error('Contenu enregistré invalide.');
  }
}

export const saveContent = (store: Store, content: Content) => store.put('content', JSON.stringify(content));

export const APPLICATION_TTL = 180 * 24 * 60 * 60;
const key = (id: string) => `application:${id}`;

export async function listApplications(store: Store): Promise<Application[]> {
  const keys = await store.list('application:');
  const items = await Promise.all(keys.map((k) => store.getText(k)));
  return items.filter((v): v is string => v !== null).map((v) => JSON.parse(v) as Application).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

/** Enregistre la candidature en conservant sa date d'expiration d'origine. */
export async function saveApplication(store: Store, application: Application) {
  const age = Math.floor((Date.now() - Date.parse(application.createdAt)) / 1000);
  await store.put(key(application.id), JSON.stringify(application), Math.max(60, APPLICATION_TTL - age));
}

export async function getApplication(store: Store, id: string) {
  const raw = await store.getText(key(id));
  return raw ? (JSON.parse(raw) as Application) : null;
}

export const deleteApplication = (store: Store, id: string) => store.delete(key(id));
