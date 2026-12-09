import { PageHero } from '../components/sections';

export type TrackState = { searched?: boolean; found?: { status: string; position: string; date: string }; limited?: boolean; ref?: string; roblox?: string };

const MESSAGES: Record<string, { label: string; text: string }> = {
  nouvelle: { label: 'Reçue', text: 'Votre candidature est bien arrivée. L’équipe ne l’a pas encore étudiée.' },
  'en-cours': { label: 'En cours d’étude', text: 'L’équipe étudie actuellement votre candidature. Surveillez vos messages Discord.' },
  acceptee: { label: 'Acceptée', text: 'Félicitations ! L’équipe va vous contacter sur Discord pour la suite.' },
  refusee: { label: 'Refusée', text: 'Votre candidature n’a pas été retenue cette fois. Vous pourrez postuler à nouveau plus tard.' },
};

export function Track({ state }: { state: TrackState }) {
  const info = state.found ? MESSAGES[state.found.status] : undefined;
  return (
    <>
      <PageHero id="suivi-titre" title="Suivre ma candidature" eyebrow="Recrutement" intro="Entrez la référence reçue après l’envoi et votre pseudo Roblox." />
      <section className="section section-body" aria-labelledby="suivi-titre">
        <div className="wrap max-w-5xl!">
          <form method="get" action="/suivi" className="apply-form grid gap-4 max-w-xl">
            <label className="grid gap-1">Référence
              <input name="ref" defaultValue={state.ref} required maxLength={8} autoCapitalize="characters" autoComplete="off" placeholder="Ex. 62D9AF24" />
            </label>
            <label className="grid gap-1">Pseudo Roblox
              <input name="roblox" defaultValue={state.roblox} required maxLength={40} autoComplete="off" />
            </label>
            <button type="submit" className="btn btn-primary justify-self-start">Voir le statut</button>
          </form>
          {state.limited && <p className="notice notice-error mt-6" role="alert">Trop de recherches. Réessayez dans une heure.</p>}
          {state.searched && !state.limited && !state.found && <p className="notice notice-error mt-6" role="alert">Aucune candidature ne correspond à cette référence et à ce pseudo. Vérifiez la saisie.</p>}
          {state.found && info && (
            <div className="notice notice-ok mt-6" role="status">
              <p><strong>{info.label}</strong> · {state.found.position} · envoyée le {state.found.date}</p>
              <p className="mt-1">{info.text}</p>
            </div>
          )}
        </div>
      </section>
    </>
  );
}
