import type { Content } from '../shared/schema';
import { PlatformButton } from '../components/ui';
import { recruitingLabel } from '../components/sections';

export type ApplyState = { sent?: boolean; error?: string; fields?: Record<string, string>; values?: Record<string, string> };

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
    <section className="section section-page">
      <div className="wrap max-w-3xl!">
        <h1 className="title">Recrutement</h1>
        {!state.sent && (
          <div className="mt-8 grid gap-6">
            {jobs.length > 0 && (
              <section aria-labelledby="services">
                <h2 id="services" className="subtitle">Services et conditions d’accès</h2>
                <ul className="mt-4 grid gap-3">
                  {jobs.map((job) => (
                    <li key={job.id} className="box">
                      <p className="flex flex-wrap items-center justify-between gap-2">
                        <a href={`/metiers/${job.id}`} className="link">{job.title}</a>
                        <span className={`recruit recruit-${job.recruiting}`}>{recruitingLabel(job)}</span>
                      </p>
                      {job.requirements && <p className="mt-2 text-mist">{job.requirements}</p>}
                    </li>
                  ))}
                </ul>
              </section>
            )}
            <section aria-labelledby="etapes">
              <h2 id="etapes" className="subtitle">Étapes de candidature</h2>
              <ol className="rules-list mt-4">
                <li>Consultez le <a className="link" href="/reglement">règlement</a> et la fiche du métier qui vous intéresse.</li>
                <li>Quand le recrutement est ouvert, remplissez le formulaire ci-dessous.</li>
                <li>L’équipe étudie les candidatures. Les annonces officielles sont publiées sur le Discord.</li>
              </ol>
            </section>
            <div className="flex flex-wrap items-center gap-3">
              <PlatformButton platform="discord" links={links} variant="ghost" />
              <span className="text-sm text-mist">Une question avant de postuler ? Venez en parler sur le Discord.</span>
            </div>
          </div>
        )}
        {state.sent ? (
          <div className="notice notice-ok mt-8" role="status">
            <p className="text-lg font-semibold">Candidature envoyée.</p>
            <p className="mt-1">L’équipe la consultera et vous recontactera sur Discord. Pensez à rejoindre le serveur.</p>
            <PlatformButton platform="discord" links={links} variant="primary" className="mt-5" />
          </div>
        ) : !recruitment.open ? (
          <div className="callout mt-10">
            <div>
              <p className="text-lg font-semibold">Le recrutement est fermé pour le moment.</p>
              <p className="mt-1 text-mist">La prochaine ouverture sera annoncée sur le Discord.</p>
            </div>
            <PlatformButton platform="discord" links={links} variant="primary" />
          </div>
        ) : (
          <>
            <h2 className="subtitle mt-12">Postuler</h2>
            <p className="mt-4 text-lg text-mist">{recruitment.intro}</p>
            {state.error && <p className="notice notice-error mt-6" role="alert">{state.error}</p>}
            <form method="post" action="/candidature" className="form mt-8">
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
              <input {...field('availability')} type="text" maxLength={300} />
              {error('availability')}
              <label htmlFor="motivation">Motivation (50 caractères minimum)</label>
              <textarea {...field('motivation')} rows={7} minLength={50} maxLength={2000} />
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
              <button type="submit" className="btn btn-primary justify-self-start">Envoyer ma candidature</button>
            </form>
          </>
        )}
      </div>
    </section>
  );
}
