/** Table des pages publiques : ajoutez ici une future page (espace joueur, statistiques…). */
import type { ReactNode } from 'react';
import type { Content } from '../shared/schema';
import { About, FinalCta, Stats, StatsPage, Faq, Gallery, Hero, HowToJoin, Jobs, NewsList, PageHero, Team, publishedNews } from '../components/sections';
import type { SiteStats } from '../server/social';
import { Contact } from './Contact';
import { JobDetail } from './JobDetail';
import { Rules } from './Rules';
import { Article } from './Article';
import { Apply, type ApplyState } from './Apply';
import { Track, type TrackState } from './Track';
import { Privacy } from './Privacy';

export type Page = { title: string; description: string; image?: string; status?: number; body: ReactNode };

export function resolvePage(path: string, content: Content, applyState: ApplyState = {}, stats: SiteStats = {}, track: TrackState = {}): Page {
  const { home } = content;
  switch (path) {
    case '/':
      return {
        title: 'PARIS RP | Serveur RolePlay français sur Roblox',
        description: home.intro,
        body: (
          <>
            <Hero content={content} />
            <Stats stats={stats} links={content.links} />
            <Jobs content={content} />
            <HowToJoin content={content} />
            <About content={content} />
            <Gallery content={content} />
            <NewsList content={content} />
            <FinalCta content={content} />
          </>
        ),
      };
    case '/statistiques':
      return { title: 'Statistiques | PARIS RP', description: 'La communauté Paris RP en chiffres : membres Discord, métiers, équipe et actualités.', body: <><StatsPage content={content} stats={stats} /><FinalCta content={content} /></> };
    case '/metiers':
      return { title: 'Services et métiers | PARIS RP', description: content.jobs.intro, body: <><Jobs content={content} page /><FinalCta content={content} /></> };
    case '/galerie':
      return { title: 'Galerie | PARIS RP', description: content.gallery.intro, body: <><Gallery content={content} page /><FinalCta content={content} /></> };
    case '/actualites':
      return { title: 'Actualités | PARIS RP', description: 'Mises à jour, recrutements, événements et sessions RolePlay de Paris RP.', body: <><NewsList content={content} page /><FinalCta content={content} /></> };
    case '/equipe':
      return { title: 'L’équipe | PARIS RP', description: content.team.intro, body: <><Team content={content} page /><FinalCta content={content} /></> };
    case '/reglement':
      return { title: 'Règlement | PARIS RP', description: content.rules.intro || 'Le règlement de Paris RP.', body: <><Rules content={content} /><FinalCta content={content} /></> };
    case '/contact':
      return { title: 'Contact | PARIS RP', description: content.contact.intro || 'Contacter l’équipe de Paris RP.', body: <><Contact content={content} /><FinalCta content={content} /></> };
    case '/faq':
      return { title: 'FAQ | PARIS RP', description: 'Les réponses aux questions fréquentes sur Paris RP.', body: <><Faq content={content} page /><FinalCta content={content} /></> };
    case '/suivi':
      return { title: 'Suivre ma candidature | PARIS RP', description: 'Consultez l’avancement de votre candidature pour rejoindre Paris RP.', body: <Track state={track} /> };
    case '/candidature':
      return { title: 'Candidatures | PARIS RP', description: 'Postes ouverts, conditions et formulaire pour rejoindre l’équipe de Paris RP.', body: <Apply content={content} state={applyState} /> };
    case '/confidentialite':
      return { title: 'Confidentialité et mentions | PARIS RP', description: 'Données personnelles et mentions légales de Paris RP.', body: <Privacy content={content} /> };
  }
  const job = path.startsWith('/metiers/') ? content.jobs.items.find((j) => j.visible && `/metiers/${j.id}` === path) : undefined;
  if (job) return { title: `${job.title} | PARIS RP`, description: job.description, image: job.image, body: <JobDetail content={content} job={job} /> };
  const article = path.startsWith('/actualites/') ? publishedNews(content).find((n) => `/actualites/${n.id}` === path) : undefined;
  if (article) return { title: `${article.title} | PARIS RP`, description: article.summary, image: article.image, body: <Article content={content} article={article} /> };
  return {
    status: 404,
    title: 'Page introuvable | PARIS RP',
    description: 'Cette page n’existe pas.',
    body: (
      <>
        <PageHero id="erreur-titre" title="Cette rue n’existe pas" intro="La page demandée est introuvable ou a été déplacée." eyebrow="Erreur 404" />
        <section className="section section-body"><div className="wrap"><a href="/" className="btn btn-primary">Retourner à l’accueil</a></div></section>
      </>
    ),
  };
}
