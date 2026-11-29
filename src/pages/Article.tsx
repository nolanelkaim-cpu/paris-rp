import type { Content, News } from '../shared/schema';
import { PlatformButton, Picture, formatDate } from '../components/ui';

export function Article({ content, article }: { content: Content; article: News }) {
  return (
    <article className="section section-page">
      <div className="wrap max-w-3xl!">
        <a href="/actualites" className="link">Retour aux actualités</a>
        <h1 className="title mt-6">{article.title}</h1>
        <p className="mt-3 text-mist"><time dateTime={article.date}>{formatDate(article.date)}</time>, {article.category.toLowerCase()}</p>
        {article.image && <Picture src={article.image} alt="" className="mt-8 aspect-video w-full rounded-xl object-cover" eager />}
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
