import { renderToStaticMarkup } from 'react-dom/server.edge';
import { Layout } from '../components/Layout';
import type { Page } from '../pages';
import type { Content } from '../shared/schema';

declare const __BUILD_ID__: string;

const absolute = (origin: string, url: string) => (url.startsWith('/') ? origin + url : url);
const jsonLd = (data: unknown) => JSON.stringify(data).replace(/</g, '\\u003c');

export function renderPage(page: Page, content: Content, path: string, origin: string) {
  const url = origin + path;
  // Les réseaux sociaux n'affichent pas les SVG : on utilise alors le visuel de partage PNG.
  const image = absolute(origin, page.image && !page.image.endsWith('.svg') ? page.image : '/images/partage.png');
  const data: unknown[] = [{ '@context': 'https://schema.org', '@type': 'WebSite', name: 'PARIS RP', url: `${origin}/`, inLanguage: 'fr-FR' }];
  if (path === '/faq') {
    data.push({ '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: content.faq.items.map((f) => ({ '@type': 'Question', name: f.question, acceptedAnswer: { '@type': 'Answer', text: f.answer } })) });
  }

  return `<!doctype html>${renderToStaticMarkup(
    <html lang="fr">
      <head>
        <meta charSet="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover" />
        <title>{page.title}</title>
        <meta name="description" content={page.description} />
        <meta name="theme-color" content="#0A0908" />
        {page.status === 404 ? <meta name="robots" content="noindex" /> : <link rel="canonical" href={url} />}
        <meta property="og:type" content="website" />
        <meta property="og:locale" content="fr_FR" />
        <meta property="og:site_name" content="PARIS RP" />
        <meta property="og:title" content={page.title} />
        <meta property="og:description" content={page.description} />
        <meta property="og:url" content={url} />
        <meta property="og:image" content={image} />
        <meta name="twitter:card" content="summary_large_image" />
        <link rel="icon" href="/favicon.svg" type="image/svg+xml" />
        <link rel="apple-touch-icon" href="/apple-touch-icon.png" />
        <link rel="preload" href="/fonts/italiana.woff" as="font" type="font/woff" crossOrigin="anonymous" />
        <link rel="preload" href="/fonts/montserrat.woff" as="font" type="font/woff" crossOrigin="anonymous" />
        <link rel="stylesheet" href={`/assets/site.css?v=${__BUILD_ID__}`} />
        <script type="module" src={`/assets/site.js?v=${__BUILD_ID__}`} />
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(data) }} />
      </head>
      <body>
        <Layout content={content} path={path}>{page.body}</Layout>
      </body>
    </html>,
  )}`;
}

export const adminShell = () => `<!doctype html><html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="robots" content="noindex, nofollow"><title>Administration | PARIS RP</title><link rel="icon" href="/favicon.svg" type="image/svg+xml"><link rel="stylesheet" href="/assets/site.css?v=${__BUILD_ID__}"><script type="module" src="/assets/admin.js?v=${__BUILD_ID__}"></script></head><body><div id="admin"><noscript><p class="wrap section">L’administration nécessite JavaScript.</p></noscript></div></body></html>`;
