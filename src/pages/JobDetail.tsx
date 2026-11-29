import { JOB_STATUSES, type Content, type Job } from '../shared/schema';
import { PlatformButton, Picture } from '../components/ui';
import { recruitingLabel } from '../components/sections';

export function JobDetail({ content, job }: { content: Content; job: Job }) {
  const open = job.recruiting === 'ouvert' && content.recruitment.open;
  return (
    <article className="section section-page">
      <div className="wrap max-w-4xl!">
        <a href="/metiers" className="link">Retour aux métiers</a>
        <Picture src={job.image} alt="" className="mt-6 aspect-video w-full rounded-xl object-cover md:aspect-[21/9]" eager />
        <h1 className="title mt-8">{job.title}</h1>
        <p className="mt-4 flex flex-wrap gap-x-6 gap-y-1">
          <span className={`status status-${job.status} mt-0! pt-0!`}>{JOB_STATUSES[job.status]}</span>
          <span className={`recruit recruit-${job.recruiting}`}>{recruitingLabel(job)}</span>
        </p>
        <p className="mt-6 text-xl">{job.description}</p>

        {job.missions.length > 0 && (
          <section className="mt-10" aria-labelledby="missions">
            <h2 id="missions" className="subtitle">Missions dans le jeu</h2>
            <ul className="checklist mt-4">
              {job.missions.map((m, i) => <li key={i}>{m}</li>)}
            </ul>
          </section>
        )}

        {job.requirements && (
          <section className="mt-10" aria-labelledby="conditions">
            <h2 id="conditions" className="subtitle">Conditions d’accès</h2>
            <p className="mt-4 whitespace-pre-line text-lg text-white/80">{job.requirements}</p>
          </section>
        )}

        {job.details.split(/\n{2,}/).filter(Boolean).map((p, i) => (
          <p key={i} className="mt-6 whitespace-pre-line text-lg text-white/80">{p}</p>
        ))}

        <div className="callout mt-12">
          <div>
            <p className="text-lg font-semibold">{open ? 'Ce service recrute.' : 'Intéressé par ce métier ?'}</p>
            <p className="mt-1 text-mist">{open ? 'Remplissez le formulaire de recrutement.' : 'Les annonces de recrutement sont publiées sur le Discord.'}</p>
          </div>
          <div className="flex flex-wrap gap-3">
            {open && <a href="/candidature" className="btn btn-primary">Postuler</a>}
            <PlatformButton platform="discord" links={content.links} variant={open ? 'ghost' : 'primary'} />
            <PlatformButton platform="game" links={content.links} />
          </div>
        </div>
      </div>
    </article>
  );
}
