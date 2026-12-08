import type { ReactNode } from 'react';
import type { Content } from '../shared/schema';

export type Platform = 'game' | 'discord' | 'group' | 'tiktok';

export const PLATFORM_LABELS: Record<Platform, string> = {
  game: 'Jouer à Paris RP',
  discord: 'Rejoindre le Discord',
  group: 'Rejoindre la communauté',
  tiktok: 'Suivre sur TikTok',
};

const ICONS: Record<Platform, ReactNode> = {
  game: <path d="M8 5.5v13l11-6.500z" />,
  discord: <path d="M5 5.500C7 4.600 9 4.300 9 4.300l.600 1.200a13 13 0 0 1 4.800 0L15 4.300s2 .3 4 1.200c2.200 3.300 3 7 2.700 11-1.700 1.300-3.500 2-3.500 2l-1.100-1.700 1.400-.8-.5-.4c-3.800 1.700-8.200 1.700-12 0l-.5.4 1.400.8L5.800 18.500s-1.800-.7-3.500-2C2 12.500 2.800 8.800 5 5.500Zm3.800 5.700a1.700 1.900 0 1 0 0 3.800 1.700 1.900 0 0 0 0-3.800Zm6.400 0a1.700 1.900 0 1 0 0 3.800 1.700 1.900 0 0 0 0-3.800Z" fillRule="evenodd" />,
  group: <path d="M9 11a3.500 3.500 0 1 0 0-7 3.500 3.500 0 0 0 0 7Zm8 .5a3 3 0 1 0 0-6 3 3 0 0 0 0 6ZM2.500 19c0-3.600 3-6 6.500-6s6.500 2.400 6.500 6v1h-13Zm14.200 1v-1c0-2-.7-3.600-1.900-4.900.7-.4 1.400-.6 2.200-.6 2.600 0 4.500 1.900 4.500 4.800V20Z" />,
  tiktok: <path d="M13.500 3h3.200c.3 2.400 1.900 4.100 4.300 4.400v3.300c-1.600 0-3-.5-4.300-1.4v6.200a5.800 5.800 0 1 1-5.800-5.800c.3 0 .6 0 .9.100v3.400a2.500 2.500 0 1 0 1.700 2.300Z" />,
};

export function Icon({ name }: { name: Platform }) {
  return (
    <svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor" aria-hidden="true" focusable="false">
      {ICONS[name]}
    </svg>
  );
}

export function ExternalLink({ href, className, children, label }: { href: string; className?: string; children: ReactNode; label?: string }) {
  return (
    <a href={href} className={className} target="_blank" rel="noopener noreferrer" aria-label={label}>
      {children}
      {!label && <span className="sr-only"> (nouvel onglet)</span>}
    </a>
  );
}

export function PlatformButton({ platform, links, variant = 'ghost', className = '' }: { platform: Platform; links: Content['links']; variant?: 'primary' | 'ghost' | 'light'; className?: string }) {
  return (
    <ExternalLink href={links[platform]} className={`btn btn-${variant} ${className}`}>
      <Icon name={platform} />
      {PLATFORM_LABELS[platform]}
    </ExternalLink>
  );
}

/** Logo : une plaque de rue parisienne aux couleurs de Paris RP. */
export function Logo({ large = false }: { large?: boolean }) {
  return (
    <span className={`plate ${large ? 'plate-lg' : ''}`}>
      <span className="plate-inner">
        Paris <span className="plate-tag">RP</span>
      </span>
    </span>
  );
}

export function formatDate(iso: string) {
  return new Intl.DateTimeFormat('fr-FR', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }).format(new Date(`${iso}T12:00:00Z`));
}

/** Image de contenu avec chargement différé et visuel de secours. */
export function Picture({ src, alt, className, eager = false }: { src: string; alt: string; className?: string; eager?: boolean }) {
  const url = src || '/images/batiments.svg';
  // Affiches des métiers : versions WebP de 480, 800 et 1200 px (voir scripts/images.mjs).
  const poster = url.match(/^\/images\/metiers\/([a-z]+)\.jpg$/);
  const srcSet = poster ? [480, 800, 1200].map((w) => `/images/metiers/${poster[1]}-${w}.webp ${w}w`).join(', ') : undefined;
  return <img src={url} srcSet={srcSet} sizes={srcSet ? '(min-width: 64rem) 40vw, 100vw' : undefined} alt={alt} className={className} width={poster ? 1600 : 1200} height={poster ? 900 : 800} loading={eager ? 'eager' : 'lazy'} decoding="async" />;
}
