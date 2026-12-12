import { renderToStaticMarkup } from 'react-dom/server.edge';
import { Layout } from '../components/Layout';
import type { Page } from '../pages';
import type { Content } from '../shared/schema';

declare const __BUILD_ID__: string;

const absolute = (origin: string, url: string) => (url.startsWith('/') ? origin + url : url);
/** Description pour les moteurs de recherche : 160 caractères au plus, coupée proprement. */
const brief = (text: string) => {
  const flat = text.replace(/\s+/g, ' ').trim();
  return flat.length <= 160 ? flat : flat.slice(0, 157).replace(/\s+\S*$/, '') + '…';
};
const jsonLd = (data: unknown) => JSON.stringify(data).replace(/</g, '\\u003c');

export function renderPage(page: Page, content: Content, path: string, origin: string) {
  const url = origin + path;
  // Les réseaux sociaux n’affichent pas les SVG : on utilise alors le visuel de partage.
  const image = absolute(origin, page.image && !page.image.endsWith('.svg') ? page.image : '/images/partage.jpg');
  const description = brief(page.description);
  const data: unknown[] = [
    { '@context': 'https://schema.org', '@type': 'WebSite', name: 'PARIS RP', url: `${origin}/`, inLanguage: 'fr-FR' },
    { '@context': 'https://schema.org', '@type': 'Organization', name: 'PARIS RP', url: `${origin}/`, logo: `${origin}/apple-touch-icon.png`, sameAs: [content.links.discord, content.links.group, content.links.tiktok, 'https://www.youtube.com/@parisrp_Roblox'].filter(Boolean) },
  ];
  const crumb = (parent: [string, string], name: string) => data.push({ '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: [{ '@type': 'ListItem', position: 1, name: 'Accueil', item: `${origin}/` }, { '@type': 'ListItem', position: 2, name: parent[0], item: origin + parent[1] }, { '@type': 'ListItem', position: 3, name, item: url }] });
  const article = path.startsWith('/actualites/') ? content.news.items.find((n) => n.id === path.slice(12) && n.published) : undefined;
  if (article) {
    crumb(['Actualités', '/actualites'], article.title);
    data.push({ '@context': 'https://schema.org', '@type': 'NewsArticle', headline: article.title, description: brief(article.summary), datePublished: article.date, image: [image], inLanguage: 'fr-FR', mainEntityOfPage: url, author: { '@type': 'Organization', name: 'PARIS RP' }, publisher: { '@type': 'Organization', name: 'PARIS RP' } });
  }
  const job = path.startsWith('/metiers/') ? content.jobs.items.find((j) => j.id === path.slice(9) && j.visible) : undefined;
  if (job) crumb(['Services et métiers', '/metiers'], job.title);
  if (path === '/faq') {
    data.push({ '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: content.faq.items.map((f) => ({ '@type': 'Question', name: f.question, acceptedAnswer: { '@type': 'Answer', text: f.answer } })) });
  }

  return `<!doctype html>${renderToStaticMarkup(
    <html lang="fr">
      <head>
        <meta charSet="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover" />
        <title>{page.title}</title>
        <meta name="description" content={description} />
        <meta name="theme-color" content="#0a1638" />
        {page.status === 404 || path === '/suivi' ? <meta name="robots" content="noindex" /> : <link rel="canonical" href={url} />}
        <meta property="og:type" content="website" />
        <meta property="og:locale" content="fr_FR" />
        <meta property="og:site_name" content="PARIS RP" />
        <meta property="og:title" content={page.title} />
        <meta property="og:description" content={description} />
        <meta property="og:url" content={url} />
        <meta property="og:image" content={image} />
        {image.endsWith('/images/partage.jpg') && <meta property="og:image:width" content="1200" />}
        {image.endsWith('/images/partage.jpg') && <meta property="og:image:height" content="630" />}
        <meta property="og:image:alt" content={page.title} />
        <meta name="twitter:card" content="summary_large_image" />
        <meta name="twitter:title" content={page.title} />
        <meta name="twitter:description" content={description} />
        <meta name="twitter:image" content={image} />
        <link rel="icon" href="/favicon.svg" type="image/svg+xml" />
        <link rel="apple-touch-icon" href="/apple-touch-icon.png" />
        <link rel="preload" href="/fonts/barlow-condensed-800.woff" as="font" type="font/woff" crossOrigin="anonymous" />
        <link rel="preload" href="/fonts/barlow-400.woff" as="font" type="font/woff" crossOrigin="anonymous" />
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
