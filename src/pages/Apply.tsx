import { AVAILABILITIES, type Content } from '../shared/schema';
import { PlatformButton } from '../components/ui';
import { PageHero, recruitingLabel } from '../components/sections';

export type ApplyState = { sent?: boolean; ref?: string; error?: string; fields?: Record<string, string>; values?: Record<string, string> };

export function Apply({ content, state }: { content: Content; state: ApplyState }) {
  const { recruitment, links } = content;
  const jobs = content.jobs.items.filter((j) => j.visible);
  const { values = {}, fields = {} } = state;
  const field = (name: string) => ({
    id: name,
    name,
    defaultValue: values[name],
    required: true,
    'aria-invalid': fields[name] ? true : undefined,
    'aria-describedby': fields[name] ? `${name}-erreur` : undefined,
  });
  const error = (name: string) => fields[name] && <p id={`${name}-erreur`} className="field-error">{fields[name]}</p>;

  return (
    <>
      <PageHero id="candidatures-titre" title="Candidatures" eyebrow="Rejoindre l’équipe" intro="Services, conditions d’accès et étapes pour rejoindre l’équipe de Paris RP.">
        <p className={`apply-state ${recruitment.open ? 'is-open' : 'is-closed'}`}>
          <span aria-hidden="true" />{recruitment.open ? 'Recrutement ouvert' : 'Recrutement fermé pour le moment'}
        </p>
      </PageHero>
      <section className="section section-body" aria-labelledby="candidatures-titre">
        <div className="wrap max-w-5xl!">
        {!state.sent && (
          <div className="grid gap-14">
            {jobs.length > 0 && (
              <section aria-labelledby="services">
                <h2 id="services" className="title">Services et conditions d’accès</h2>
                <ul className="apply-services mt-8">
                  {jobs.map((job, i) => (
                    <li key={job.id} className="apply-service">
                      <span className="apply-num" aria-hidden="true">{String(i + 1).padStart(2, '0')}</span>
                      <div>
                        <p className="flex flex-wrap items-center justify-between gap-2">
                          <a href={`/metiers/${job.id}`} className="font-semibold text-ivoire hover:text-or-clair">{job.title}</a>
                          <span className={`recruit recruit-${job.recruiting}`}>{recruitingLabel(job)}</span>
                        </p>
                        {job.requirements && <p className="mt-2 text-sm text-mist">{job.requirements}</p>}
                      </div>
                    </li>
                  ))}
                </ul>
              </section>
            )}
            <section aria-labelledby="etapes">
              <h2 id="etapes" className="title">Étapes de candidature</h2>
              <ol className="steps mt-8">
                <li><span aria-hidden="true">1</span>Consultez le <a className="link" href="/reglement">règlement</a> et la fiche du métier qui vous intéresse.</li>
                <li><span aria-hidden="true">2</span>Quand le recrutement est ouvert, remplissez le formulaire de cette page.</li>
                <li><span aria-hidden="true">3</span>L’équipe étudie les candidatures. Les annonces officielles sont publiées sur le Discord.</li>
              </ol>
            </section>
          </div>
        )}
        {state.sent ? (
          <div className="notice notice-ok mt-8" role="status">
            <p className="text-lg font-semibold">Candidature envoyée.</p>
            {state.ref && <p className="mt-2">Votre référence : <strong className="tracking-widest">{state.ref}</strong> — notez-la, elle permet à l’équipe de retrouver votre dossier.</p>}
            <p className="mt-2"><a href="/suivi" className="underline">Suivre ma candidature</a> avec cette référence et votre pseudo Roblox.</p>
            <p className="mt-1">L’équipe la consultera et vous recontactera sur Discord. Pensez à rejoindre le serveur.</p>
            <ol className="steps mt-5">
              <li><span aria-hidden="true">1</span>Rejoignez le serveur Discord pour être joignable.</li>
              <li><span aria-hidden="true">2</span>Surveillez vos messages privés : l’équipe vous contactera là-bas.</li>
              <li><span aria-hidden="true">3</span>Ne renvoyez pas le formulaire : cela ne ferait qu’encombrer le dossier.</li>
            </ol>
            <PlatformButton platform="discord" links={links} variant="primary" className="mt-5" />
          </div>
        ) : !recruitment.open ? (
          <div className="callout callout-lg mt-14">
            <div>
              <p className="text-xl font-semibold">Le recrutement est fermé pour le moment.</p>
              <p className="mt-1 text-mist">La prochaine ouverture sera annoncée sur le Discord. Une question avant de postuler ? Venez en parler avec l’équipe.</p>
            </div>
            <PlatformButton platform="discord" links={links} variant="primary" />
          </div>
        ) : (
          <>
            <h2 id="postuler" className="title mt-16">Postuler</h2>
            <p className="mt-4 text-lg text-mist">{recruitment.intro}</p>
            {state.error && <p className="notice notice-error mt-6" role="alert">{state.error}</p>}
            <form method="post" action="/candidature" className="form form-apply mt-8">
              <label htmlFor="roblox">Pseudo Roblox</label>
              <input {...field('roblox')} type="text" maxLength={20} autoComplete="off" />
              {error('roblox')}
              <label htmlFor="discord">Pseudo Discord</label>
              <input {...field('discord')} type="text" maxLength={40} autoComplete="off" />
              {error('discord')}
              <label htmlFor="position">Poste souhaité</label>
              <select {...field('position')} defaultValue={values.position ?? ''}>
                <option value="" disabled>Choisir un poste</option>
                {recruitment.positions.map((p) => <option key={p}>{p}</option>)}
              </select>
              {error('position')}
              <label htmlFor="availability">Disponibilités</label>
              <select {...field('availability')} defaultValue={values.availability ?? ''}>
                <option value="" disabled>Choisir vos disponibilités</option>
                {AVAILABILITIES.map((a) => <option key={a}>{a}</option>)}
              </select>
              {error('availability')}
              <label htmlFor="motivation">Motivation (50 caractères minimum)</label>
              <textarea {...field('motivation')} rows={7} minLength={50} maxLength={2000} />
              <p className="char-count" data-count-for="motivation" data-min="50" aria-live="polite">50 caractères minimum</p>
              {error('motivation')}
              <p className="text-sm text-mist">N’indiquez ni nom réel, ni adresse, ni numéro de téléphone, ni mot de passe.</p>
              <div className="hidden" aria-hidden="true">
                <label htmlFor="website">Ne pas remplir</label>
                <input id="website" name="website" type="text" tabIndex={-1} autoComplete="off" />
              </div>
              <label className="check">
                <input type="checkbox" name="consent" required />
                <span>J’ai au moins 13 ans et j’accepte que ces informations soient utilisées pour traiter ma candidature (<a className="link" href="/confidentialite">confidentialité</a>).</span>
              </label>
              {error('consent')}
              <button type="submit" className="btn btn-primary justify-self-start" data-submit>Envoyer ma candidature</button>
            </form>
          </>
        )}
        </div>
      </section>
    </>
  );
}
