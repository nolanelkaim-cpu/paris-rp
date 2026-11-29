import type { Content } from '../shared/schema';
import { Section } from '../components/sections';
import { Icon, PlatformButton, type Platform } from '../components/ui';

const CHANNELS: { platform: Platform; name: string; key: 'discord' | 'roblox' | 'tiktok' }[] = [
  { platform: 'discord', name: 'Discord', key: 'discord' },
  { platform: 'group', name: 'Roblox', key: 'roblox' },
  { platform: 'tiktok', name: 'TikTok', key: 'tiktok' },
];

export function Contact({ content }: { content: Content }) {
  const { contact, community, links } = content;
  return (
    <Section id="contact" title={contact.title} intro={contact.intro} level={1}>
      <ul className="grid gap-5 lg:grid-cols-3">
        {CHANNELS.map(({ platform, name, key }) => (
          <li key={key} className="platform reveal">
            <span className="platform-icon"><Icon name={platform} /></span>
            <h2 className="subtitle">{name}</h2>
            <p className="text-white/80">{community[key]}</p>
            <PlatformButton platform={platform} links={links} variant={platform === 'discord' ? 'primary' : 'ghost'} className="mt-auto" />
          </li>
        ))}
      </ul>
      {contact.info.length > 0 && (
        <div className="box mt-10">
          <h2 className="subtitle">Informations utiles</h2>
          <ul className="checklist mt-4">
            {contact.info.map((line, i) => <li key={i}>{line}</li>)}
          </ul>
        </div>
      )}
      <p className="mt-8 text-mist">
        Retrouvez aussi les réponses aux questions fréquentes dans la <a className="link" href="/faq">FAQ</a>, le <a className="link" href="/reglement">règlement</a> et les <a className="link" href="/confidentialite">mentions légales</a>.
      </p>
    </Section>
  );
}
