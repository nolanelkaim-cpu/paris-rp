import type { ReactNode } from 'react';
import { GALLERY_CATEGORIES, JOB_STATUSES, RECRUITING_STATUSES, TEAM_ROLES, type Content, type Job, type News } from '../shared/schema';
import { Icon, Logo, PlatformButton, Picture, formatDate, type Platform, ExternalLink, PLATFORM_LABELS } from './ui';

export function Section({ id, title, intro, children, level = 2, more, tone = '' }: { id: string; title: string; intro?: string; children: ReactNode; level?: 1 | 2; more?: { href: string; label: string }; tone?: string }) {
  const Heading = level === 1 ? 'h1' : 'h2';
  return (
    <section id={id} className={`section ${tone} ${level === 1 ? 'section-page' : ''}`} aria-labelledby={`${id}-titre`}>
      <div className="wrap">
        <div className="mb-10 flex flex-wrap items-end justify-between gap-6">
          <div className="max-w-2xl">
            <Heading id={`${id}-titre`} className="title">{title}</Heading>
            {intro && <p className="mt-4 text-lg text-mist">{intro}</p>}
          </div>
          {more && <a href={more.href} className="btn btn-ghost btn-sm">{more.label}</a>}
        </div>
        {children}
      </div>
    </section>
  );
}

export function Hero({ content }: { content: Content }) {
  const { home, links, site } = content;
  return (
    <>
      <section className="hero" aria-labelledby="slogan">
        <Picture src={home.image} alt={home.imageAlt} className="hero-image" eager />
        <div className="hero-beam" aria-hidden="true" />
        <div className="hero-shade" aria-hidden="true" />
        <div className="wrap hero-content">
          <div className="flex flex-wrap items-center gap-3">
            <Logo large />
            {site.version && <span className="version-badge">Version {site.version}</span>}
          </div>
          <h1 id="slogan" className="hero-title">
            {/* Chaque phrase du slogan occupe sa propre ligne. */}
            {home.slogan.split(/(?<=[.!?])\s+/).map((sentence, i) => <span key={i} className="block">{sentence} </span>)}
          </h1>
          <p className="max-w-xl text-lg text-white/85">{home.intro}</p>
          <div className="flex flex-wrap gap-3">
            <ExternalLink href={links.game} className="btn btn-primary"><Icon name="game" /> Jouer maintenant</ExternalLink>
            <PlatformButton platform="discord" links={links} />
          </div>
        </div>
      </section>
      <nav className="quick" aria-label="Accès rapides officiels">
        <div className="wrap grid gap-3 py-5 sm:grid-cols-2 lg:grid-cols-4">
          <PlatformButton platform="game" links={links} variant="primary" />
          <PlatformButton platform="discord" links={links} />
          <PlatformButton platform="group" links={links} />
          <PlatformButton platform="tiktok" links={links} />
        </div>
      </nav>
    </>
  );
}

export function About({ content }: { content: Content }) {
  const { about } = content;
  return (
    <section id="presentation" className="section" aria-labelledby="presentation-titre">
      <div className="wrap grid gap-12 lg:grid-cols-[5fr_7fr]">
        <div className="lg:sticky lg:top-28 lg:self-start">
          <h2 id="presentation-titre" className="title">{about.title}</h2>
          {about.paragraphs.map((p, i) => (
            <p key={i} className={`mt-5 ${i === 0 ? 'text-xl text-white' : 'text-lg text-mist'}`}>{p}</p>
          ))}
        </div>
        <ul className="grid gap-5 sm:grid-cols-2">
          {about.cards.map((card, i) => (
            <li key={card.id} className={`feature reveal ${i % 2 ? 'sm:translate-y-8' : ''}`}>
              <Picture src={card.image} alt="" className="absolute inset-0 size-full object-cover" />
              <div className="feature-text">
                <h3 className="subtitle">{card.title}</h3>
                <p className="mt-2 text-sm text-white/85">{card.text}</p>
              </div>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

export const recruitingLabel = (job: Job) => RECRUITING_STATUSES[job.recruiting];

function JobCard({ job, page }: { job: Job; page: boolean }) {
  return (
    <li
      id={page ? job.id : undefined}
      data-category={JOB_STATUSES[job.status]}
      data-search={`${job.title} ${job.description}`.toLowerCase()}
      className="card reveal w-full sm:w-[calc(50%-0.625rem)] lg:w-[calc(33.333%-0.834rem)] xl:w-[calc(25%-0.938rem)]"
    >
      <div className="card-media"><Picture src={job.image} alt="" /></div>
      <div className="p-5">
        <h3 className="subtitle">{job.title}</h3>
        <p className="mt-2 text-mist">{job.description}</p>
        <p className={`status status-${job.status}`}>{JOB_STATUSES[job.status]}</p>
        <p className={`recruit recruit-${job.recruiting}`}>{recruitingLabel(job)}</p>
        <a href={`/metiers/${job.id}`} className="btn btn-ghost btn-sm mt-4" aria-label={`Découvrir le métier : ${job.title}`}>Découvrir le métier</a>
      </div>
    </li>
  );
}

export function Jobs({ content, page = false }: { content: Content; page?: boolean }) {
  const { jobs } = content;
  const items = jobs.items.filter((j) => j.visible);
  return (
    <Section id="metiers" title={jobs.title} intro={jobs.intro} level={page ? 1 : 2} tone="bg-panel" more={page ? undefined : { href: '/metiers', label: 'Voir la page des métiers' }}>
      {page && (
        <div className="toolbar">
          <label htmlFor="job-search" className="sr-only">Rechercher un métier</label>
          <input id="job-search" type="search" className="search" placeholder="Rechercher un métier…" autoComplete="off" data-search-input />
          <div className="filters" role="group" aria-label="Filtrer par disponibilité">
            {['Tout', ...Object.values(JOB_STATUSES)].map((c, i) => (
              <button key={c} type="button" className="chip" data-filter={i ? c : ''} aria-pressed={i === 0}>{c}</button>
            ))}
          </div>
        </div>
      )}
      <ul className="flex flex-wrap justify-center gap-5">
        {items.map((job) => <JobCard key={job.id} job={job} page={page} />)}
      </ul>
      {page && <p className="empty mt-5" data-empty hidden>Aucun métier ne correspond à votre recherche.</p>}
      {page && (
        <div className="callout mt-12">
          <p>Une question sur un métier ou un recrutement ?</p>
          <PlatformButton platform="discord" links={content.links} variant="primary" />
        </div>
      )}
    </Section>
  );
}

export function Gallery({ content, page = false }: { content: Content; page?: boolean }) {
  const { gallery } = content;
  const withImage = gallery.items.filter((i) => i.image);
  const items = page ? withImage : withImage.slice(0, 5);
  const used = GALLERY_CATEGORIES.filter((c) => withImage.some((i) => i.category === c));
  return (
    <Section id="galerie" title={gallery.title} intro={gallery.intro} level={page ? 1 : 2} more={page ? undefined : { href: '/galerie', label: 'Voir toute la galerie' }}>
      {page && (
        <div className="filters" role="group" aria-label="Filtrer la galerie">
          {['Tout', ...GALLERY_CATEGORIES].map((c, i) => (
            <button key={c} type="button" className="chip" data-filter={i ? c : ''} aria-pressed={i === 0}>{c}</button>
          ))}
        </div>
      )}
      {items.length ? (
        <ul className={`gallery ${page ? '' : 'gallery-featured'}`}>
          {items.map((item) => (
            <li key={item.id} data-category={item.category}>
              <a href={item.image} className="shot" data-lightbox data-caption={item.caption} data-description={item.description || undefined}>
                <Picture src={item.image} alt={item.caption} />
                <span className="shot-caption">{item.caption}</span>
              </a>
            </li>
          ))}
        </ul>
      ) : (
        <p className="empty">Les premières images arrivent bientôt.</p>
      )}
      {page && <p className="empty mt-5" data-empty hidden>Aucune image dans cette catégorie pour le moment. Catégories disponibles : {used.join(', ')}.</p>}
    </Section>
  );
}

const COMMUNITY: { platform: Platform; name: string; key: 'discord' | 'roblox' | 'tiktok' }[] = [
  { platform: 'discord', name: 'Discord', key: 'discord' },
  { platform: 'group', name: 'Roblox', key: 'roblox' },
  { platform: 'tiktok', name: 'TikTok', key: 'tiktok' },
];

export function Community({ content }: { content: Content }) {
  const { community, links } = content;
  return (
    <section id="communaute" className="section community" aria-labelledby="communaute-titre">
      <div className="wrap">
        <h2 id="communaute-titre" className="title">{community.title}</h2>
        <ul className="mt-10 grid gap-5 lg:grid-cols-3">
          {COMMUNITY.map(({ platform, name, key }) => (
            <li key={key} className="platform reveal">
              <span className="platform-icon"><Icon name={platform} /></span>
              <h3 className="subtitle">{name}</h3>
              <p className="text-white/80">{community[key]}</p>
              <PlatformButton platform={platform} links={links} variant={platform === 'discord' ? 'primary' : 'ghost'} className="mt-auto" />
            </li>
          ))}
        </ul>
        <p className="mt-8 text-white/80">
          Prêt à entrer en scène ?{' '}
          <ExternalLink href={links.game} className="link">{PLATFORM_LABELS.game}</ExternalLink>
        </p>
      </div>
    </section>
  );
}

/** Publiées uniquement : celles mises en avant d'abord, puis les plus récentes. */
export const publishedNews = (content: Content): News[] =>
  content.news.items.filter((n) => n.published).sort((a, b) => Number(b.featured) - Number(a.featured) || b.date.localeCompare(a.date));

export function NewsList({ content, page = false }: { content: Content; page?: boolean }) {
  const all = publishedNews(content);
  const items = page ? all : all.slice(0, 3);
  const used = [...new Set(all.map((n) => n.category))];
  return (
    <Section id="actualites" title={content.news.title} level={page ? 1 : 2} more={page ? undefined : { href: '/actualites', label: 'Toutes les actualités' }}>
      {items.length ? (
        <>
          {page && used.length > 1 && (
            <div className="filters" role="group" aria-label="Filtrer les actualités">
              {['Tout', ...used].map((c, i) => (
                <button key={c} type="button" className="chip" data-filter={i ? c : ''} aria-pressed={i === 0}>{c}</button>
              ))}
            </div>
          )}
          <ul className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
            {items.map((n) => (
              <li key={n.id} data-category={n.category} className="card reveal relative">
                <div className="card-media"><Picture src={n.image} alt="" /></div>
                <div className="p-5">
                  <p className="text-sm text-mist">
                    {n.featured && <span className="tag">À la une</span>}
                    <span className="tag tag-plain">{n.category}</span>{' '}
                    <time dateTime={n.date}>{formatDate(n.date)}</time>
                  </p>
                  <h3 className="subtitle mt-3"><a href={`/actualites/${n.id}`} className="stretched">{n.title}</a></h3>
                  <p className="mt-2 text-mist">{n.summary}</p>
                  <span className="read-more" aria-hidden="true">Lire l’actualité</span>
                </div>
              </li>
            ))}
          </ul>
          {page && <p className="empty" data-empty hidden>Aucune actualité dans cette catégorie pour le moment.</p>}
        </>
      ) : (
        <div className="callout">
          <div>
            <p className="text-lg font-semibold">Aucune actualité publiée pour le moment.</p>
            <p className="mt-1 text-mist">Mises à jour, annonces, événements et vie de la communauté seront publiés ici. En attendant, suivez-les sur le Discord.</p>
          </div>
          <PlatformButton platform="discord" links={content.links} variant="primary" />
        </div>
      )}
    </Section>
  );
}

const ROLE_PLURALS: Record<(typeof TEAM_ROLES)[number], string> = {
  Fondateur: 'Fondateurs',
  'Co-fondateur': 'Co-fondateurs',
  Développeur: 'Développeurs',
  Administrateur: 'Administrateurs',
  Modérateur: 'Modérateurs',
  'Responsable de service': 'Responsables de service',
};

export function Team({ content, page = false }: { content: Content; page?: boolean }) {
  const { team } = content;
  const groups = TEAM_ROLES.map((role) => ({ role, members: team.members.filter((m) => m.role === role) })).filter((g) => g.members.length);
  return (
    <Section id="equipe" title={team.title} intro={team.intro} level={page ? 1 : 2} tone="bg-panel">
      {groups.length ? (
        <div className="grid gap-10">
          {groups.map(({ role, members }) => (
            <div key={role}>
              <h3 className="role-heading">{ROLE_PLURALS[role]}</h3>
              <ul className="grid grid-cols-2 gap-4 md:grid-cols-4">
                {members.map((m) => (
                  <li key={m.id} className="member reveal">
                    {m.avatar ? (
                      <img src={m.avatar} alt="" width={96} height={96} loading="lazy" className="avatar" />
                    ) : (
                      <svg viewBox="0 0 96 96" className="avatar" aria-hidden="true"><circle cx="48" cy="37" r="17" fill="currentColor" /><path d="M16 96c0-22 14-34 32-34s32 12 32 34Z" fill="currentColor" /></svg>
                    )}
                    <h4 className={`mt-4 font-semibold break-words ${m.name ? 'text-white' : 'text-mist'}`}>{m.name || 'Pseudo à venir'}</h4>
                    <p className="role">{m.role}</p>
                    {m.bio && <p className="mt-3 text-sm text-mist">{m.bio}</p>}
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      ) : (
        <p className="empty">La présentation de l’équipe arrive bientôt.</p>
      )}
    </Section>
  );
}

export function Faq({ content, page = false }: { content: Content; page?: boolean }) {
  const { faq, links } = content;
  const Heading = page ? 'h1' : 'h2';
  return (
    <section id="faq" className={`section ${page ? 'section-page' : ''}`} aria-labelledby="faq-titre">
      <div className="wrap grid gap-10 lg:grid-cols-[4fr_8fr]">
        <div>
          <Heading id="faq-titre" className="title">{faq.title}</Heading>
          <p className="mt-4 mb-6 text-lg text-mist">Vous ne trouvez pas votre réponse ? L’équipe vous répond sur le Discord.</p>
          <PlatformButton platform="discord" links={links} />
        </div>
        <div className="grid content-start gap-3">
          {faq.items.map((item) => (
            <details key={item.id} className="faq">
              <summary>{item.question}</summary>
              <p>{item.answer}</p>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}
