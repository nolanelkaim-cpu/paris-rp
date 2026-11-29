import type { ReactNode } from 'react';
import type { Content } from '../shared/schema';
import { ExternalLink, Icon, Logo, PlatformButton } from './ui';

export const NAV = [
  { href: '/', label: 'Accueil' },
  { href: '/metiers', label: 'Métiers' },
  { href: '/actualites', label: 'Actualités' },
  { href: '/galerie', label: 'Galerie' },
  { href: '/equipe', label: 'Équipe' },
  { href: '/candidature', label: 'Recrutement' },
  { href: '/reglement', label: 'Règlement' },
  { href: '/contact', label: 'Contact' },
];

/** Pages accessibles depuis le pied de page uniquement. */
export const FOOTER_PAGES = [
  { href: '/faq', label: 'FAQ' },
  { href: '/confidentialite', label: 'Confidentialité et mentions légales' },
];

const isCurrent = (path: string, href: string) => (href === '/' ? path === '/' : path === href || path.startsWith(`${href}/`));

export function Layout({ content, path, children }: { content: Content; path: string; children: ReactNode }) {
  const { links } = content;
  return (
    <>
      <a href="#contenu" className="skip">Aller au contenu</a>
      <header className="site-header">
        <div className="wrap flex h-18 items-center justify-between gap-4">
          <a href="/" aria-label="Paris RP, retour à l’accueil"><Logo /></a>
          <nav id="menu" className="site-nav" aria-label="Navigation principale">
            {NAV.map((item) => (
              <a key={item.href} href={item.href} aria-current={isCurrent(path, item.href) ? 'page' : undefined}>{item.label}</a>
            ))}
          </nav>
          <div className="flex items-center gap-2">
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

      <footer className="border-t border-line bg-night pt-14 pb-8">
        <div className="wrap grid gap-10 md:grid-cols-[1.4fr_1fr_1fr]">
          <div>
            <Logo />
            <p className="mt-4 max-w-sm text-mist">{content.home.slogan}</p>
            <p className="mt-4 text-sm text-mist">Serveur RolePlay français sur Roblox{content.site.version ? `, version ${content.site.version}` : ''}.</p>
          </div>
          <nav aria-label="Navigation du pied de page">
            <h2 className="footer-title">Navigation</h2>
            <ul className="grid grid-cols-2 gap-x-4">
              {NAV.map((item) => (
                <li key={item.href}><a className="footer-link" href={item.href}>{item.label}</a></li>
              ))}
              {FOOTER_PAGES.map((item) => (
                <li key={item.href}><a className="footer-link" href={item.href}>{item.label}</a></li>
              ))}
            </ul>
          </nav>
          <div>
            <h2 className="footer-title">Liens officiels</h2>
            <ul>
              <li><ExternalLink className="footer-link" href={links.game}>Jeu Roblox</ExternalLink></li>
              <li><ExternalLink className="footer-link" href={links.group}>Communauté Roblox</ExternalLink></li>
              <li><ExternalLink className="footer-link" href={links.discord}>Discord officiel</ExternalLink></li>
              <li><ExternalLink className="footer-link" href={links.tiktok}>TikTok officiel</ExternalLink></li>
            </ul>
          </div>
        </div>
        <div className="wrap mt-10 border-t border-line pt-6 text-sm text-mist">
          <p>© {new Date().getFullYear()} PARIS RP. Tous droits réservés.</p>
          <p className="mt-1">PARIS RP est un projet communautaire indépendant, non affilié officiellement à Roblox Corporation ni à aucun service public ou organisme représenté dans le jeu.</p>
        </div>
      </footer>

      <div className="mobile-play">
        <PlatformButton platform="game" links={links} variant="primary" className="w-full" />
      </div>
    </>
  );
}
