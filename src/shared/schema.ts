/**
 * Modèle de tous les contenus modifiables du site.
 * Le même schéma valide content/default.json et les envois de l'administration.
 */
import { z } from 'zod';

const text = (max: number) => z.string().trim().max(max);
const required = (max: number) => text(max).min(1, 'Ce champ est obligatoire.');
const id = z.string().regex(/^[a-z0-9-]{1,60}$/, 'Identifiant : minuscules, chiffres et tirets.');

/** Image locale (/images/…, /media/…) ou distante en HTTPS. Vide autorisé. */
const image = text(500).refine((v) => v === '' || /^\/(?!\/)/.test(v) || v.startsWith('https://'), 'Adresse d’image : /images/…, /media/… ou https://…');
const link = required(500).refine((v) => v.startsWith('https://'), 'Le lien doit commencer par https://');
const date = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Date attendue au format AAAA-MM-JJ.');

export const JOB_STATUSES = { disponible: 'Disponible en jeu', bientot: 'Bientôt', 'a-confirmer': 'Disponibilité à confirmer' } as const;
// Les anciennes catégories sont conservées : des actualités déjà enregistrées les utilisent.
export const NEWS_CATEGORIES = ['Mise à jour', 'Annonce', 'Événement', 'Communauté', 'Recrutement', 'Session RP', 'Nouveauté'] as const;
export const RECRUITING_STATUSES = { ouvert: 'Recrutement ouvert', ferme: 'Recrutement fermé', 'a-confirmer': 'Recrutement à confirmer' } as const;
export const GALLERY_CATEGORIES = ['Captures du jeu', 'Véhicules', 'Bâtiments', 'Interventions RP', 'Services publics', 'Décors de Paris'] as const;
export const TEAM_ROLES = ['Fondateur', 'Co-fondateur', 'Développeur', 'Administrateur', 'Modérateur', 'Responsable de service', 'Responsable illégal', 'Responsable staff', 'Responsable sécurité', 'Responsable gestion'] as const;

export const contentSchema = z.object({
  revision: z.number().int().nonnegative(),
  links: z.object({ game: link, group: link, discord: link, tiktok: link }),
  home: z.object({ slogan: required(120), intro: required(500), image, imageAlt: text(200) }),
  about: z.object({
    title: required(80),
    paragraphs: z.array(required(800)).min(1).max(8),
    cards: z.array(z.object({ id, title: required(80), text: required(300), image })).max(8),
  }),
  jobs: z.object({
    title: required(80),
    intro: text(400),
    items: z.array(z.object({
      id, title: required(80), description: required(400), image,
      status: z.enum(['disponible', 'bientot', 'a-confirmer']), visible: z.boolean(),
      // Champs ajoutés en V3 : valeurs par défaut pour les contenus déjà enregistrés.
      missions: z.array(required(200)).max(12).default([]),
      requirements: text(800).default(''),
      recruiting: z.enum(['ouvert', 'ferme', 'a-confirmer']).default('a-confirmer'),
      details: text(4000).default(''),
    })).max(30),
  }),
  gallery: z.object({
    title: required(80),
    intro: text(400),
    items: z.array(z.object({ id, caption: required(120), category: z.enum(GALLERY_CATEGORIES), image, description: text(300).default('') })).max(80),
  }),
  community: z.object({ title: required(80), discord: required(300), roblox: required(300), tiktok: required(300) }),
  news: z.object({
    title: required(80),
    items: z.array(z.object({ id, title: required(120), date, category: z.enum(NEWS_CATEGORIES), summary: required(300), body: text(6000), image, published: z.boolean(), featured: z.boolean().default(false) })).max(150),
  }),
  team: z.object({
    title: required(80),
    intro: text(400),
    members: z.array(z.object({ id, name: text(60), role: z.enum(TEAM_ROLES), avatar: image, bio: text(200).default('') })).max(60),
  }),
  faq: z.object({ title: required(80), items: z.array(z.object({ id, question: required(200), answer: required(1500), category: text(40).default('Général') })).max(40) }),
  recruitment: z.object({ open: z.boolean(), intro: text(800), positions: z.array(required(60)).min(1).max(12) }),
  legal: z.object({ publisher: text(200), contact: text(200), host: text(300) }),
  // Rubriques ajoutées en V3 (complétées par content/default.json si absentes).
  site: z.object({ name: required(40), version: text(20) }).default({ name: 'PARIS RP', version: '3.0' }),
  rules: z.object({
    title: required(80),
    intro: text(600),
    categories: z.array(z.object({ id, title: required(80), items: z.array(required(500)).max(30) })).max(20),
  }).default({ title: 'Règlement', intro: '', categories: [] }),
  contact: z.object({ title: required(80), intro: text(600), info: z.array(required(300)).max(12) }).default({ title: 'Contact', intro: '', info: [] }),
});

export type Content = z.infer<typeof contentSchema>;
export type Job = Content['jobs']['items'][number];
export type News = Content['news']['items'][number];

export const APPLICATION_STATUSES = ['nouvelle', 'en-cours', 'acceptee', 'refusee'] as const;

/** Choix proposés dans le formulaire de candidature. */
export const AVAILABILITIES = ['Tous les jours', 'Semaine en journée', 'Semaine en soirée', 'Week-end uniquement', 'Soirées et week-ends', 'Disponibilités variables'] as const;

export const applicationSchema = z.object({
  roblox: z.string().trim().regex(/^[A-Za-z0-9_]{3,20}$/, 'Pseudo Roblox : 3 à 20 lettres, chiffres ou « _ ».'),
  discord: z.string().trim().min(2, 'Indiquez votre pseudo Discord.').max(40),
  position: z.string().trim().min(1, 'Choisissez un poste.').max(60),
  availability: z.string().trim().min(5, 'Choisissez vos disponibilités.').max(300),
  motivation: z.string().trim().min(50, 'Votre motivation doit contenir au moins 50 caractères.').max(2000),
  consent: z.literal('on', { errorMap: () => ({ message: 'Vous devez cocher cette case pour envoyer votre candidature.' }) }),
});

export type Application = Omit<z.infer<typeof applicationSchema>, 'consent'> & {
  id: string;
  createdAt: string;
  status: (typeof APPLICATION_STATUSES)[number];
  note: string;
};
