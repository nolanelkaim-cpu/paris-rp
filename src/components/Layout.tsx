import type { ReactNode } from 'react';
import type { Content } from '../shared/schema';
import { ExternalLink, Icon, Logo, PlatformButton } from './ui';

export const NAV = [
  { href: '/', label: 'Accueil' },
  { href: '/#univers', label: 'Univers' },
  { href: '/metiers', label: 'Métiers' },
  { href: '/galerie', label: 'Galerie' },
  { href: '/actualites', label: 'Actualités' },
  { href: '/equipe', label: 'Équipe' },
  { href: '/candidature', label: 'Candidatures' },
  { href: '/statistiques', label: 'Statistiques' },
  { href: '/faq', label: 'FAQ' },
];

/** Pages accessibles depuis le pied de page (en plus de la navigation principale). */
export const FOOTER_PAGES = [
  { href: '/reglement', label: 'Règlement' },
  { href: '/contact', label: 'Contact' },
  { href: '/confidentialite', label: 'Confidentialité et mentions légales' },
];

const isCurrent = (path: string, href: string) => {
  if (href.includes('#')) return false;
  return href === '/' ? path === '/' : path === href || path.startsWith(`${href}/`);
};

export function Layout({ content, path, children }: { content: Content; path: string; children: ReactNode }) {
  const { links } = content;
  const home = path === '/';
  return (
    <>
      <a href="#contenu" className="skip">Aller au contenu</a>
      <header className={`site-header ${home ? 'site-header-home' : 'is-solid'}`}>
        <div className="wrap site-bar">
          <a href="/" aria-label="Paris RP, retour à l’accueil" className="site-logo"><Logo /></a>
          <nav id="menu" className="site-nav" aria-label="Navigation principale">
            {NAV.map((item) => (
              <a key={item.href} href={item.href} aria-current={isCurrent(path, item.href) ? 'page' : undefined}>{item.label}</a>
            ))}
            <div className="site-nav-actions">
              <ExternalLink href={links.discord} className="btn btn-ghost btn-sm"><Icon name="discord" /> Discord</ExternalLink>
            </div>
          </nav>
          <div className="site-actions">
            <ExternalLink href={links.discord} className="btn btn-ghost btn-sm site-discord" label="Discord officiel de Paris RP (nouvel onglet)">
              <Icon name="discord" /> Discord
            </ExternalLink>
            <ExternalLink href={links.game} className="btn btn-primary btn-sm" label="Jouer à Paris RP sur Roblox (nouvel onglet)">
              <Icon name="game" /> Jouer
            </ExternalLink>
            <button type="button" className="menu-toggle" aria-controls="menu" aria-expanded="false">
              <span className="sr-only">Menu</span>
              <span aria-hidden="true" className="menu-bars" />
            </button>
          </div>
        </div>
      </header>

      <main id="contenu" tabIndex={-1}>{children}</main>

      <footer className="site-footer">
        <div className="wrap footer-grid">
          <div>
            <Logo />
            <p className="mt-5 max-w-sm text-mist">{content.home.slogan}</p>
            <p className="mt-3 max-w-sm text-sm text-mist">Serveur RolePlay français sur Roblox{content.site.version ? `, version ${content.site.version.replace(/^v\s*/i, '')}` : ''}.</p>
            <div className="mt-6 flex flex-wrap gap-3">
              <PlatformButton platform="game" links={links} variant="primary" className="btn-sm" />
              <PlatformButton platform="discord" links={links} className="btn-sm" />
            </div>
          </div>
          <nav aria-label="Explorer">
            <h2 className="footer-title">Explorer</h2>
            <ul>
              {NAV.map((item) => (
                <li key={item.href}><a className="footer-link" href={item.href}>{item.label}</a></li>
              ))}
            </ul>
          </nav>
          <nav aria-label="Informations">
            <h2 className="footer-title">Informations</h2>
            <ul>
              {FOOTER_PAGES.map((item) => (
                <li key={item.href}><a className="footer-link" href={item.href}>{item.label}</a></li>
              ))}
            </ul>
          </nav>
          <div>
            <h2 className="footer-title">Communauté</h2>
            <ul>
              <li><ExternalLink className="footer-link" href={links.game}>Jeu Roblox</ExternalLink></li>
              <li><ExternalLink className="footer-link" href={links.group}>Groupe Roblox</ExternalLink></li>
              <li><ExternalLink className="footer-link" href={links.discord}>Discord officiel</ExternalLink></li>
              <li><ExternalLink className="footer-link" href={links.tiktok}>TikTok officiel</ExternalLink></li>
            </ul>
          </div>
        </div>
        <div className="wrap footer-legal">
          <p>© {new Date().getFullYear()} PARIS RP. Tous droits réservés.</p>
          <p>PARIS RP est un projet communautaire indépendant, non affilié à Roblox Corporation ni sponsorisé par elle. Roblox est une marque de Roblox Corporation. Les services publics évoqués relèvent d’un jeu de rôle fictif et n’ont aucun lien avec les administrations réelles.</p>
        </div>
      </footer>

      <div className="mobile-play">
        <PlatformButton platform="game" links={links} variant="primary" className="w-full" />
      </div>
    </>
  );
}
