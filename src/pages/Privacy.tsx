import type { Content } from '../shared/schema';
import { PageHero } from '../components/sections';

export function Privacy({ content }: { content: Content }) {
  const { legal } = content;
  const todo = 'À compléter dans l’administration';
  return (
    <>
    <PageHero id="mentions-titre" title="Confidentialité et mentions" eyebrow="Informations légales" />
    <section className="section section-body">
      <div className="wrap prose-block max-w-3xl!">
        <h2>Éditeur et hébergement</h2>
        <p>Responsable du site : {legal.publisher || todo}</p>
        <p>Contact : {legal.contact || todo}</p>
        <p>Hébergeur : {legal.host || todo}</p>
        <h2>Données collectées</h2>
        <p>La consultation du site ne nécessite aucun compte et n’utilise aucun outil de mesure d’audience ni cookie publicitaire.</p>
        <p>Le formulaire de candidature enregistre uniquement : pseudo Roblox, pseudo Discord, poste souhaité, disponibilités, motivation et date d’envoi. Ces informations servent à traiter la candidature et ne sont accessibles qu’à l’administration du site. Elles sont supprimées automatiquement au bout de 180 jours, ou plus tôt par l’équipe.</p>
        <p>Pour limiter les abus, une empreinte technique dérivée de l’adresse IP est conservée au maximum 24 heures. Un cookie de session est déposé uniquement lors de la connexion à l’administration. L’hébergeur peut tenir ses propres journaux techniques.</p>
        <h2>Vos droits</h2>
        <p>Vous pouvez demander l’accès à vos informations, leur correction ou leur suppression en écrivant au contact ci-dessus ou à l’équipe sur le Discord officiel. Vous pouvez aussi saisir la CNIL.</p>
        <h2>Indépendance</h2>
        <p>PARIS RP est un projet communautaire indépendant, non affilié officiellement à Roblox Corporation. Les services publics évoqués relèvent d’un jeu de rôle fictif et n’ont aucun lien avec les administrations réelles. En cas d’urgence réelle, composez le 112.</p>
      </div>
    </section>
    </>
  );
}
