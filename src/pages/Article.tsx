import type { Content, News } from '../shared/schema';
import { PlatformButton, Picture, formatDate } from '../components/ui';
import { PageHero } from '../components/sections';

export function Article({ content, article }: { content: Content; article: News }) {
  return (
    <article>
      <PageHero id="article-titre" title={article.title} eyebrow={article.category}>
        <p className="mt-5 text-or-clair"><time dateTime={article.date}>{formatDate(article.date)}</time></p>
      </PageHero>
      <div className="wrap section section-body max-w-3xl!">
        <a href="/actualites" className="link">Retour aux actualités</a>
        {article.image && <Picture src={article.image} alt="" className="detail-image" eager />}
        <p className="mt-8 text-xl">{article.summary}</p>
        {article.body.split(/\n{2,}/).filter(Boolean).map((p, i) => (
          <p key={i} className="mt-5 whitespace-pre-line text-lg text-white/80">{p}</p>
        ))}
        <div className="mt-10 flex flex-wrap gap-3">
          <PlatformButton platform="game" links={content.links} variant="primary" />
          <PlatformButton platform="discord" links={content.links} />
        </div>
      </div>
    </article>
  );
}
