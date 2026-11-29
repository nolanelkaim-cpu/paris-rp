/** Tableau de bord : uniquement des chiffres réels tirés du contenu et des candidatures. */
import { useEffect, useState } from 'react';
import type { Application, Content } from '../../shared/schema';
import { api } from './api';

type Go = (tab: string) => void;

export function Overview({ content, go, errorCount }: { content: Content; go: Go; errorCount: number }) {
  const [applications, setApplications] = useState<Application[] | null>(null);
  useEffect(() => { api<Application[]>('applications').then(setApplications, () => setApplications(null)); }, []);

  const published = content.news.items.filter((n) => n.published).length;
  const jobsVisible = content.jobs.items.filter((j) => j.visible);
  const today = new Date().toLocaleDateString('sv-SE');
  const newApplications = applications?.filter((a) => a.status === 'nouvelle').length;

  const cards: { label: string; value: string; detail: string; tab: string }[] = [
    { label: 'Actualités', value: String(published), detail: `${content.news.items.length - published} brouillon(s)`, tab: 'Actualités' },
    { label: 'Métiers affichés', value: String(jobsVisible.length), detail: `${jobsVisible.filter((j) => j.status === 'disponible').length} disponible(s) en jeu`, tab: 'Métiers' },
    { label: 'Images de la galerie', value: String(content.gallery.items.length), detail: `${content.gallery.items.filter((i) => !i.image).length} sans image`, tab: 'Galerie' },
    { label: 'Membres de l’équipe', value: String(content.team.members.length), detail: `${content.team.members.filter((m) => !m.name).length} emplacement(s) libre(s)`, tab: 'Équipe' },
    { label: 'Recrutement', value: content.recruitment.open ? 'Ouvert' : 'Fermé', detail: `${content.recruitment.positions.length} poste(s) proposé(s)`, tab: 'Recrutement' },
    { label: 'Candidatures', value: applications ? String(applications.length) : '–', detail: newApplications === undefined ? 'Indisponible' : `${newApplications} nouvelle(s)`, tab: 'Candidatures' },
  ];

  const todo: { text: string; tab: string }[] = [];
  if (errorCount) todo.push({ text: `${errorCount} champ(s) invalide(s) à corriger avant d’enregistrer.`, tab: '' });
  const future = content.news.items.filter((n) => n.published && n.date > today).length;
  if (future) todo.push({ text: `${future} actualité(s) publiée(s) avec une date dans le futur.`, tab: 'Actualités' });
  const toConfirm = jobsVisible.filter((j) => j.status === 'a-confirmer').length;
  if (toConfirm) todo.push({ text: `${toConfirm} métier(s) affiché(s) avec une disponibilité à confirmer.`, tab: 'Métiers' });
  if (content.gallery.items.some((i) => !i.image)) todo.push({ text: 'Des éléments de la galerie n’ont pas d’image.', tab: 'Galerie' });
  if (!content.gallery.items.length) todo.push({ text: 'La galerie est vide : ajoutez de vraies captures du jeu.', tab: 'Galerie' });
  if (content.team.members.some((m) => !m.name)) todo.push({ text: 'Des membres de l’équipe n’ont pas encore de pseudo.', tab: 'Équipe' });
  if (!content.legal.publisher || !content.legal.contact || !content.legal.host) todo.push({ text: 'Les mentions légales sont incomplètes.', tab: 'Paramètres' });
  if (content.recruitment.open && applications && newApplications) todo.push({ text: `${newApplications} candidature(s) en attente de traitement.`, tab: 'Candidatures' });

  return (
    <div className="grid gap-6">
      <ul className="stats">
        {cards.map((c) => (
          <li key={c.label}>
            <button type="button" className="stat" onClick={() => go(c.tab)}>
              <span className="stat-label">{c.label}</span>
              <span className="stat-value">{c.value}</span>
              <span className="stat-detail">{c.detail}</span>
            </button>
          </li>
        ))}
      </ul>
      <div className="box">
        <h2 className="font-bold">À vérifier</h2>
        {todo.length ? (
          <ul className="mt-3 grid gap-2">
            {todo.map((t) => (
              <li key={t.text} className="flex flex-wrap items-center justify-between gap-2">
                <span>{t.text}</span>
                {t.tab && <button type="button" className="chip" onClick={() => go(t.tab)}>Ouvrir</button>}
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-2 text-mist">Rien à signaler.</p>
        )}
      </div>
      <div className="box">
        <h2 className="font-bold">Accès rapides</h2>
        <div className="mt-3 flex flex-wrap gap-2">
          <button type="button" className="btn btn-primary btn-sm" onClick={() => go('Actualités')}>Écrire une actualité</button>
          <button type="button" className="btn btn-ghost btn-sm" onClick={() => go('Galerie')}>Ajouter une image</button>
          <button type="button" className="btn btn-ghost btn-sm" onClick={() => go('Recrutement')}>Ouvrir ou fermer le recrutement</button>
          <a href="/" target="_blank" rel="noopener" className="btn btn-ghost btn-sm">Voir le site</a>
        </div>
      </div>
    </div>
  );
}
