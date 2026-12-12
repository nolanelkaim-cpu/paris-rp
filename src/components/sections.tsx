import type { ReactNode } from 'react';
import { GALLERY_CATEGORIES, JOB_STATUSES, RECRUITING_STATUSES, type Content, type Job, type News } from '../shared/schema';
import { Icon, PlatformButton, Picture, formatDate, type Platform, ExternalLink } from './ui';

/** Bandeau de titre commun à toutes les pages intérieures : un panneau de station. */
export function PageHero({ id, title, intro, children }: { id: string; title: string; intro?: string; eyebrow?: string; children?: ReactNode }) {
  return (
    <header className="page-hero">
      <div className="wrap">
        <h1 id={id} className="page-title">{title}</h1>
        {intro && <p className="page-intro">{intro}</p>}
        {children}
      </div>
    </header>
  );
}

export function Section({ id, title, intro, children, level = 2, more, tone = '', eyebrow }: { id: string; title: string; intro?: string; children: ReactNode; level?: 1 | 2; more?: { href: string; label: string }; tone?: string; eyebrow?: string }) {
  if (level === 1) {
    return (
      <>
        <PageHero id={`${id}-titre`} title={title} intro={intro} eyebrow={eyebrow} />
        <section id={id} className={`section section-body ${tone}`} aria-labelledby={`${id}-titre`}>
          <div className="wrap">{children}</div>
        </section>
      </>
    );
  }
  return (
    <section id={id} className={`section ${tone}`} aria-labelledby={`${id}-titre`}>
      <div className="wrap">
        <div className="section-head">
          <div className="max-w-2xl">
            <h2 id={`${id}-titre`} className="title">{title}</h2>
            {intro && <p className="mt-4 text-lg text-mist">{intro}</p>}
          </div>
          {more && <a href={more.href} className="btn btn-ghost btn-sm">{more.label}</a>}
        </div>
        {children}
      </div>
    </section>
  );
}

const DEFAULT_HERO = '/images/paris-panorama.svg';

/** Chaque métier a sa « ligne » : un numéro et une couleur, comme dans le métro. */
const lineClass = (index: number) => `line-${(index % 9) + 1}`;

export function Hero({ content }: { content: Content }) {
  const { home, links, site } = content;
  const jobs = content.jobs.items.filter((j) => j.visible);
  // Une image choisie dans l'administration devient le fond de l'accueil.
  const custom = !!home.image && home.image !== DEFAULT_HERO;
  return (
    <section className="hero" aria-labelledby="slogan">
      {custom && <Picture src={home.image} alt="" className="hero-photo" eager />}
      <div className="wrap hero-grid">
        <div className="hero-copy">
          <h1 id="slogan" className="hero-title">
            {/* Chaque phrase du slogan occupe son propre bloc. */}
            {home.slogan.split(/(?<=[.!?])\s+/).map((sentence, i) => <span key={i} className="block">{sentence} </span>)}
          </h1>
          <p className="hero-intro">{home.intro}</p>
          <p className="sr-only">{home.imageAlt}</p>
          <div className="hero-actions">
            <ExternalLink href={links.game} className="btn btn-primary btn-lg"><Icon name="game" /> Rejoindre Paris RP</ExternalLink>
            <ExternalLink href={links.discord} className="btn btn-ghost btn-lg"><Icon name="discord" /> Discord</ExternalLink>
          </div>
          {site.version && <p className="hero-version">Version {site.version.replace(/^v\s*/i, '')}, serveur français sur Roblox</p>}
        </div>

        {jobs.length > 0 && (
          <div className="selector" data-selector>
            <div className="selector-screen">
              {jobs.map((job, i) => (
                <div key={job.id} id={`vue-${job.id}`} className={`slide ${lineClass(i)}`} hidden={i > 0}>
                  <Picture src={job.image} alt={`Affiche : ${job.title}`} className="slide-img" eager={i === 0} />
                  <div className="slide-bar">
                    <p className="slide-name">{job.title}</p>
                    <a href={`/metiers/${job.id}`} className="slide-link">Voir la fiche</a>
                  </div>
                </div>
              ))}
            </div>
            <div className="selector-lines" role="group" aria-label="Choisir un métier à afficher">
              {jobs.map((job, i) => (
                <button key={job.id} type="button" className={`line-btn ${lineClass(i)}`} data-slide={`vue-${job.id}`} aria-pressed={i === 0} aria-label={job.title}>
                  <span className="pastille">{i + 1}</span>
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
    </section>
  );
}

/** Trois arrêts pour entrer dans la ville : une vraie suite d'étapes. */
export function HowToJoin({ content }: { content: Content }) {
  const { links } = content;
  return (
    <section className="section join" aria-labelledby="rejoindre-titre">
      <div className="wrap">
        <h2 id="rejoindre-titre" className="title">Trois arrêts et vous y êtes</h2>
        <ol className="stations">
          <li>
            <h3 className="subtitle">Rejoignez le Discord</h3>
            <p>Les annonces, les recrutements et l’aide de l’équipe s’y trouvent.</p>
            <ExternalLink href={links.discord} className="link">Ouvrir le Discord</ExternalLink>
          </li>
          <li>
            <h3 className="subtitle">Lancez le jeu</h3>
            <p>Connectez-vous à Roblox et ouvrez l’expérience Paris RP.</p>
            <ExternalLink href={links.game} className="link">Jouer sur Roblox</ExternalLink>
          </li>
          <li>
            <h3 className="subtitle">Choisissez votre rôle</h3>
            <p>Service public, commerce ou vie de citoyen : à vous de voir.</p>
            <a href="/metiers" className="link">Comparer les métiers</a>
          </li>
        </ol>
      </div>
    </section>
  );
}

import type { SiteStats } from '../server/social';

const fmt = (n: number) => new Intl.NumberFormat('fr-FR').format(n);

/** Chiffres des réseaux, du plus rassembleur au plus ciblé. Seules les sources disponibles sont listées. */
function socialFigures(stats: SiteStats) {
  const list: { id: string; value: number; label: string }[] = [];
  if (stats.discord) list.push({ id: 'discord-members', value: stats.discord.members, label: 'Membres Discord' });
  if (stats.discord && stats.discord.online > 0) list.push({ id: 'discord-online', value: stats.discord.online, label: 'En ligne sur Discord' });
  if (stats.roblox) list.push({ id: 'roblox-members', value: stats.roblox.members, label: 'Membres du groupe Roblox' });
  if (stats.tiktok) list.push({ id: 'tiktok-followers', value: stats.tiktok.followers, label: 'Abonnés TikTok' });
  if (stats.youtube) list.push({ id: 'youtube-subscribers', value: stats.youtube.subscribers, label: 'Abonnés YouTube' });
  return list;
}

/** Bande de l'accueil : chiffres réels, actualisés en direct. Masquée si aucune source ne répond. */
export function Stats({ stats }: { stats: SiteStats; links: Content['links'] }) {
  const figures = socialFigures(stats);
  if (!figures.length) return null;
  return (
    <section className="stats-band" aria-label="Statistiques de la communauté">
      <ul className="wrap stats-list">
        {figures.map((f) => <li key={f.id}><strong data-stat={f.id}>{fmt(f.value)}</strong><span>{f.label}</span></li>)}
        <li className="stats-cta"><a href="/statistiques" className="btn btn-ghost btn-sm">Toutes les statistiques</a></li>
      </ul>
    </section>
  );
}

/** Page Statistiques : chiffres réels des réseaux (en direct) et du contenu publié du site. */
export function StatsPage({ content, stats }: { content: Content; stats: SiteStats }) {
  const jobs = content.jobs.items.filter((j) => j.visible);
  const live = socialFigures(stats);
  const site: { label: string; value: string }[] = [
    { label: 'Métiers et services', value: fmt(jobs.length) },
    { label: 'Recrutements ouverts', value: fmt(jobs.filter((j) => j.recruiting === 'ouvert').length) },
    { label: 'Membres de l’équipe', value: fmt(content.team.members.filter((m) => m.name).length) },
    { label: 'Actualités publiées', value: fmt(content.news.items.filter((n) => n.published).length) },
  ];
  const missing = [
    !stats.discord && 'Discord', !stats.roblox && 'Roblox', !stats.tiktok && 'TikTok', !stats.youtube && 'YouTube',
  ].filter(Boolean);
  return (
    <>
      <PageHero id="stats-titre" title="Statistiques" eyebrow="La communauté en direct" intro="Des chiffres réels, actualisés automatiquement : aucun nombre n’est inventé." />
      <section className="section section-body" aria-labelledby="stats-titre">
        <div className="wrap">
          <ul className="stats-grid">
            {live.map((f) => <li key={f.id} className="reveal"><strong data-stat={f.id}>{fmt(f.value)}</strong><span>{f.label}</span></li>)}
            {site.map((f) => <li key={f.label} className="reveal"><strong>{f.value}</strong><span>{f.label}</span></li>)}
          </ul>
          {missing.length > 0 && <p className="empty mt-6">Compteur momentanément indisponible : {missing.join(', ')}.</p>}
          <div className="callout mt-12">
            <p>Les compteurs des réseaux sont lus sur les comptes officiels et actualisés toutes les minutes.</p>
            <div className="flex flex-wrap gap-3">
              <PlatformButton platform="discord" links={content.links} variant="primary" />
              <PlatformButton platform="tiktok" links={content.links} />
              {stats.youtube && <ExternalLink href={stats.youtube.url} className="btn btn-ghost">YouTube</ExternalLink>}
            </div>
          </div>
        </div>
      </section>
    </>
  );
}

export function About({ content }: { content: Content }) {
  const { about } = content;
  const title = about.title === 'Bienvenue à Paris' ? 'Bienvenue dans la capitale' : about.title;
  const [lead, ...rest] = about.paragraphs;
  return (
    <section id="univers" className="section universe" aria-labelledby="univers-titre">
      <div className="wrap">
        <div className="universe-head">
          <h2 id="univers-titre" className="title title-xl">{title}</h2>
          <div className="universe-text">
            {lead && <p className="text-xl font-semibold">{lead}</p>}
            {rest.map((p, i) => <p key={i} className="mt-4 text-mist">{p}</p>)}
          </div>
        </div>
        <ul className="chapters">
          {about.cards.map((card) => (
            <li key={card.id} className="chapter">
              <Picture src={card.image} alt="" className="chapter-img" />
              <div className="chapter-text">
                <h3 className="subtitle">{card.title}</h3>
                <p>{card.text}</p>
              </div>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

export const recruitingLabel = (job: Job) => RECRUITING_STATUSES[job.recruiting];

/** Une carte par métier : l'affiche entière, jamais recadrée, puis la fiche. */
function JobCard({ job, index, page }: { job: Job; index: number; page: boolean }) {
  return (
    <li
      id={page ? job.id : undefined}
      data-category={JOB_STATUSES[job.status]}
      data-search={`${job.title} ${job.description}`.toLowerCase()}
      className={`job ${lineClass(index)}`}
    >
      <Picture src={job.image} alt="" className="job-img" />
      <div className="job-body">
        <div className="job-head">
          <span className="pastille" aria-hidden="true">{index + 1}</span>
          <h3 className="job-title">{job.title}</h3>
        </div>
        <p className="job-desc">{job.description}</p>
        <p className="job-badges">
          <span className={`status status-${job.status}`}>{JOB_STATUSES[job.status]}</span>
          <span className={`recruit recruit-${job.recruiting}`}>{recruitingLabel(job)}</span>
        </p>
        <a href={`/metiers/${job.id}`} className="btn btn-ghost btn-sm stretched" aria-label={`Découvrir le métier : ${job.title}`}>Découvrir le métier</a>
      </div>
    </li>
  );
}

export function Jobs({ content, page = false }: { content: Content; page?: boolean }) {
  const { jobs } = content;
  const items = jobs.items.filter((j) => j.visible);
  return (
    <Section id="metiers" title={jobs.title} intro={jobs.intro} level={page ? 1 : 2} tone="jobs-section" more={page ? undefined : { href: '/metiers', label: 'Voir la page des métiers' }}>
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
      <ul className="jobs">
        {items.map((job, i) => <JobCard key={job.id} job={job} index={i} page={page} />)}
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
  const items = page ? withImage : withImage.slice(0, 6);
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
        <ul className="mosaic">
          {items.map((item) => (
            <li key={item.id} data-category={item.category}>
              <a href={item.image} className="shot" data-lightbox data-caption={item.caption} data-description={item.description || undefined}>
                <Picture src={item.image} alt={item.caption} />
                <span className="shot-caption"><small>{item.category}</small>{item.caption}</span>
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

/** Dernière séquence de chaque page : l'invitation à entrer dans la ville. */
export function FinalCta({ content }: { content: Content }) {
  const { community, links } = content;
  return (
    <section id="communaute" className="final" aria-labelledby="final-titre">
      <div className="wrap final-body">
        <div className="street-sign">
          <p>{community.title}</p>
          <h2 id="final-titre" className="final-title">Paris vous attend.</h2>
        </div>
        <div className="final-actions">
          <ExternalLink href={links.game} className="btn btn-primary btn-lg"><Icon name="game" /> Jouer maintenant</ExternalLink>
          <ExternalLink href={links.discord} className="btn btn-ghost btn-lg"><Icon name="discord" /> Rejoindre la communauté</ExternalLink>
        </div>
        <ul className="final-channels">
          {COMMUNITY.map(({ platform, name, key }) => (
            <li key={key} className="reveal">
              <ExternalLink href={platform === 'group' ? links.group : links[platform]} className="final-channel">
                <span className="platform-icon"><Icon name={platform} /></span>
                <span><strong>{name}</strong><span className="block text-sm text-mist">{community[key]}</span></span>
              </ExternalLink>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

export const Community = FinalCta;

/** Publiées uniquement : celles mises en avant d'abord, puis les plus récentes. */
export const publishedNews = (content: Content): News[] =>
  content.news.items.filter((n) => n.published).sort((a, b) => Number(b.featured) - Number(a.featured) || b.date.localeCompare(a.date));

export function NewsList({ content, page = false }: { content: Content; page?: boolean }) {
  const all = publishedNews(content);
  const items = page ? all : all.slice(0, 4);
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
          <ul className="news-grid">
            {items.map((n) => (
              <li key={n.id} data-category={n.category} className="news reveal">
                <div className="news-media"><Picture src={n.image} alt="" /></div>
                <div className="news-body">
                  <p className="news-meta">
                    {n.featured && <span className="tag">À la une</span>}
                    <span className="tag tag-plain">{n.category}</span>
                    <time dateTime={n.date}>{formatDate(n.date)}</time>
                  </p>
                  <h3 className="news-title"><a href={`/actualites/${n.id}`} className="stretched">{n.title}</a></h3>
                  <p className="news-summary">{n.summary}</p>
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

/** Regroupement par échelon : la direction réunit co-fondateurs et responsables de service. */
const slug = (text: string) => text.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-');

const TEAM_GROUPS: { title: string; roles: string[] }[] = [
  { title: 'Fondateurs', roles: ['Fondateur'] },
  { title: 'Direction', roles: ['Co-fondateur', 'Responsable de service'] },
  { title: 'Responsables', roles: ['Responsable illégal', 'Responsable staff', 'Responsable sécurité', 'Responsable gestion'] },
  { title: 'Administrateurs', roles: ['Administrateur'] },
  { title: 'Modérateurs', roles: ['Modérateur'] },
  { title: 'Développeurs', roles: ['Développeur'] },
];

/** Descriptions génériques affichées quand un membre n'a pas de bio saisie dans l'administration. */
const ROLE_BIOS: Record<string, string> = {
  'Fondateur': 'À l’origine de Paris RP, il porte la vision du serveur et veille à son avenir.',
  'Co-fondateur': 'Il épaule la direction et participe aux grandes décisions du serveur.',
  'Développeur': 'Il construit et améliore la ville, les scripts et les véhicules du jeu.',
  'Administrateur': 'Il garantit le bon fonctionnement du serveur et le respect du règlement.',
  'Modérateur': 'Il veille à une ambiance saine et accompagne les joueurs en jeu et sur Discord.',
  'Responsable de service': 'Il encadre un service public et forme ses équipes au RolePlay.',
  'Responsable illégal': 'Il supervise les activités illégales fictives et leur équilibre en jeu.',
  'Responsable staff': 'Il recrute, forme et coordonne l’équipe du staff.',
  'Responsable sécurité': 'Il assure la sécurité du serveur et lutte contre les abus.',
  'Responsable gestion': 'Il organise le fonctionnement interne et le suivi de la communauté.',
};

const MemberAvatar = ({ src, large = false }: { src: string; large?: boolean }) => {
  const size = large ? 140 : 96;
  return src ? (
    <img src={src} alt="" width={size} height={size} loading="lazy" className="avatar" />
  ) : (
    <svg viewBox="0 0 96 96" className="avatar" width={size} height={size} aria-hidden="true"><circle cx="48" cy="37" r="17" fill="currentColor" /><path d="M16 96c0-22 14-34 32-34s32 12 32 34Z" fill="currentColor" /></svg>
  );
};

const ROLE_MISSIONS: Record<string, string[]> = {
  'Fondateur': ['Définit la vision et l’avenir de Paris RP', 'Valide les grandes décisions', 'Représente le serveur'],
  'Co-fondateur': ['Seconde la direction au quotidien', 'Participe aux décisions stratégiques', 'Coordonne les responsables'],
  'Développeur': ['Crée et corrige les scripts du jeu', 'Ajoute véhicules, lieux et fonctionnalités', 'Maintient le site et les outils'],
  'Administrateur': ['Gère les sanctions importantes', 'Suit le bon fonctionnement du serveur', 'Épaule les modérateurs'],
  'Modérateur': ['Fait respecter le règlement', 'Répond aux joueurs en jeu et sur Discord', 'Signale les cas graves aux administrateurs'],
  'Responsable de service': ['Encadre les membres de son service', 'Organise formations et sessions', 'Fait le lien avec la direction'],
  'Responsable illégal': ['Supervise les activités illégales fictives', 'Veille à l’équilibre et au fair-play', 'Valide les scénarios'],
  'Responsable staff': ['Recrute et forme les nouveaux staffs', 'Suit l’activité de l’équipe', 'Organise les réunions'],
  'Responsable sécurité': ['Lutte contre la triche et les abus', 'Surveille les signalements', 'Protège la communauté'],
  'Responsable gestion': ['Organise le fonctionnement interne', 'Suit les candidatures et les dossiers', 'Améliore les process'],
};

export function Team({ content, page = false }: { content: Content; page?: boolean }) {
  const { team } = content;
  const groups = TEAM_GROUPS.map((g) => ({ title: g.title, members: team.members.filter((m) => g.roles.includes(m.role)) })).filter((g) => g.members.length);
  return (
    <Section id="equipe" title={team.title} intro={team.intro} level={page ? 1 : 2}>
      {groups.length > 0 && page && (
        <div className="team-tools">
          <p className="team-count"><strong>{groups.reduce((n, g) => n + g.members.length, 0)}</strong> membres</p>
          <nav className="team-jump" aria-label="Aller à un groupe">
            {groups.map(({ title, members }) => <a key={title} href={`#groupe-${slug(title)}`}>{title} <span>{members.length}</span></a>)}
          </nav>
          <label htmlFor="team-search" className="sr-only">Rechercher un membre</label>
          <input id="team-search" type="search" placeholder="Rechercher un pseudo ou un rôle" autoComplete="off" data-team-search />
        </div>
      )}
      {groups.length ? (
        <div className="team-groups">
          {groups.map(({ title, members }) => (
            <div key={title} className="team-group" id={`groupe-${slug(title)}`} data-group={slug(title)}>
              <h3 className="role-heading">{title} <span className="role-count">{members.length}</span></h3>
              <ul className="team-list">
                {members.map((m) => (
                  <li key={m.id} className="member reveal">
                    <button type="button" className="member-open" data-member={m.id} aria-haspopup="dialog" aria-label={`Voir le profil de ${m.name || 'ce membre'}, ${m.role}`}>
                      <MemberAvatar src={m.avatar} />
                      <span className={`member-name ${m.name ? '' : 'is-empty'}`}>{m.name || 'Pseudo à venir'}</span>
                      <span className="role">{m.role}</span>
                      {(m.bio || ROLE_BIOS[m.role]) && <span className="member-bio">{m.bio || ROLE_BIOS[m.role]}</span>}
                      <span className="member-more" aria-hidden="true">Voir le profil</span>
                    </button>
                    <dialog id={`member-${m.id}`} className="member-dialog" aria-label={`Profil de ${m.name || m.role}`}>
                      <form method="dialog"><button className="dialog-close" aria-label="Fermer">×</button></form>
                      <MemberAvatar src={m.avatar} large />
                      <h4 className="member-name">{m.name || 'Pseudo à venir'}</h4>
                      <p className="role">{m.role}</p>
                      <p className="dialog-bio">{m.bio || ROLE_BIOS[m.role]}</p>
                      {ROLE_MISSIONS[m.role] && (
                        <>
                          <h5 className="dialog-sub">Son rôle au quotidien</h5>
                          <ul className="dialog-list">{ROLE_MISSIONS[m.role].map((t) => <li key={t}>{t}</li>)}</ul>
                        </>
                      )}
                      <a className="btn btn-primary dialog-cta" href={content.links.discord} target="_blank" rel="noopener noreferrer">Contacter l’équipe sur Discord</a>
                    </dialog>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      ) : (
        <p className="empty">La présentation de l’équipe arrive bientôt.</p>
      )}
      {groups.length > 0 && page && <p className="empty" data-team-empty hidden>Aucun membre ne correspond à cette recherche.</p>}
      {page && content.recruitment.open && (
        <div className="team-join">
          <h3>Envie de rejoindre l’équipe ?</h3>
          <p>Le recrutement est ouvert. Déposez votre candidature, l’équipe vous répondra sur Discord.</p>
          <a className="btn btn-primary" href="/candidature#postuler">Postuler maintenant</a>
        </div>
      )}
    </Section>
  );
}

export function Faq({ content, page = false }: { content: Content; page?: boolean }) {
  const { faq, links } = content;
  const categories = [...new Set(faq.items.map((i) => i.category).filter(Boolean))];
  const body = (
    <>
      {page && (
        <div className="toolbar">
          <label htmlFor="faq-search" className="sr-only">Rechercher dans la FAQ</label>
          <input id="faq-search" type="search" className="search" placeholder="Rechercher une question…" autoComplete="off" data-search-input />
          {categories.length > 1 && (
            <div className="filters" role="group" aria-label="Filtrer par catégorie">
              {['Tout', ...categories].map((c, i) => (
                <button key={c} type="button" className="chip" data-filter={i ? c : ''} aria-pressed={i === 0}>{c}</button>
              ))}
            </div>
          )}
        </div>
      )}
      <div className="faq-list">
        {faq.items.map((item) => (
          <details key={item.id} className="faq" data-category={item.category} data-search={`${item.question} ${item.answer}`.toLowerCase()}>
            <summary>{item.question}</summary>
            <p>{item.answer}</p>
          </details>
        ))}
      </div>
      {page && <p className="empty mt-5" data-empty hidden>Aucune question ne correspond à votre recherche.</p>}
      <div className="callout mt-12">
        <p>Vous ne trouvez pas votre réponse ? L’équipe vous répond sur le Discord.</p>
        <PlatformButton platform="discord" links={links} variant="primary" />
      </div>
    </>
  );
  if (page) {
    return (
      <>
        <PageHero id="faq-titre" title={faq.title} eyebrow="Questions fréquentes" intro="Tout ce qu’il faut savoir pour entrer dans Paris RP." />
        <section id="faq" className="section section-body" aria-labelledby="faq-titre"><div className="wrap max-w-4xl!">{body}</div></section>
      </>
    );
  }
  return (
    <section id="faq" className="section" aria-labelledby="faq-titre"><div className="wrap max-w-4xl!"><h2 id="faq-titre" className="title">{faq.title}</h2><div className="mt-10">{body}</div></div></section>
  );
}

