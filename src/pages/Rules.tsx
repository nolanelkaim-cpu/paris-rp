import type { Content } from '../shared/schema';
import { Section } from '../components/sections';
import { PlatformButton } from '../components/ui';

export function Rules({ content }: { content: Content }) {
  const { rules } = content;
  const categories = rules.categories.filter((c) => c.items.length);
  return (
    <Section id="reglement" title={rules.title} intro={rules.intro} level={1}>
      {categories.length ? (
        <div className="grid gap-10 lg:grid-cols-[1fr_3fr]">
          <nav aria-label="Catégories du règlement" className="lg:sticky lg:top-28 lg:self-start">
            <ul className="grid gap-1">
              {categories.map((c) => <li key={c.id}><a className="footer-link" href={`#regle-${c.id}`}>{c.title}</a></li>)}
            </ul>
          </nav>
          <div className="grid gap-6">
            {categories.map((c) => (
              <section key={c.id} id={`regle-${c.id}`} className="box" aria-labelledby={`regle-${c.id}-titre`}>
                <h2 id={`regle-${c.id}-titre`} className="subtitle">{c.title}</h2>
                <ol className="rules-list mt-4">
                  {c.items.map((item, i) => <li key={i}>{item}</li>)}
                </ol>
              </section>
            ))}
          </div>
        </div>
      ) : (
        <p className="empty">Le règlement sera publié prochainement.</p>
      )}
      <div className="callout mt-12">
        <p>Une question sur le règlement ? L’équipe vous répond sur le Discord.</p>
        <PlatformButton platform="discord" links={content.links} variant="primary" />
      </div>
    </Section>
  );
}
