import { applicationSchema } from '../shared/schema';
import { resolvePage } from '../pages';
import type { ApplyState } from '../pages/Apply';
import { loadContent, saveApplication } from './data';
import { HttpError, html, readBody } from './http';
import { renderPage } from './render';
import type { Context } from './app';

const MAX_STORED = 500;

/** Réception du formulaire de candidature (fonctionne sans JavaScript). */
export async function submitApplication(request: Request, ctx: Context, origin: string) {
  const content = await loadContent(ctx.store);
  const reply = (state: ApplyState, status: number) => html(renderPage(resolvePage('/candidature', content, state), content, '/candidature', origin), status);

  const source = request.headers.get('origin');
  if (source && source !== 'null' && new URL(source).host !== new URL(request.url).host) throw new HttpError(403, 'Origine de la requête refusée.');
  if (!content.recruitment.open) return reply({}, 403);

  const values = Object.fromEntries(new URLSearchParams(new TextDecoder().decode(await readBody(request, 16 * 1024))));
  const done = () => new Response(null, { status: 303, headers: { location: '/candidature?envoyee=1' } });
  if (values.website) return done(); // piège à robots

  const parsed = applicationSchema.safeParse(values);
  const fields: Record<string, string> = {};
  if (!parsed.success) for (const issue of parsed.error.issues) fields[String(issue.path[0])] ??= issue.message;
  else if (!content.recruitment.positions.includes(parsed.data.position)) fields.position = 'Choisissez un poste proposé.';
  if (!parsed.success || fields.position) return reply({ error: 'Corrigez les champs signalés ci-dessous.', fields, values }, 422);

  // Les erreurs de saisie ne consomment pas le quota, seuls les envois valides comptent.
  if (!(await ctx.limiter.take(ctx.store, `apply:${ctx.visitor}`, 3, 24 * 60 * 60))) {
    return reply({ error: 'Limite d’envois atteinte. Réessayez demain.', values }, 429);
  }
  if ((await ctx.store.list('application:')).length >= MAX_STORED) {
    return reply({ error: 'Les candidatures sont momentanément complètes. Contactez l’équipe sur Discord.', values }, 503);
  }
  const { consent: _consent, ...data } = parsed.data;
  await saveApplication(ctx.store, { ...data, id: crypto.randomUUID(), createdAt: new Date().toISOString(), status: 'nouvelle', note: '' });
  return done();
}
